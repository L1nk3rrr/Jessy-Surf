# Park traffic, slalom and audio handoff

## Obstacle gap analysis

This comparison uses public independent runner implementations. It makes no claim about the proprietary generator, probabilities or timing in Subway Surfers.

| Mechanic and reference | Jessie Surf at 0874dfb | Current decision |
| --- | --- | --- |
| [Mixed rows and paired barriers](https://github.com/bastani-inc/subway-surfers/blob/main/src/sim/spawner.ts) | The speed ramp ended at 1,080 m. The 2.6–5 km tier used five actions per sequence and wide recovery gaps. | Use seven tiers. Starting at 2.3, 3.6, 5.2 and 7.6 km, use sequences of 6, 8, 9 and 11 rows. Include forced edge crossings and jump or slide exits. |
| [Oncoming obstacles and warnings](https://github.com/AmineDehane/subway-surfers) | All obstacles closed at ground speed. | Orange maintenance carts close faster near Jessie, stay in one lane and require a dodge. The bounded offset keeps them behind the preceding gate. Visual position and collision share one calculation. |
| [Reachable paths and train groups](https://github.com/bastani-inc/subway-surfers/blob/main/docs/build-log.md) | Automatic flight and Anya removed upcoming gates. A skipped gate could invalidate the timing assumption for the next pair. | Keep the aerial pickup path. During a carry substitute dedicated slalom gates. Compute the next gap from every legal prior exit at up to 20 m/s. Carry gates use time offsets at up to 24 m/s. |
| [Ramps, roofs and coupling gaps](https://github.com/bastani-inc/subway-surfers/blob/main/docs/build-log.md) | Ground or automatic flight only. | Still open. Prototype raised park boardwalks with a ground bypass, then test landing visibility and lateral clearance before introducing gaps. |
| Long lane occupancy and route choice | Compact rows can be solved independently. | Still open. Test a long fenced lane beside a reward path. Validate the entire interval, including exits into the following row. |

## Route density

Each row below averages 100 fresh generator seeds, 0 through 99, over the given kilometre. Measurements precede Anya and flight substitutions. Crossings count adjacent rows with only opposite outer lanes available. Short gaps are at most 18 m. Run `node scripts/course-density.mjs` to repeat. To compare the baseline, export `git show 0874dfb:src/course.ts` to a temporary .ts file and pass its absolute path as the first argument.

| Interval | Rows before → now | Forced crossings before → now | Rows containing carts | Short gaps before → now |
| --- | --- | --- | --- | --- |
| 3–4 km | 37.0 → 44.6 | 0 → 3.4 | 11.3 | 0 → 11.6 |
| 4–5 km | 37.0 → 50.5 | 0 → 3.8 | 16.3 | 0 → 34.0 |
| 6–7 km | 41.3 → 51.5 | 1.2 → 7.3 | 17.9 | 0 → 36.1 |
| 9–10 km | 44.8 → 51.3 | 1.2 → 13.3 | 24.6 | 12.2 → 34.1 |

## Mix

[Source samples](../../design/foley/README.md) replace synthesized footsteps, physical contacts, splashes and pickups. Rebuild with `node scripts/audio.mjs`. Music uses a sparser arrangement and a gain of 0.195, down from 0.31. Important events briefly duck it to 0.108. Motion and foreground events each have one voice. Fast pickup sounds have a 175 ms minimum interval. Every pickup still scores. Device loudness and perceived difficulty need human playtesting.

## Checks

Run `npm test`, `npm run build` and `npm run test:browser` against preview and Pages. The 1,000-seed transition check includes skips. A separate extended run raised the replay seed count from 32 to 256 for each speed profile. Seed 21 with continuous boost previously failed at 9,052 m. Keep that seed covered. Practice shortcuts and control instructions are in the README.
