# Route expansion implementation

## Long fence

After every five recurring sequences, the trail can insert a fence in a seeded outer lane. If the preceding recovery row is a flight wall, insertion waits for a later sequence boundary. The first possible insertion is after four full recurring sequences and the original tutorial.

The fence spans from 12 m before its row marker to 12 m after it. Collision uses the rendered 1.5 m width and extends 0.32 m around the footprint for Jessie's body. The next row center is at least 40 m from the fence center, leaving 28 m beyond the tail. The center lane carries six pickups and the other outer lane is an open bypass. The row stays in the pool through 8 m beyond the tail.

To reproduce generation without timing or pickup inputs, initialize `Trail` and call `next` with `seeded(21)` until the first `row.section`. This yields a right-side fence at 780 m on the fence branch. In a full run, Anya scheduling and mud placement also use the seeded stream, so use a recorded input replay to reproduce exact placements. Approach a visible fence in the center to follow the pickups, or enter its outer lane after the leading post to reproduce the late-entry hit.
