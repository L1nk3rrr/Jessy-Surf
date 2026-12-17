const { seeded, Trail, createCourse, isWall } = await import(
  process.argv[2] ?? "../src/course.ts"
);
console.log("start rows full-width forced-crossings cart-rows short-gaps");
for (const start of [1500, 3000, 4000, 6000, 9000]) {
  let total = 0,
    all = 0,
    double = 0,
    cart = 0,
    short = 0;
  for (let seed = 0; seed < 100; seed++) {
    const r = seeded(seed),
      t = new Trail(),
      row = createCourse()[0];
    t.last = start;
    let prev;
    while (t.last < start + 1000) {
      const d = t.next(row, r);
      if (t.last >= start + 1000) break;
      total++;
      if (row.items.length === 3 && !isWall(row)) all++;
      if (row.items.some((o) => o.kind === "cart")) cart++;
      if (d <= 18) short++;
      const choices = [-1, 0, 1].filter(
        (l) =>
          !row.items.some(
            (o) => o.lane === l && ["tall", "cart", "monster"].includes(o.kind),
          ),
      );
      if (
        prev?.length === 1 &&
        choices.length === 1 &&
        Math.abs(prev[0] - choices[0]) === 2
      )
        double++;
      prev = choices;
    }
  }
  console.log(
    start,
    ...[total, all, double, cart, short].map((x) => (x / 100).toFixed(1)),
  );
}
