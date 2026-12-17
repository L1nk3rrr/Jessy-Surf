import { sleeves } from "./sleeves";
import { fibre } from "./valley";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { laneWidth } from "./course";
import { type Run, step } from "./game";
import { bathPose } from "./wash";
import { driedFish } from "./chase-props";
import jessie from "../design/characters/jessie.json";
import anya from "../design/characters/anya.json";
import slavik from "../design/characters/slavik.json";

const coat = fibre(true),
  fabric = fibre(false);
const loader = new GLTFLoader();
const disc = new T.CircleGeometry(1, 24);
const shade = new T.MeshBasicMaterial({
  color: 0x552f1d,
  transparent: true,
  opacity: 0.14,
});
const preview = new URLSearchParams(location.search).has("markers");
function actor(
  scene: T.Scene,
  preset: typeof jessie | typeof anya | typeof slavik,
  onLoad?: (model: T.Group) => void,
) {
  const root = new T.Group();
  const shadow = new T.Mesh(disc, shade);
  shadow.rotation.x = -Math.PI / 2;
  const placeholder = new T.Mesh(
    new T.CapsuleGeometry(0.42, 0.55, 6, 16),
    new T.MeshStandardMaterial({ color: preset.placeholder.color }),
  );
  placeholder.position.y = 0.69;
  root.add(placeholder);
  scene.add(root, shadow);
  const joints: Record<string, T.Object3D> = {};
  if (!preview)
    loader.load(
      import.meta.env.BASE_URL + preset.model + "?rig=2",
      ({ scene: model }) => {
        model.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.castShadow = o.receiveShadow = true;
            o.material.map = preset === jessie ? coat : fabric;
            o.material.bumpMap = o.material.map;
            o.material.bumpScale = preset === jessie ? 0.006 : 0.002;
            o.material.roughness = 0.77;
          }
          if (o.name) joints[o.name] = o;
        });
        onLoad?.(model);
        root.remove(placeholder);
        root.add(model);
        document.body.dataset[preset.id] = "loaded";
      },
      undefined,
      () => {
        document.body.dataset[preset.id] = "fallback";
      },
    );
  return {
    joints,
    place(
      x: number,
      y: number,
      z: number,
      angle: number,
      scale: number,
      visible = true,
    ) {
      root.visible = shadow.visible = visible;
      root.position.set(x, y, z);
      root.rotation.y = angle;
      root.scale.setScalar(scale);
      shadow.position.set(x, 0.023, z);
      shadow.scale.set(0.51 * scale, 0.69 * scale, 1);
    },
  };
}
type Actor = ReturnType<typeof actor>;
function human(
  { joints: j }: Actor,
  time: number,
  running: boolean,
  arms: number,
  wave = false,
) {
  if (!j.body) return;
  const stride = running ? Math.sin(time) : 0;
  const lean = running ? 0.144 : 0;
  j.body.rotation.set(lean, 0.123 * stride, 0.025 * stride);
  j.body.position.y =
    1.1 + (running ? 0.057 * Math.abs(stride) : 0.004 * Math.sin(time * 2));
  j.face.rotation.set(-lean - 0.07, -0.12 * stride, 0.022 * Math.cos(time));
  for (const s of [-1, 1]) {
    const swing = stride * s;
    const fold = running ? Math.max(0, Math.cos(time) * s) : 0;
    j["leg" + s].rotation.x = 0.64 * swing - 0.23 * fold - lean;
    j["shin" + s].rotation.x = 1.31 * fold + 0.065;
    j["shoe" + s].rotation.x = -0.42 * swing - 0.09;
    const arm = j["arm" + s],
      elbow = j["elbow" + s];
    const waving = wave && s === 1;
    arm.rotation.x = arms ? -0.38 : running ? 0.21 - 0.57 * swing : 0.06;
    arm.rotation.z = waving ? 1.75 : s * (arms ? 0.16 : 0.09);
    elbow.rotation.x = arms ? -1.16 : running ? -1.14 + 0.24 * swing : -0.25;
    elbow.rotation.z = waving ? 1.31 + 0.29 * Math.sin(time * 3) : 0;
    if (s === 1 && j.towel)
      j.towel.rotation.x =
        -lean -
        arm.rotation.x -
        elbow.rotation.x +
        (running ? 0.53 + 0.2 * swing : 0);
  }
}

