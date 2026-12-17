export const laneWidth = 2.4;
export const speed = 10;

// Gameplay sizes in metres. Rendering can change independently of these bounds.
export const bounds = {
  cart: { width: 1.88, height: 2.17, depth: 2 },
  beam: { width: 2.26, height: 2.8, depth: 0.56 },
  monster: { width: 1.98, height: 3, depth: 1.32 },
  wall: { width: 2.4, height: 2.65, depth: 1.2 },
  log: { width: 1.94, height: 0.64, depth: 0.64 },
  low: { width: 1.84, height: 0.86, depth: 1.12 },
  tall: { width: 1.98, height: 2.35, depth: 1.32 },
};
type Kind = keyof typeof bounds;
export type Lane = -1 | 0 | 1;

type Footprint = {
  lane: -1 | 1;
  start: number;
  end: number;
  width: number;
};
type Boardwalk = Footprint & {
  kind: "boardwalk";
  ramp: number;
  height: number;
};
export type Section = (Footprint & { kind: "fence" }) | Boardwalk;

export function boardwalkHeight(section: Boardwalk, offset: number) {
  const rise = (offset - section.start) / section.ramp;
  const fall = (section.end - offset) / section.ramp;
  return section.height * Math.max(0, Math.min(1, rise, fall));
}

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
    section: undefined as Section | undefined,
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

