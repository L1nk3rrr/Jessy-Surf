export const laneWidth = 2.4;
export const speed = 10;

// Gameplay sizes in metres. Rendering can change independently of these bounds.
export const bounds = {
  monster: { width: 1.98, height: 3, depth: 1.32 },
  wall: { width: 2.4, height: 2.65, depth: 1.2 },
  log: { width: 1.94, height: 0.64, depth: 0.64 },
  low: { width: 1.84, height: 0.86, depth: 1.12 },
  tall: { width: 1.98, height: 2.35, depth: 1.32 },
};
type Kind = keyof typeof bounds;
type Lane = -1 | 0 | 1;

function row(at: number, ...items: [Lane, Kind][]) {
  return {
    at,
    items: items.map(([lane, kind]) => ({ lane, kind })),
    wet: false,
    eaten: 0,
    launched: false,
    pattern: 0,
    hit: false,
    skipped: false,
  };
}

export function createCourse() {
  return [
    row(25, [0, "log"]),
    row(57, [0, "low"]),
    row(88, [0, "monster"]),
    row(115, [-1, "monster"], [0, "log"]),
    row(143, [0, "tall"], [1, "log"]),
    row(171, [-1, "wall"], [0, "wall"], [1, "wall"]),
    row(200, [-1, "tall"], [1, "monster"]),
    row(227, [-1, "log"], [0, "low"]),
    row(251, [0, "tall"], [1, "tall"]),
    row(278, [-1, "log"]),
  ].map((row, pattern) => ({ ...row, pattern }));
}

export type Row = ReturnType<typeof row>;

export function touches(row: Row, distance: number, x: number, feet: number) {
  // Jessie has a slightly forgiving footprint. One row can only count once,
  // even when a lane change crosses two adjacent bushes.
  for (const item of row.items) {
    const size = bounds[item.kind];
    if (
      Math.abs(distance - row.at) < size.depth / 2 + 0.32 &&
      Math.abs(x - item.lane) * laneWidth < size.width / 2 + 0.32 &&
      feet < size.height
    )
      return true;
  }
  return false;
}

// Give every detour at least 12 m before the next hurdle for a roll and jump.
export function createPatches() {
  const layout: [number, Lane][] = [
    [12, 0],
    [42, 0],
    [73, 1],
    [100, 0],
    [128, 1],

    [213, -1],
    [264, -1],
  ];
  return layout.map(([at, lane]) => ({
    at,
    lane,
    used: false,
    skipped: false,
  }));
}

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const maxSpeed = 16;
// Integral of the capped speed ramp, excluding time carried by Anya.
export function metres(t: number) {
  const u = Math.max(0, t - 30),
    ramp = Math.min(u, 60);
  return speed * t + 0.05 * ramp * ramp + 6 * (u - ramp);
}
const patterns = createCourse();
export function exits(row: Row, entries: number[], seconds: number) {
  return [-1, 0, 1].filter((lane) => {
    const item = row.items.find((o) => o.lane === lane);
    if (item?.kind === "tall" || item?.kind === "monster") return false;
    // Allow landing, reaction, two lane moves and jump preparation.
    return entries.some(
      (from) =>
        0.4 + 0.45 + Math.abs(from - lane) * 0.2 + (item ? 0.38 : 0) <= seconds,
    );
  });
}

export class Trail {
  last = 278;
  lanes = [-1, 0, 1];
  previous = 9;
  next(row: Row, random: () => number) {
    const gap = 36 + Math.floor(random() * 7);
    const first = Math.floor(random() * patterns.length);
    for (let i = 0; i < patterns.length; i++) {
      const index = (first + i) % patterns.length;
      if (index === this.previous) continue;
      const next = exits(patterns[index], this.lanes, (gap - 2) / maxSpeed);
      if (!next.length) continue;
      this.lanes = next;
      this.previous = index;
      row.items = patterns[index].items;
      row.pattern = index;
      row.at = this.last += gap;
      row.wet = false;
      row.eaten = 0;
      row.launched = row.skipped = row.hit = false;
      return;
    }
    row.at = this.last += gap;
    row.skipped = true;
    this.lanes = [-1, 0, 1];
  }
}

export const approachBone = 16;
export const descent = 18;
export const altitude = 3.45;
export const isWall = (row: Row) => row.items[0]?.kind === "wall";

export const airTrail = [
  { offset: -8, lane: -1 },
  { offset: 0, lane: 0 },
  { offset: 8, lane: -1 },
];
const left = [{ offset: -12, lane: -1 }];
const right = [{ offset: -12, lane: 1 }];
const empty: typeof left = [];
export function treats(row: Row) {
  if (isWall(row)) return airTrail;
  if (row.pattern === 1 || row.pattern === 3) return left;
  if (row.pattern === 6) return right;
  return empty;
}

export function pondLane(row: Row) {
  switch (row.pattern) {
    case 0:
      return 1;
    case 1:
    case 4:
      return -1;
    case 9:
      return 0;
    default:
      return null;
  }
}
