import type { Object3D } from "three";
import type { Run } from "./game.ts";

const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(x, max));

class Spring {
  value = 0;
  velocity = 0;
  step(goal: number, h: number, frequency: number) {
    this.velocity +=
      h *
      (frequency * frequency * (goal - this.value) -
        1.19 * frequency * this.velocity);
    this.value += h * this.velocity;
    return this.value;
  }
}

// The cloth responds to the stride first. The stuffed cuffs lag behind and
// settle at different rates because one glove holds the prop.
export function sleeves(root: Object3D) {
  const suit = root.getObjectByName("look-slasher")!;
  const arms = [-1, 1].map((side) => ({
    side,
    upper: suit.getObjectByName("sleeve" + side)!,
    cuff: suit.getObjectByName("cuff" + side)!,
    lift: new Spring(),
    swing: new Spring(),
    bend: new Spring(),
    trail: new Spring(),
  }));
  let last = 0,
    phase = 0,
    wasAir = false;
  return (now: number, run?: Run) => {
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    if (!suit.visible || run?.phase === "paused" || !dt) return;
    const running = run?.phase === "running";
    const flight = running && run.flying;
    const jumping = running && !flight && run.y > 0;
    const sliding = running ? run.slideDepth : 0;
    const turn = running ? run.lane - run.x : 0;
    const landing = wasAir && !flight && !jumping && running;
    wasAir = flight || jumping;
    const rate = running
      ? clamp(run.pace * run.speedFactor * 1.35, 10, 20)
      : run
        ? 3.2
        : 7;
    const amount = running
      ? (flight ? 0.12 : jumping ? 0.16 : run.carry ? 0.36 : 1) *
        (1 - 0.83 * sliding)
      : run
        ? 0.14
        : 0.57;
    const n = Math.ceil(dt * 120),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      phase += rate * h;
      for (const arm of arms) {
        const { side: s, upper, cuff } = arm;
        if (landing && i === 0) arm.bend.velocity -= 7;
        const beat = Math.sin(phase + (s < 0 ? 0.35 : 0));
        const toss = jumping
          ? clamp(-run.velocity * 0.045, -0.26, 0.4)
          : flight
            ? 0.36
            : 0;
        const target =
          0.14 +
          amount * (0.36 * s * beat + 0.14 * Math.sin(2 * phase - 0.6)) +
          turn * s * 0.28 +
          toss +
          0.37 * sliding;
        const a = arm.lift.step(target, h, 25);
        const b = arm.swing.step(
          amount * 0.47 * s * Math.cos(phase) +
            0.23 * turn * s +
            (flight ? 0.5 : sliding * 0.54),
          h,
          21,
        );
        const bend = arm.bend.step(
          -0.09 - 0.027 * arm.lift.velocity + 0.12 * s * beat * amount,
          h,
          s < 0 ? 14 : 17,
        );
        const trail = arm.trail.step(-0.026 * arm.swing.velocity, h, 15);
        // Keep the glove and the longer prop clear of the trail during slides.
        const lift = clamp(a, -0.28 + 0.5 * sliding, 0.74);
        upper.rotation.set(0, s * b, s * lift, "ZXY");
        cuff.rotation.set(
          0,
          s * trail,
          s * clamp(bend, (s < 0 ? -0.19 : -0.6) + 0.52 * sliding - lift, 0.58),
          "ZXY",
        );
      }
    }
  };
}
