import { isWall, pondLane, sectionOverlaps, treats, type Row } from "./course.ts";

const words = [
  "ДЖЕССІ",
  "ЛАПКА",
  "ХВІСТ",
  "ПАРК",
  "КІСТКА",
  "ДРУГ",
  "ГРА",
  "СТРИБОК",
  "ЛІС",
  "БІГ",
  "ВУХА",
  "ЛІТО",
  "ДОЩ",
  "МОРЕ",
];
export function dailyWord(now = Date.now()) {
  const day = Math.floor(now / 86400000);
  const index = Math.imul(day ^ (day >>> 5), 0x9e3779b1) >>> 0;
  return words[index % words.length];
}
export const wordReward = 1000;

export class WordHunt {
  count = 0;
  at = 0;
  lane = 0;
  private next = 0;
  readonly word = dailyWord();
  get letter() {
    return this.word[this.count];
  }
  update(
    rows: Row[],
    distance: number,
    x: number,
    y: number,
    blocked: boolean,
  ) {
    if (!this.letter) return 0;
    if (blocked || distance > this.at + 0.92) this.at = 0;
    if (blocked) return 0;
    if (!this.at) {
      // Show only one letter. A missed one returns at the next safe gap.
      let nearest = Infinity;
      for (const row of rows) {
        if (row.skipped || row.section || isWall(row) || row.at > distance + 65) continue;
        const at = row.at - (row.at <= 278 ? 21 : 14);
        if (at < distance + 22 || at < this.next || at >= nearest) continue;
        if (rows.some((r) => !r.skipped && sectionOverlaps(r, at - 9, at + 9))) continue;
        const snacks = treats(row);
        for (const lane of [0, 1, -1]) {
          if (
            pondLane(row) === lane ||
            row.items.some(
              (i) =>
                i.lane === lane &&
                (i.kind === "monster" ||
                  i.kind === "cart" ||
                  i.kind === "tall"),
            )
          )
            continue;
          if (
            snacks.some(
              (s) => s.lane === lane && Math.abs(row.at + s.offset - at) < 4,
            )
          )
            continue;
          this.lane = lane;
          nearest = at;
          break;
        }
      }
      if (Number.isFinite(nearest)) this.at = nearest;
    }
    if (
      !this.at ||
      Math.abs(distance - this.at) > 0.9 ||
      Math.abs(this.lane - x) > 0.44 ||
      y > 1.1
    )
      return 0;
    this.next = this.at + 55;
    this.at = 0;
    this.count++;
    return this.count === this.word.length ? wordReward : 0;
  }
}