// Cap the advance so a cart cannot overtake the adjacent gate.
// Collision and rendering use the same position throughout its approach.
export function cartShift(z: number) {
  return Math.max(-7, Math.min(3, z * 0.42));
}
export function touches(
  row: Row,
  distance: number,
  x: number,
  feet: number,
  slide = 0,
) {
  const section = row.section;
  if (section?.kind === "fence") {
    const offset = distance - row.at;
    return (
      offset > section.start - 0.32 &&
      offset < section.end + 0.32 &&
      Math.abs(x - section.lane) * laneWidth < section.width / 2 + 0.32
    );
  }
  // Jessie has a slightly forgiving footprint. One row can only count once,
  // even when a lane change crosses two adjacent bushes.
  for (const item of row.items) {
    const size = bounds[item.kind];
    if (
      Math.abs(
        distance -
          row.at +
          (item.kind === "cart" ? cartShift(distance - row.at) : 0),
      ) <
        size.depth / 2 + 0.32 &&
      Math.abs(x - item.lane) * laneWidth < size.width / 2 + 0.32 &&
      (item.kind === "beam" ? slide < 0.55 : feet < size.height)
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
// Each symbol describes all three lanes. Uppercase lanes are clear gates,
// lowercase lanes require jumping there. The arrow panels require sliding.
const gates = {
  L: ".TM",
  C: "T.M",
  R: "MT.",
  l: "JTT",
  c: "TJT",
  r: "TTJ",
  J: "JBJ",
  D: "DDD",
  A: "DJT",
  B: "TJD",
  X: "DTJ",
  Y: "JTD",
  P: "DTT",
  Q: "TDT",
  S: "TTD",
  U: "J.T",
  V: "T.J",
  E: ".KT",
  F: "TK.",
  G: "K.K",
  e: "JKT",
  f: "TKJ",
  g: "KDK",
  a: ".TT",
  b: "T.T",
  d: "TT.",
} as const;
const kinds: Record<string, Kind> = {
  K: "cart",
  T: "tall",
  M: "monster",
  D: "beam",
  J: "log",
  B: "low",
};
const symbols = Object.keys(gates) as (keyof typeof gates)[];
const intro = createCourse();
export const patterns = [
  ...intro,
  ...symbols.map((key, i) => {
    const items: [Lane, Kind][] = [];
    for (const [lane, symbol] of [...gates[key]].entries()) {
      if (symbol !== ".") items.push([(lane - 1) as Lane, kinds[symbol]]);
    }
    return { ...row(0, ...items), pattern: intro.length + i };
  }),
];

const fences = ([-1, 1] as const).map((lane, i) => ({
  ...row(0),
  pattern: patterns.length + i,
  section: { kind: "fence", lane, start: -12, end: 12, width: 1.5 } as Section,
}));
patterns.push(...fences);

const boardwalks = ([-1, 1] as const).map((lane, i) => ({
  ...row(0),
  pattern: patterns.length + i,
  section: {
    kind: "boardwalk", lane, start: -12, end: 12, width: 1.92,
    ramp: 6, height: 1.9,
  } satisfies Boardwalk,
}));
patterns.push(...boardwalks);

const sectionGap = 40;

export const sectionOverlaps = (row: Row, start: number, end: number) =>
  row.at + (row.section?.start ?? 0) <= end &&
  row.at + (row.section?.end ?? 0) >= start;

const routes = [
  ["LC", "RC", "JU", "JV", "CR", "CL", "LU", "RV"],
  ["LCJ", "JCR", "RCL", "LCR", "DCR", "DCL", "JCD", "DCJ"],
  ["LlCR", "RrCL", "CRDl", "CLDr", "AJRC", "BJLC", "LCDJ", "RCDJ"],
  [
    "ECrDRL",
    "FcLDRE",
    "DRcEAP",
    "DLcFBS",
    "XGLJQF",
    "YGRJQE",
    "PJGRSl",
    "SJGLPr",
  ],
  [
    "LQRCJlFG",
    "RQLCJrEG",
    "JPlGFDLE",
    "JSrGEDRF",
    "XDcEFJgL",
    "YDcFEJgR",
    "ECFBregL",
    "FCEAlfgR",
  ],
  [
    "RgeDFEPlG",
    "LgfDEFSrG",
    "PDcFXEJlF",
    "SDcEYFJrE",
    "ERcQFlDGP",
    "FLcQErDGS",
    "JPEFgCSrL",
    "JSFEgCPlR",
  ],
  [
    "eFgLrDSGEPf",
    "fEgRlDPGFSe",
    "PFeGSLrfQDE",
    "SEfGPRleQDF",
    "JEgFLrQDFeG",
    "JFgERlQDEfG",
    "EGFPlDrQFeL",
    "FGESrDlQEfR",
  ],
];
export function tier(at: number) {
  return [600, 1300, 2300, 3600, 5200, 7600].filter(
    (threshold) => at >= threshold,
  ).length;
}

export const fastest = maxSpeed * 1.25;
export function exits(row: Row, entries: number[], seconds: number) {
  return [-1, 0, 1].filter((lane) => {
    const kind = row.items.find((o) => o.lane === lane)?.kind;
    if (row.section?.kind === "fence" && row.section.lane === lane) return false;
    if (kind === "monster" || kind === "cart" || kind === "tall") return false;
    // Steering can overlap landing. Allow reaction, then up to two lane
    // changes, and enough time to initiate the next vertical move.
    const prepare =
      kind === "beam" ? 0.26 : kind === "log" || kind === "low" ? 0.36 : 0;
    return entries.some(
      (from) =>
        Math.max(0.4, 0.32 + Math.abs(from - lane) * 0.2) + prepare <= seconds,
    );
  });
}

export class Trail {
  last = 278;
  lanes = [-1, 0, 1];
  previous = 9;
  private recent: string[] = [];
  private pending: number[] = [];
  private sinceFlight = 0;
  private sinceSection = 0;
  private nextBoardwalk = false;
  private refill(random: () => number) {
    const level = tier(this.last);
    const candidates = routes[level].filter(
      (s) =>
        !this.recent.includes(s) &&
        symbols.indexOf(s[0] as keyof typeof gates) + intro.length !==
          this.previous,
    );
    const sequence = candidates[Math.floor(random() * candidates.length)];
    this.recent = [sequence, ...this.recent.slice(0, 2)];
    this.pending = [...sequence].map(
      (s) => intro.length + symbols.indexOf(s as keyof typeof gates),
    );
    // A recovery row between combinations. Keep automatic flights rare.
    this.sinceFlight++;
    if (this.sinceFlight >= (level >= 4 ? 6 : 4) && random() < 0.55) {
      this.pending.push(5);
      this.sinceFlight = 0;
    } else {
      this.pending.push([0, 1, 3, 4, 7, 9][Math.floor(random() * 6)]);
    }
  }
  next(target: Row, random: () => number, recoveryGap?: (start: number, gap: number) => number) {
    const level = tier(this.last);
    const fresh = !this.pending.length;
    if (fresh) {
      this.refill(random);
      if (++this.sinceSection >= 5 && this.previous !== 5) {
        this.sinceSection = 0;
        const variants = this.nextBoardwalk ? boardwalks : fences;
        const section = variants[Math.floor(random() * variants.length)];
        this.nextBoardwalk = !this.nextBoardwalk;
        this.previous = section.pattern;
        this.lanes = exits(section, [-1, 0, 1], 2);
        Object.assign(target, section, { at: (this.last += sectionGap) });
        return sectionGap;
      }
    }
    const index = this.pending.shift()!;
    const candidate = patterns[index];
    const rest = index < intro.length;
    let gap = [32, 27, 23, 19, 15, 13, 12][level] + Math.floor(random() * 4);
    if (fresh) gap += level >= 4 ? 3 : 6;
    if (patterns[this.previous].section) gap = Math.max(gap, sectionGap);
    if (rest) gap = Math.max(33, gap + 6);
    if (isWall(candidate) || this.previous === 5) gap = Math.max(gap, 43);
    // Budget for the fastest rainbow run. Extend a tight transition rather
    // than silently removing a required gate or assuming a shield.
    for (; gap < 44; gap++) {
      if (
        this.lanes.every(
          (lane) => exits(candidate, [lane], (gap - 2) / fastest).length,
        )
      )
        break;
    }
    if (gap === 44) throw new Error("Unreachable gate " + index);
    // A flight or sprint may remove the preceding row. Reserve the next
    // transition for every legal exit, including those unlocked by a skip.
    this.lanes = exits(candidate, [-1, 0, 1], 2);
    if (rest && !isWall(candidate) && this.previous !== 5 && !patterns[this.previous].section)
      gap = recoveryGap?.(this.last, gap) ?? gap;
    this.previous = index;
    Object.assign(target, candidate, { at: (this.last += gap) });
    return gap;
  }
}

export const approachBone = 16;
export const descent = 82;
export const altitude = 3.45;
export const isWall = (row: Row) => row.items[0]?.kind === "wall";

// Air trails use one bit per pickup in Row.eaten (maximum 32).
export const airTrail = [-1, 0, -1, 0, 1, 0, -1].flatMap((lane, i) =>
  [0, 1, 2].map((j) => ({ lane, offset: -8 + i * 12 + j * 3 })),
);
const singles = [-1, 0, 1].map((lane) => [{ offset: -12, lane }]);
const pairs = [-1, 0, 1].map((lane) => [
  { offset: -10, lane },
  { offset: -6, lane },
]);
const empty: typeof airTrail = [];
const sectionTreats = [-9, -5, -1, 3, 7, 11].map((offset) => ({
  offset,
  lane: 0,
}));
const deckTreats = ([-1, 1] as const).map((lane) =>
  [-5, -2, 1, 4].map((offset) => ({ offset, lane })),
);
export function treats(row: Row) {
  if (row.section?.kind === "boardwalk")
    return deckTreats[(row.section.lane + 1) / 2];
  if (row.section) return sectionTreats;
  if (isWall(row)) return airTrail;
  if (row.at <= 278) {
    if ([0, 1, 2, 4].includes(row.pattern)) return singles[0];
    if (row.pattern === 9) return pairs[2];
    return empty;
  }
  // Alternate rewarded gates with breaks so the four-second boost can expire.
  if (row.at % 5 >= 2) return empty;
  const beam = row.items.find((o) => o.kind === "beam");
  if (beam) return pairs[beam.lane + 1];
  for (const lane of [0, -1, 1]) {
    if (pondLane(row) !== lane && !row.items.some((o) => o.lane === lane))
      return pairs[lane + 1];
  }
  return empty;
}

export function snackHeight(row: Row, offset: number) {
  return row.section?.kind === "boardwalk"
    ? boardwalkHeight(row.section, offset)
    : 0;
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

// The warning and recoil agree even when the middle lane is blocked.
export function escapeLane(row: Row, from: number) {
  return [-1, 0, 1]
    .filter((lane) => !row.items.some((o) => o.lane === lane))
    .sort((a, b) => Math.abs(a - from) - Math.abs(b - from))[0];
}

export function sprintRows() {
  return Array.from({ length: 4 }, () => ({ ...row(0), skipped: true }));
}
export function slalom(rows: Row[], at: number, speed: number, entry: number) {
  const count = at >= 4000 ? 4 : 3;
  const side = entry === 0 ? (Math.floor(at) % 2 ? 1 : -1) : -entry;
  const path = entry === 0 ? [side, 0, -side, 0] : [0, side, 0, -side];
  rows.forEach((slot, i) => {
    const lane = path[i];
    const gate = lane === 0 ? "b" : lane === 1 ? "d" : "a";
    Object.assign(slot, patterns[intro.length + symbols.indexOf(gate)], {
      at: at + speed * (count === 3 ? 1.05 + i * 1.12 : 0.9 + i * 0.86),
      skipped: i >= count,
    });
  });
}
