import anya from "../design/characters/anya.json" with { type: "json" };

import { createCourse, loopLength, speed, touches } from "./course.ts";

const boost = anya.encounter;
export const step = 1 / 120;

const approachTime = boost.minimumNoticeSeconds;
const ticks = (seconds: number) => Math.round(seconds / step);
const approach = (value: number, goal: number, rate: number) =>
  value +
  Math.sign(goal - value) * Math.min(Math.abs(goal - value), rate * step);

export type Action = "left" | "right" | "jump" | "roll";
export class Run {
  phase: "ready" | "running" | "paused" | "caught" = "ready";
  distance = 0;
  lane = 0;
  x = 0;
  y = 0;
  velocity = 0;
  rolling = 0;
  slavikX = 0;
  gap = 3.2;
  danger = 0;
  carry = 0;
  wait = 0;
  anyaLane = 0;
  rows = createCourse();
  private encounterAt = 0;
  private clearUntil = 0;
  private random: () => number;

  constructor(random = Math.random) {
    this.random = random;
    this.schedule();
  }

  private schedule() {
    const [min, max] = boost.intervalSeconds;
    this.wait = ticks(min + this.random() * (max - min));
    this.encounterAt = this.distance + this.wait * step * speed;
    this.anyaLane = Math.floor(this.random() * 3) - 1;
  }

  get anyaZ() {
    return this.wait <= ticks(approachTime) ? -this.wait * step * speed : -100;
  }

  act(action: Action) {
    if (this.phase !== "running" || this.carry) return;
    if (action === "left") this.lane = Math.max(-1, this.lane - 1);
    if (action === "right") this.lane = Math.min(1, this.lane + 1);
    if (action === "jump" && !this.y && !this.velocity && !this.rolling)
      this.velocity = 9;
    if (action === "roll") {
      if (this.y || this.velocity) this.velocity = -12;
      else this.rolling = ticks(0.55);
    }
  }

  tick() {
    if (this.phase !== "running") return;
    this.distance += speed * step * (this.carry ? boost.speedMultiplier : 1);
    this.x = approach(this.x, this.lane, 5);
    this.slavikX = approach(this.slavikX, this.x, 2.7);
    this.gap = approach(this.gap, this.danger ? 1.65 : 3.2, 3);
    if (this.danger) this.danger--;
    if (this.carry) {
      this.updateCourse();
      if (!--this.carry) this.schedule();
      return;
    }
    if (this.rolling) this.rolling--;
    this.velocity -= 24 * step;
    this.y = Math.max(0, this.y + this.velocity * step);
    if (!this.y) this.velocity = 0;

    if (!--this.wait) {
      if (Math.abs(this.x - this.anyaLane) < 0.45) {
        this.lane = this.anyaLane;
        this.y = this.velocity = this.rolling = this.danger = 0;
        this.carry = ticks(boost.durationSeconds);
        this.clearUntil =
          this.distance +
          speed *
            (boost.durationSeconds * boost.speedMultiplier +
              boost.clearExitSeconds);
        this.updateCourse();
        return;
      }
      this.schedule();
    }
    this.updateCourse();
  }

  private updateCourse() {
    for (const row of this.rows) {
      if (row.at < this.distance - 8) {
        row.at += loopLength;
        row.hit = row.skipped = false;
      }
      // Reserve the approach before it enters the camera. Include the
      // deepest obstacle's contact margin when reserving the landing.
      if (
        (row.at >= this.encounterAt - speed * approachTime - 1 &&
          row.at <= this.encounterAt + speed * boost.clearExitSeconds + 1) ||
        (this.clearUntil && row.at <= this.clearUntil + 1)
      )
        row.skipped = true;
      if (row.skipped || row.hit || Math.abs(row.at - this.distance) > 1)
        continue;
      if (!touches(row, this.distance, this.x, this.y)) continue;
      row.hit = true;
      if (this.danger) this.phase = "caught";
      else this.danger = ticks(5);
    }
  }
}
