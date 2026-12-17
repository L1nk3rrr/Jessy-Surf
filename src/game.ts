import { anyaStop, gapsAhead, planBone, type AnyaStop } from "./boost-route.ts";
import { ChaseTrail, saloCost, scooterNotice } from "./chase.ts";
import { WordHunt } from "./word.ts";
import anya from "../design/characters/anya.json" with { type: "json" };

import {
  type Row,
  type Lane,
  type Bone,
  boneHeight,
  boneTrail,
  pondLane,
  escapeLane,
  treats,
  createPatches,
  createCourse,
  Trail,
  metres,
  seeded,
  maxSpeed,
  speed,
  touches,
  sectionOverlaps,
  boardwalkHeight,
  laneWidth,
  snackHeight,
} from "./course.ts";

const boost = anya.encounter;
export const step = 1 / 120;

const ticks = (seconds: number) => Math.round(seconds / step);
export const splashTicks = ticks(0.55);
export const breakTicks = ticks(1.2);
const approach = (value: number, goal: number, rate: number) =>
  value +
  Math.sign(goal - value) * Math.min(Math.abs(goal - value), rate * step);

export type Action = "left" | "right" | "jump" | "slide" | "poop" | "ball";
export class Run {
  phase: "ready" | "running" | "paused" | "caught" = "ready";
  distance = 0;
  lane = 0;
  x = 0;
  y = 0;
  velocity = 0;
  groundHeight = 0;
  private support?: Row;

  get airborne() {
    return this.y > this.groundHeight || this.velocity > 0;
  }
  private chase = new ChaseTrail();
  get events() {
    return this.chase.events;
  }
  salo = 0;
  cleanup = 0;
  fishPause = 0;
  ballOffer = 0;
  ballBoost = 0;
  ballLaunch?: { at: number; lane: number; age: number };

  get canPoop() {
    return this.phase === "running" && this.salo >= saloCost && this.danger > 0 &&
      !this.flying && !this.fishPause && !this.cleanup;
  }

  sliding = 0;
  slavikX = 0;
  gap = 3.2;
  danger = 0;
  stumble = 0;
  carry = 0;
  private nextAnya = 0;
  private nextBone = 60;
  private plannedAnya?: AnyaStop;
  anyaStop?: AnyaStop;
  get anyaLane() {
    return (this.plannedAnya ?? this.anyaStop)?.lane ?? 0;
  }
  rows = createCourse();
  visibleRows = this.rows;
  patches = createPatches();
  bones: Bone[] = [];
  activeBone?: Bone;
  private airSnacks: ReturnType<typeof boneTrail> = [];
  get flightEnd() {
    return this.activeBone?.end ?? 0;
  }
  get flying() {
    return this.flightEnd > this.distance;
  }
  readonly waterTime = ticks(1.6);
  waterAt = 0;
  waterX = 0;
  slow = 0;
  rainbow = 0;
  multiplier = 1;
  snacks = 0;
  points = 0;
  hunt = new WordHunt();
  get speedFactor() {
    const boostFactor = this.carry ? boost.speedMultiplier : this.rainbow ? 1.25 : 1;
    return (this.slow ? 0.6 : 1) * boostFactor;
  }
  scaredUntil = 0;
  fright = 0;
  get monsterWarning() {
    let nearest;
    for (const row of this.rows) {
      const gap = row.at - this.distance;
      if (
        row.skipped ||
        row.hit ||
        row.section ||
        gap <= 0 ||
        gap > Math.max(21, this.pace * this.speedFactor * 1.35)
      )
        continue;
      if (!nearest || row.at < nearest.at) nearest = row;
    }
    if (
      !nearest ||
      !nearest.items.some((i) => i.kind === "monster" && i.lane === this.lane)
    )
      return "";
    const delta = escapeLane(nearest, this.lane) - this.lane;
    const arrow = (delta < 0 ? "←" : "→").repeat(Math.abs(delta));
    return "Дуля! Зміни смугу " + arrow;
  }
  get fleeing() {
    return this.scaredUntil > this.distance;
  }
  charges = 0;
  mudSlides = 0;
  splash = 0;
  shieldBreak = 0;

  get slideDepth() {
    return Math.max(
      0,
      Math.min(1, this.sliding / 12, (ticks(0.55) - this.sliding) / 10),
    );
  }

  get shielded() {
    return this.charges === 3 || this.ballBoost > 0;
  }

  private boostRandom: () => number;
  private random: () => number;