export function actors(scene: T.Scene, onLoad: (model: T.Group) => void) {
  let sway: ReturnType<typeof sleeves> | undefined;
  const dog = actor(scene, jessie, (model) => {
      onLoad(model);
      sway = sleeves(model);
    }),
    chaser = actor(scene, slavik),
    helper = actor(scene, anya);
  const fish = driedFish();
  fish.scale.setScalar(0.52);
  scene.add(fish);
  return (r: Run, now: number, washAge: number) => {
    const ready = r.phase === "ready",
      caught = r.phase === "caught";
    const idle = ready || caught && washAge >= 1.65;
    const carry = r.carry > 0;
    const time = caught ? washAge * 6 : ready ? now / 1000 : r.distance * 0.98;
    const mobile = innerWidth < 850;
    const offset = mobile ? 0 : 1.55;
    const x = r.x * laneWidth;
    const bath = caught ? bathPose(washAge, x) : undefined;
    const cleaning = r.cleanup * step > 2.85;
    const eating = r.fishPause * step > 9;
    const chore = cleaning || eating;
    const carrying = r.carry * step;
    const cradle = carry ? Math.min(
      T.MathUtils.smoothstep(anya.encounter.durationSeconds - carrying, 0, 0.26),
      T.MathUtils.smoothstep(carrying, 0, 0.24),
    ) : 0;
    const flightLanding = r.flying
      ? 1 - T.MathUtils.smoothstep(r.flightEnd - r.distance, 0, 9)
      : 0;
    const landing = r.airborne && r.velocity < 0;
    const squash = r.stumble / 36;
    const side = -Math.max(-1, Math.min(1, (r.slavikX - 0.35) * 3));
    const depth = idle ? 0 : r.slideDepth;
    const slide = depth * depth * (3 - 2 * depth);
    dog.place(
      ready ? offset : bath?.dogX ?? x,
      ready ? 0 : bath?.dogY ?? (r.y + cradle * (1.09 - slide * 0.56)),
      ready ? (mobile ? 2.85 : 2.05) : bath?.dogZ ?? 0,
      ready
        ? -0.54
        : caught
          ? (idle ? 0.2 : Math.PI)
          : T.MathUtils.lerp(Math.PI + (r.x - r.lane) * 0.25 + slide * 0.41, 1.57, cradle),
      ready ? 1.42 : 1 - 0.22 * cradle,
    );
    const j = dog.joints;
    if (j.spine) {
      const beat = idle || carry || r.airborne ? 0 : Math.sin(time * 2.7);
      j.spine.position.y =
        0.56 +
        0.031 * beat * beat * (1 - slide) -
        squash * 0.13 -
        0.232 * slide;
      j.spine.rotation.z = -0.12 * slide;
      j.head.rotation.y = -0.37 * slide;
      j.tail.rotation.x = -0.46 * slide;
      j.spine.rotation.x = r.flying
        ? -0.08 + flightLanding * 0.30
        : r.airborne
          ? landing
            ? 0.23
            : -0.21
          : squash * 0.29 + slide * 0.025;
      j.head.rotation.z = idle
        ? 0.21 + 0.075 * Math.sin(time * 2)
        : 0.035 * beat;
      j.head.rotation.x = idle ? -0.315 : carry ? -0.32 : 0.23 * slide;
      j.tail.rotation.z = Math.sin(time * (idle ? 4 : 1.4)) * 0.4;
      for (const s of [-1, 1]) {
        j["ear" + s].rotation.x = -0.87 * slide;
        j["ear" + s].rotation.z = s * (0.08 * beat + 0.08 * Math.sin(time * 2));
        for (const f of [-1, 1]) {
          const cycle =
            time * 1.98 + (s < 0 ? 0.65 : 0) + (f < 0 ? Math.PI : 0);
          const swing = idle || carry || r.airborne ? 0 : Math.sin(cycle);
          const flex = idle || carry || r.airborne ? 0 : Math.max(0, Math.cos(cycle));
          const wrist = j["wrist" + s + "x" + f];
          if (wrist)
            wrist.rotation.x = carry
              ? f * 0.82
              : f * (0.77 * flex * (1 - slide) + 0.08 * slide);
          const leg = j["paw" + s + "x" + f];
          leg.rotation.order = "YXZ";
          leg.rotation.y = s * f * (f < 0 ? 0.56 : 0.23) * slide;
          leg.rotation.x = r.flying
            ? (-1.18 + flightLanding * 1.12) * f
            : slide
              ? (0.63 * swing - 0.35 * f * flex) * (1 - slide) -
                1.16 * f * slide
              : carry
                ? -0.55 * f
                : r.airborne
                  ? (landing ? -0.76 : 0.54) * f
                  : 0.63 * swing - 0.35 * f * flex;
        }
      }
    }
    sway?.(now, r);
    const gap = r.gap;
    // Keep the pursuit visible beside the dog, never over the next obstacle.
    chaser.place(
      ready ? offset - 2.03 : bath?.guideX ?? (r.slavikX * laneWidth + side * 1.1),
      bath ? bath.dogY : 0,
      ready ? (mobile ? 0.04 : -0.06) : bath?.guideZ ?? (gap + 0.24),
      ready ? 0.42 : bath ? (bath.walking ? Math.PI : -0.15) : Math.PI,
      ready ? 1.19 : caught ? 0.97 : 0.78,
      caught || gap <= 8,
    );
    human(chaser, time * 1.61, bath ? bath.walking : !idle && !chore,
      chore || bath && !bath.walking ? 1 : 0);
    const cj = chaser.joints;
    if (cj.body && (chore || bath && !bath.walking)) {
      cj.body.rotation.x = cleaning ? 0.95 : eating ? 0.29 : 0.54;
      cj.body.position.y = cleaning ? 0.75 : 1.05;
      cj["arm1"].rotation.x = cleaning
        ? 0.28 + 0.37 * Math.sin(time * 2)
        : eating ? -0.68 : -0.36 + 0.27 * Math.sin(time * 3);
    }
    fish.visible = eating && !caught;
    if (fish.visible) {
      fish.position.set(r.slavikX * laneWidth + side * 1.1 + 0.17,
        1.31 + 0.1 * Math.sin(time * 5), gap - 0.04);
      fish.rotation.set(time * 0.23, 0.25, 0.15);
    }
    const stop = r.anyaStop;
    const stopDistance = stop ? r.distance - stop.at : Infinity;
    const lingering = stop && stopDistance >= 0 && stopDistance < 9 &&
      (r.anyaZ === stopDistance || r.anyaZ <= -65);
    const turn = lingering ? T.MathUtils.smoothstep(stopDistance, 0, 5) : 0;
    const pickupTurn = carry ? T.MathUtils.smoothstep(anya.encounter.durationSeconds - carrying, 0, 0.26) : 0;
    const guideLane = lingering ? stop.lane * laneWidth : r.anyaLane * laneWidth;
    const stepAside = lingering ? (stop.lane < 0 ? -1 : 1) * turn * 0.74 : 0;
    helper.place(
      ready ? offset + 1.85 : carry ? x : guideLane + stepAside,
      carry ? r.y : 0,
      ready ? (mobile ? 0.04 : -0.06) : carry ? 0.46 : lingering ? stopDistance : r.anyaZ,
      ready ? -0.39 : carry ? Math.PI * pickupTurn : turn * 0.8,
      ready ? 1.15 : 1,
      !caught && (ready || carry || !!lingering || r.anyaZ > -65 && r.anyaZ < 1),
    );
    human(helper, time * 1.6, carry && !r.airborne && slide < 0.3, carry ? 1 : 0, !carry);
    const hj = helper.joints;
    if (carry && hj.body) {
      hj.body.position.y -= 0.54 * slide;
      hj.body.rotation.x += 0.58 * slide - (r.airborne ? 0.13 : 0);
      for (const side of [-1, 1]) {
        hj["leg" + side].rotation.x -= 0.55 * slide + (r.airborne ? 0.49 : 0);
        hj["shin" + side].rotation.x += 1.1 * slide + (r.airborne ? 0.74 : 0);
      }
    }
  };
}
