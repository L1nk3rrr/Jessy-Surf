import { exits, fastest, type Bone, type Lane, type Row } from "./course.ts";
import type { ChaseEvent } from "./chase.ts";

export type AnyaStop = { at: number; lane: Lane };

type Gap = { start: number; end: number; next: Row };

export function gapsAhead(rows: Row[]): Gap[] {
  const ordered = [...rows].filter((row) => !row.skipped).sort((a, b) => a.at - b.at);
  return ordered.slice(1).map((next, i) => ({
    start: ordered[i].at + (ordered[i].section?.end ?? 0),
    end: next.at + (next.section?.start ?? 0),
    next,
  }));
}

export function anyaStop(
  gapsAhead: Gap[],
  minimum: number,
  preferred: Lane,
  events: ChaseEvent[],
  bone?: Bone,
): AnyaStop | undefined {
  for (const { start, end, next } of gapsAhead) {
    const at = start + 7;
    if (at < minimum || end - at < 14 || events.some((event) => Math.abs(event.at - at) < 14) ||
      (bone && at >= bone.at - 10 && at <= bone.end + 10)) continue;
    const lanes = [preferred, 0, -1, 1] as const;
    const lane = lanes.find((lane) => exits(next, [lane], (end - at - 2) / fastest).length);
    if (lane !== undefined) return { at, lane };
  }
}

export function planBone(
  gapsAhead: Gap[],
  minimum: number,
  lane: Lane,
  events: ChaseEvent[],
  anya?: AnyaStop,
): Bone | undefined {
  for (const gap of gapsAhead) {
    const at = gap.start + 9;
    if (at < minimum || gap.end - at < 8) continue;
    for (const landing of gapsAhead) {
      const end = landing.start + 12;
      if (end < at + 57 || end > at + 105 || landing.end - end < 15) continue;
      if (![-1, 0, 1].every((from) => exits(landing.next, [from], (landing.end - end - 2) / 20).length))
        continue;
      if (events.some((event) => event.at >= at - 8 && event.at <= end + 8) ||
          (anya && anya.at >= at - 10 && anya.at <= end + 10))
        break;
      return { at, lane, end, used: false, eaten: 0 };
    }
  }
}