  trail = new Trail();
  elapsed = 0;
  get pace() {
    return Math.min(maxSpeed, speed + Math.max(0, this.elapsed - 30) * 0.1);
  }
  constructor(
    random = seeded(Math.floor(Math.random() * 4294967296)),
    practice: boolean | "anya" = false,
  ) {
    this.random = random;
    this.boostRandom = seeded(Math.floor(random() * 4294967296));
    if (practice) {
      this.distance = 5000;
      this.elapsed = 90;
      this.trail.last = this.distance + 38;
      this.nextBone = this.distance + 60;
    }
    this.scheduleAnya();
    if (practice === "anya") {
      this.plannedAnya = { at: this.distance + 32, lane: 0 };
    }
    if (practice) this.updateCourse();
    this.planBoosts();
  }

  private scheduleAnya() {
    const [min, max] = boost.intervalSeconds;
    this.nextAnya = this.distance + this.pace * (min + this.boostRandom() * (max - min));
  }

  get anyaZ() {
    const marker = this.plannedAnya ?? this.anyaStop;
    return marker ? this.distance - marker.at : -100;
  }

  private planBoosts() {
    const lead = this.distance + 66;
    const needAnya = !this.plannedAnya && !this.carry && this.nextAnya - lead < 60;
    const needBone = !this.bones.length && this.nextBone - lead < 60;
    if ((!needAnya && !needBone) || this.planAt > this.distance) return;
    this.planAt = this.distance + 2;
    const gaps = gapsAhead(this.rows);
    if (needAnya) {
      const lane = (Math.floor(this.nextAnya) % 3 - 1) as Lane;
      this.plannedAnya = anyaStop(gaps, Math.max(lead, this.nextAnya), lane, this.events, this.bones[0]);
    }
    if (needBone) {
      const lane = (Math.floor(this.nextBone) % 3 - 1) as Lane;
      const bone = planBone(gaps, Math.max(lead, this.nextBone), lane, this.events, this.plannedAnya);
      if (bone) this.bones.push(bone);
    }
  }
  private planAt = 0;

  private updateBoosts() {
    const marker = this.plannedAnya;
    if (marker && this.distance >= marker.at - 0.6) {
      if (!this.flying && !this.carry && this.y < 0.7 && Math.abs(this.x - marker.lane) < 0.44) {
        this.plannedAnya = undefined;
        this.carry = ticks(boost.durationSeconds);
        this.sliding = 0;
      } else if (this.distance > marker.at + 0.6) {
        this.plannedAnya = undefined;
        this.anyaStop = marker;
        this.scheduleAnya();
      }
    }

    const bone = this.bones[0];
    if (!bone || bone.used) return;
    if (this.distance > bone.at + 0.9) {
      bone.used = true;
      this.nextBone = this.distance + 430 + this.boostRandom() * 260;
    } else if (this.distance >= bone.at - 0.65 && !this.carry &&
        Math.abs(this.x - bone.lane) < 0.44 && this.y < 0.7) {
      bone.used = true;
      this.activeBone = bone;
      this.airSnacks = boneTrail(bone);
      this.support = undefined;
      this.groundHeight = this.y = this.velocity = this.sliding = 0;
      this.nextBone = bone.end + 430 + this.boostRandom() * 260;
    }
  }

  act(action: Action) {
    if (this.phase !== "running") return;
    if (action === "poop") {
      if (this.canPoop) {
        this.salo -= saloCost;
        this.danger = 0;
        this.cleanup = ticks(4);
      }
      return;
    }
    if (action === "ball") {
      if (this.ballOffer && !this.flying) {
        this.ballOffer = 0;
        this.ballBoost = ticks(7);
        this.rainbow = Math.max(this.rainbow, this.ballBoost);
        this.ballLaunch = { at: this.distance, lane: this.x, age: 0 };
      }
      return;
    }
    if (this.fleeing) return;
    if (action === "left") this.lane = Math.max(-1, this.lane - 1);
    if (action === "right") this.lane = Math.min(1, this.lane + 1);
    if (this.flying) return;
    if (action === "jump" && !this.airborne && !this.velocity && !this.sliding)
      this.velocity = 9;
    if (action === "slide") {
      if (this.airborne || this.velocity) this.velocity = -12;
      else if (!this.sliding) this.sliding = ticks(0.55);
    }
  }

