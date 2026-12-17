# Route expansion implementation

## Long fence

After every five recurring sequences, the trail can insert a fence in a seeded outer lane. If the preceding recovery row is a flight wall, insertion waits for a later sequence boundary. The first possible insertion is after four full recurring sequences and the original tutorial.

The fence spans from 12 m before its row marker to 12 m after it. Collision uses the rendered 1.5 m width and extends 0.32 m around the footprint for Jessie's body. The next row center is at least 40 m from the fence center, leaving 28 m beyond the tail. The center lane carries six pickups and the other outer lane is an open bypass. The row stays in the pool through 8 m beyond the tail.

To reproduce generation without timing or pickup inputs, initialize `Trail` and call `next` with `seeded(21)` until the first `row.section`. This yields a right-side fence at 780 m on the fence branch. In a full run, Anya scheduling and mud placement also use the seeded stream, so use a recorded input replay to reproduce exact placements. Approach a visible fence in the center to follow the pickups, or enter its outer lane after the leading post to reproduce the late-entry hit.

## Raised boardwalk

The route alternates fences and boardwalks at section insertion points. Each boardwalk uses one 1.92 m outer lane with an open ground bypass through either other lane. Its shared profile rises from 0 to 1.9 m over the first 6 m, stays level for 12 m and returns to ground over the last 6 m. The whole structure spans 24 m, with at least 28 m from its exit to the next row center. The simulation requires lateral position within 0.96 m of the lane center to stand on the structure.

The four deck pickups are 5 m and 2 m before the row center and 1 m and 4 m after it. Enter in the marked lane before the leading strip to ride the full profile. Steer to the center on the deck to reproduce a fall to ground, or stay in the marked lane and jump to land on the deck again. Approach through the center, then enter the deck lane alongside the high section to check that the runner stays underneath and earns no deck pickups. Flight and Anya reservations apply to the entire section footprint.

To reproduce the first boardwalk in isolation, continue the seed 21 `Trail` generation described above to the second `row.section`. Restarting a run clears the surface and pickup state.
