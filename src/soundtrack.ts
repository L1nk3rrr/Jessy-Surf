import type { Run } from "./game.ts";
import type cues from "./cues.json";
export type Cue = keyof typeof cues;
type Play = (cue: Cue, pitch?: number, level?: number) => void;
const paws = ["paw0", "paw2", "paw1", "paw3"] as const;
const notes = [
  1, 1.12246, 1.33484, 1.49831, 1.68179, 1.49831, 1.33484, 1.12246,
];

// Read the simulation without changing its random stream or movement timing.
export class Soundtrack {
  private stride = 0;
  private chasing = false;
  private chaseAt = 0;
  private gustAt = 0;
  private boosted = false;
  private foot = 0;
  private lane = 0;
  private mud = 0;
  private water = 0;
  private snacks = 0;
  private letters = 0;
  private flags = new Set<Cue>();
  private play: Play;
  constructor(play: Play) {
    this.play = play;
  }
  private edge(name: Cue, on: boolean, level = 1) {
    if (on && !this.flags.has(name)) {
      this.flags.add(name);
      this.play(name, 1, level);
    } else if (!on) this.flags.delete(name);
  }
  update(r: Run) {
    if (r.phase !== "running") return;
    if (r.mudSlides !== this.mud) {
      this.mud = r.mudSlides;
      this.play("mud");
    }
    if (r.waterAt !== this.water) {
      this.water = r.waterAt;
      this.play("water");
    }
    if (r.danger && !r.carry && !r.flying && r.distance >= this.chaseAt) {
      this.chaseAt = r.distance + 3.9;
      this.play("shoe", 0.88, 0.48);
    }
    if (this.chasing && !r.danger && !r.carry) this.play("clear", 0.91, 0.54);
    this.chasing = !!r.danger;
    if (r.rainbow && !this.boosted && !r.flying) this.play("wind", 1.3, 0.74);
    this.boosted = !!r.rainbow;
    if (r.snacks !== this.snacks) {
      this.snacks = r.snacks;
      // Triple pickups are only 150 ms apart at top speed.
      this.play("snack", notes[(this.snacks - 1) % notes.length], r.flying ? 0.46 : 0.78);
    }
    if (r.hunt.count !== this.letters) {
      this.letters = r.hunt.count;
      this.play(r.hunt.letter ? "letter" : "word");
    }
    if (r.lane !== this.lane && !r.fleeing && !r.carry)
      this.play("turn", 1, 0.5);
    this.lane = r.lane;
    this.edge("shield", r.shielded);
    this.edge("break", !!r.shieldBreak);
    this.edge("warning", !!r.monsterWarning, 0.74);
    this.edge("fright", !!r.fright);
    this.edge("thud", !!r.stumble && !r.fright);
    this.edge("arrival", r.anyaZ > -60 && !r.carry);
    if (this.flags.has("anya") && !r.carry) this.play("release");
    this.edge("anya", !!r.carry);
    this.edge("flight", r.flying);
    this.edge("slide", !!r.sliding, 0.66);
    this.edge("dive", r.velocity <= -12);
    if (this.flags.has("jump") || this.gustAt > 0) {
      if (!r.y && !r.flying && !r.carry && !r.slow) this.play("land", 1, 0.76);
    }
    if (!r.flying) this.gustAt = 0;
    else if (r.distance >= this.gustAt && r.flightEnd - r.distance > 8) {
      this.play("wind", 1, 0.53);
      this.gustAt = r.distance + 1.6 * r.pace * r.speedFactor;
    }
    this.edge("jump", !!r.y && !r.flying && !r.carry);
    const stride = r.distance / (r.carry ? 3.4 : 2.08);
    if (
      stride >= this.stride &&
      !r.y &&
      !r.velocity &&
      !r.sliding &&
      !r.flying
    ) {
      this.foot = (this.foot + 1) % 4;
      this.stride = stride + (r.carry ? 1 : this.foot % 2 ? 0.78 : 1.22);
      if (r.carry) this.play("shoe", 1, 0.62);
      else if (!r.slow || r.distance - r.waterAt > 4)
        this.play(
          paws[this.foot],
          0.96 + this.foot * 0.028,
          this.foot % 2 ? 0.44 : 0.64,
        );
    }
    if (this.stride > stride + 2) this.stride = stride;
  }
}