  tick() {
    if (this.phase !== "running") return;
    const before = this.distance;
    const carrying = this.carry > 0;
    const carryFactor = carrying ? boost.speedMultiplier : 1;
    const rate = this.speedFactor / carryFactor;
    const travel = metres(this.elapsed + step * rate) - metres(this.elapsed);
    this.distance += travel * carryFactor;
    this.elapsed += step * rate;
    this.points += (this.distance - before) * this.multiplier;
    if (this.slow) this.slow--;
    if (this.rainbow && !--this.rainbow) this.multiplier = 1;
    const beforeX = this.x;
    this.x = approach(this.x, this.lane, this.fleeing ? 12 : 5);
    this.slavikX = approach(this.slavikX, this.x, 2.7);
    if (this.fishPause <= ticks(9)) {
      const target = this.fishPause ? 15 : this.cleanup ? 7 : this.danger ? 1.65 : 3.2;
      this.gap = approach(this.gap, target, this.fishPause ? 11 : 3);
    }
    if (this.cleanup) this.cleanup--;
    if (this.fishPause) this.fishPause--;
    if (this.ballOffer) this.ballOffer--;
    if (this.ballBoost) this.ballBoost--;
    if (this.ballLaunch && ++this.ballLaunch.age >= ticks(2)) this.ballLaunch = undefined;
    if (this.stumble) this.stumble--;
    if (this.danger) this.danger--;
    if (this.fright) this.fright--;
    if (this.splash) this.splash--;
    if (this.shieldBreak) this.shieldBreak--;
    if (this.sliding) this.sliding--;
    const bone = this.activeBone;
    if (bone) {
      this.y = boneHeight(bone, this.distance);
      if (this.distance >= bone.end) {
        this.activeBone = undefined;
      } else {
        for (const [i, snack] of this.airSnacks.entries()) {
          if (bone.eaten & (1 << i) || Math.abs(snack.at - this.distance) > 0.85 ||
            Math.abs(snack.lane - this.x) > 0.44) continue;
          bone.eaten |= 1 << i;
          this.rewardSnack();
        }
      }
    } else {
      this.updateHeight(before, beforeX);
    }

    this.updateCourse();
    if (this.wasCaught()) return;
    this.updateBoosts();
    this.updateChase();
    if (carrying && !--this.carry) {
      this.anyaStop = { at: this.distance, lane: this.lane as Lane };
      this.scheduleAnya();
    }
    if (this.bones[0]?.used && !this.activeBone && this.distance > this.bones[0].at + 8)
      this.bones.shift();
    this.planBoosts();
  }

  private rewardSnack() {
    this.snacks++;
    this.multiplier = Math.min(5, this.multiplier + 1);
    this.rainbow = Math.max(this.ballBoost, ticks(4));
  }

  private updateChase() {
    for (const event of this.events) {
      if (event.resolved) continue;
      const gap = event.at - this.distance;
      if (gap < -1.5) {
        event.resolved = true;
        continue;
      }
      if (event.kind === "scooter" && gap <= scooterNotice && !this.flying) {
        if (event.targetLane === undefined) {
          event.targetLane = event.lane;
          this.lane = event.lane;
        }
        if (gap <= 0) {
          event.resolved = true;
          if (Math.abs(event.targetLane - this.x) < 0.6)
            this.hitChaser(true);
        }
      } else if (Math.abs(gap) <= 1) {
        if (event.kind === "salo" && this.y < 2.4 && Math.abs(this.x) >= 0.53) {
          event.resolved = true;
          this.hitChaser();
        } else if (Math.abs(event.lane - this.x) < 0.44 && this.y < 0.65) {
          event.resolved = true;
          if (event.kind === "salo") this.salo = Math.min(saloCost, this.salo + 1);
          if (event.kind === "ball") this.ballOffer = ticks(3);
          if (event.kind === "fish") {
            this.fishPause = ticks(10);
            this.danger = 0;
          }
        }
      }
    }
    while (this.events.length && this.events[0].at < this.distance - 25)
      this.events.shift();
  }

