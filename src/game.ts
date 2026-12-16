import anya from "../design/characters/anya.json" with { type: "json" };

import {
  approachBone,descent,altitude,isWall,createPatches,
  createCourse,
  Trail,
  metres,
  seeded,
  maxSpeed,
  speed,
  touches,
} from "./course.ts";

const boost = anya.encounter;
export const step = 1 / 120;

const approachTime = boost.minimumNoticeSeconds;
const ticks = (seconds: number) => Math.round(seconds / step);
export const splashTicks = ticks(0.55);
export const breakTicks = ticks(1.2);
const approach = (value: number, goal: number, rate: number) =>
  value +
  Math.sign(goal - value) * Math.min(Math.abs(goal - value), rate * step);

export type Action = "left" | "right" | "jump" | "slide";
export class Run {
  phase: "ready" | "running" | "paused" | "caught" = "ready";
  distance = 0;
  lane = 0;
  x = 0;
  y = 0;
  velocity = 0;
  sliding = 0;
  slavikX = 0;
  gap = 3.2;
  danger = 0;
  stumble = 0;
  carry = 0;
  wait = 0;
  anyaLane = 0;
  rows = createCourse();
  patches = createPatches();
  launchHeight=0;flightEnd=0
  get flying(){ return this.flightEnd>this.distance }
  charges = 0;
  mudSlides = 0;
  splash = 0;
  shieldBreak = 0;

  get slideDepth(){
    return Math.max(0,Math.min(1,this.sliding/12,(ticks(.55)-this.sliding)/10))
  }

  get shielded() {
    return this.charges === 3;
  }

  private encounterAt = 0;
  private clearUntil = 0;
  private random: () => number;

  trail = new Trail();
  elapsed = 0;
  get pace() {
    return Math.min(maxSpeed, speed + Math.max(0, this.elapsed - 30) * 0.1);
  }
  constructor(random = seeded(Math.floor(Math.random() * 4294967296))) {
    this.random = random;
    this.schedule();
  }

  private schedule() {
    const [min, max] = boost.intervalSeconds;
    this.wait = ticks(min + this.random() * (max - min));
    this.encounterAt =
      this.distance +
      metres(this.elapsed + this.wait * step) -
      metres(this.elapsed);
    this.anyaLane = Math.floor(this.random() * 3) - 1;
  }

  get anyaZ() {
    return this.wait <= ticks(approachTime)
      ? this.distance - this.encounterAt
      : -100;
  }

  act(action: Action) {
    if (this.phase !== "running" || this.carry) return;
    if (action === "left") this.lane = Math.max(-1, this.lane - 1);
    if (action === "right") this.lane = Math.min(1, this.lane + 1);
    if(this.flying)return
    if (action === "jump" && !this.y && !this.velocity && !this.sliding)
      this.velocity = 9;
    if (action === "slide") {
      if (this.y || this.velocity) this.velocity = -12;
      else if(!this.sliding) this.sliding = ticks(0.55);
    }
  }

  tick() {
    if (this.phase !== "running") return;
    if (this.carry) this.distance += this.pace * step * boost.speedMultiplier;
    else {
      this.distance += metres(this.elapsed + step) - metres(this.elapsed);
      this.elapsed += step;
    }
    this.x = approach(this.x, this.lane, 5);
    this.slavikX = approach(this.slavikX, this.x, 2.7);
    this.gap = approach(this.gap, this.danger ? 1.65 : 3.2, 3);
    if (this.stumble) this.stumble--;
    if (this.danger) this.danger--;
    if (this.splash) this.splash--;
    if (this.shieldBreak) this.shieldBreak--;
    if (this.carry) {
      this.updateCourse();
      if (!--this.carry) this.schedule();
      return;
    }
    if (this.sliding) this.sliding--;
    if(this.flightEnd){
      const remaining=this.flightEnd-this.distance
      const t=Math.max(0,Math.min(1,remaining/7,(approachBone+descent-remaining)/7))
      const start=remaining>descent?this.launchHeight:0;this.y=start+(altitude-start)*t*t*(3-2*t)
      if(!this.flying)this.flightEnd=0
    }else{
    this.velocity -= 24 * step;
    this.y = Math.max(0, this.y + this.velocity * step);
    if (!this.y) this.velocity = 0;}

    if (!--this.wait) {
      if (Math.abs(this.x - this.anyaLane) < 0.45) {
        this.lane = this.anyaLane;
        this.y = this.velocity = this.sliding = this.danger = 0;
        this.carry = ticks(boost.durationSeconds);
        this.clearUntil =
          this.distance +
          this.pace *
            (boost.durationSeconds * boost.speedMultiplier +
              boost.clearExitSeconds);
        this.updateCourse();
        return;
      }
      this.schedule();
    }
    this.updateCourse();
  }

  // Hide both obstacles and pickups on the reserved stretch for Anya.
  private reserved(at: number) {
    return (
      (at >= this.encounterAt - maxSpeed * approachTime - 1 &&
        at <= this.encounterAt + maxSpeed * boost.clearExitSeconds + 1) ||
      at <= this.clearUntil + 1
    );
  }

  private updateCourse() {
    for (const patch of this.patches) {
      if (patch.at < this.distance - 8) continue;
      if (this.reserved(patch.at)) patch.skipped = true;
      if (
        patch.skipped ||
        patch.used ||
        this.carry ||
        !this.sliding ||
        Math.abs(this.distance - patch.at) > 1.1 ||
        Math.abs(this.x - patch.lane) > 0.42
      )
        continue;
      patch.used = true;
      this.mudSlides++;
      this.splash = splashTicks;
      if (!this.shielded) this.charges++;
    }
    for (const row of this.rows) {
      if (row.at < this.distance - 8) {
        this.trail.next(row, this.random);
        const patch = this.patches.find((p) => p.at < this.distance - 8);
        if (patch && !isWall(row)) {
          patch.at = row.at - 20;
          patch.lane = (Math.floor(this.random() * 3) - 1) as -1 | 0 | 1;
          patch.used = patch.skipped = false;
        }
      }
      if(this.reserved(row.at)||isWall(row)&&(this.reserved(row.at-approachBone)||this.reserved(row.at+descent)))row.skipped=true
      const toWall=row.at-this.distance
      if(isWall(row)&&!row.skipped&&!row.launched&&!this.carry&&toWall<=approachBone&&toWall>approachBone-1){
        this.launchHeight=this.y;row.launched=true
        this.flightEnd=row.at+descent
        this.sliding=this.velocity=0
      }
      if (row.skipped || row.hit || Math.abs(row.at - this.distance) > 1)
        continue;
      if (!touches(row, this.distance, this.x, this.y)) continue;
      row.hit = true;
      if (this.shielded) {
        this.charges = 0;
        this.shieldBreak = breakTicks;
        continue;
      }
      if (this.danger) this.phase = "caught";
      else {
        this.danger = ticks(5);
        this.stumble = 36;
      }
    }
  }
}
