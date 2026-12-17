import { seeded, type Lane } from "./course.ts";

export type ChaseKind = "scooter" | "salo" | "fish" | "ball";
export type ChaseEvent = {
  kind: ChaseKind;
  at: number;
  lane: Lane;
  resolved: boolean;
  skipped?: boolean;
  targetLane?: number;
};

export const scooterNotice = 25;
export const saloCost = 5;

export class ChaseTrail {
  events: ChaseEvent[] = [];
  private nextAt = 380;
  private index = 0;

  reserve(start: number, gap: number) {
    if (start < this.nextAt) return gap;
    // The existing route seed already determines the distance and gap. A
    // separate draw leaves route, mud, and Anya randomness untouched.
    const draw = seeded(Math.round(start * 997 + gap * 83));
    draw();
    const order: ChaseKind[] = ["scooter", "salo", "ball", "salo", "fish", "salo"];
    const kind = order[this.index++ % order.length];
    const distance = Math.max(gap, kind === "scooter" ? 51 : kind === "salo" ? 33 : 25);
    this.events.push({
      kind,
      at: kind === "scooter" ? start + 29 :
        start + distance - (kind === "salo" ? 19 : 15),
      lane: kind === "salo" ? 0 : (Math.floor(draw() * 3) - 1) as Lane,
      resolved: false,
    });
    this.nextAt = start + 150 + Math.floor(draw() * 110);
    return distance;
  }
}