  private updateHeight(before: number, beforeX: number) {
    const walk = this.rows.find((row) => {
      const section = row.section;
      return (
        !row.skipped &&
        section?.kind === "boardwalk" &&
        this.distance >= row.at + section.start &&
        this.distance <= row.at + section.end &&
        Math.abs(this.x - section.lane) * laneWidth <= section.width / 2
      );
    });
    const section = walk?.section;
    const floor =
      walk && section?.kind === "boardwalk"
        ? boardwalkHeight(section, this.distance - walk.at)
        : 0;
    const onWalk = walk && this.support === walk && this.velocity === 0;
    let previousFloor = floor;
    if (
      walk &&
      section?.kind === "boardwalk" &&
      (before <= walk.at + section.start ||
        Math.abs(beforeX - section.lane) * laneWidth <= section.width / 2)
    )
      previousFloor = boardwalkHeight(section, before - walk.at);
    const previousWalk = this.support?.section;
    const leavingRamp =
      this.support &&
      previousWalk?.kind === "boardwalk" &&
      this.velocity === 0 &&
      this.distance > this.support.at + previousWalk.end &&
      Math.abs(this.x - previousWalk.lane) * laneWidth <= previousWalk.width / 2;
    const nextY = this.y + (this.velocity - 24 * step) * step;
    if (onWalk || leavingRamp || (this.y >= previousFloor && nextY <= floor)) {
      this.support = walk;
      this.groundHeight = this.y = floor;
      this.velocity = 0;
      return;
    }
    this.support = undefined;
    this.groundHeight = 0;
    this.velocity -= 24 * step;
    this.y = Math.max(0, nextY);
    if (!this.y) this.velocity = 0;
  }

  private updateCourse() {
    for (const patch of this.patches) {
      if (patch.at < this.distance - 8) continue;
      if (
        patch.skipped ||
        patch.used ||
        this.y > 0.1 ||
        !this.sliding ||
        Math.abs(this.distance - patch.at) > 1.1 ||
        Math.abs(this.x - patch.lane) > 0.42
      )
        continue;
      patch.used = true;
      this.mudSlides++;
      this.splash = splashTicks;
      if (this.charges < 3) this.charges++;
    }
    for (const row of this.rows) {
      if (row.at + (row.section?.end ?? 0) < this.distance - 8) {
        const gap = this.trail.next(row, this.random, (start, gap) => this.chase.reserve(start, gap));
        const patch = this.patches.find((p) => p.at < this.distance - 8);
        const patchAt = row.at - 12;
        if (
          gap >= 24 &&
          patch &&
          !row.section &&
          !this.rows.some(
            (other) => other.section && sectionOverlaps(other, patchAt - 2, patchAt + 2),
          ) &&
          !this.events.some((event) => Math.abs(event.at - patchAt) < 7)
        ) {
          patch.at = patchAt;
          patch.lane = (Math.floor(this.random() * 3) - 1) as -1 | 0 | 1;
          patch.used = patch.skipped = false;
        }
      }
      const toRow = row.at - this.distance;
      if (!row.skipped) {
        const pond = pondLane(row);
        if (
          pond !== null &&
          !row.wet &&
          Math.abs(toRow) < 1.72 &&
          Math.abs(pond - this.x) < 0.49 &&
          this.y < 0.09
        ) {
          row.wet = true;
          this.slow = this.waterTime;
          this.waterAt = this.distance;
          this.waterX = this.x;
        }
        const trail = treats(row);
        for (let i = 0; i < trail.length; i++) {
          const snack = trail[i];
          if (
            row.eaten & (1 << i) ||
            Math.abs(toRow + snack.offset) > 0.85 ||
            Math.abs(this.x - snack.lane) > 0.44
          )
            continue;
          const feet = this.y - snackHeight(row, snack.offset);
          if (feet < -0.15 || feet > 0.65) continue;
          row.eaten |= 1 << i;
          this.rewardSnack();
        }
      }
      this.collide(row);
    }
    this.points += this.hunt.update(
      this.rows,
      this.distance,
      this.x,
      this.y,
    );
  }
  private wasCaught() {
    return this.phase === "caught";
  }
  private collide(row: Row) {
    if (
      row.skipped ||
      row.hit ||
      this.y > 3.03 ||
      (!row.section && Math.abs(row.at - this.distance) > 1)
    )
      return;
    if (!touches(row, this.distance, this.x, this.y, this.slideDepth)) return;
    row.hit = true;
    const monster = row.items.find(
      (o) => o.kind === "monster" && Math.abs(o.lane - this.x) < 0.55,
    );
    if (monster) {
      // Recoil to the nearest open side, even when protected by a shield.
      this.lane = escapeLane(row, this.x);
      this.fright = ticks(1.2);
      this.scaredUntil = row.at + 1.5;
    }
    this.hitChaser();
  }

  private hitChaser(immediate = false) {
    if (this.ballBoost) return;
    if (this.charges === 3) {
      this.charges = 0;
      this.shieldBreak = breakTicks;
      return;
    }
    if (this.cleanup || this.fishPause) {
      this.stumble = 36;
      this.slow = Math.max(this.slow, ticks(0.65));
      return;
    }
    if (immediate || this.danger) this.phase = "caught";
    else {
      this.danger = ticks(5);
      this.stumble = 36;
    }
  }
}
