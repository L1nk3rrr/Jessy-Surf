export const laneWidth = 2.4;
export const speed = 10;
export const loopLength = 30 * speed;

// Gameplay sizes in metres. Rendering can change independently of these bounds.
export const bounds = {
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
    hit: false,
    skipped: false,
  };
}

export function createCourse() {
  return [
    row(25, [0, "log"]),
    row(57, [0, "low"]),
    row(88, [0, "tall"]),
    row(115, [-1, "tall"], [0, "log"]),
    row(143, [0, "tall"], [1, "log"]),
    row(171, [-1, "low"], [0, "low"], [1, "low"]),
    row(200, [-1, "tall"], [1, "tall"]),
    row(227, [-1, "log"], [0, "low"]),
    row(251, [0, "tall"], [1, "tall"]),
    row(278, [-1, "log"]),
  ];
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
    [157, -1],
    [186, 0],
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
