# Stage 3 — Endless trail

The 300 m tutorial leads into ten reusable patterns. New sections are 36–42 m apart. The generator tracks reachable lanes with reaction, landing, jump and switching allowances at 16 m/s. Clear sections cover Anya's route. Speed ramps from 10 to 16 m/s over the second minute of active running.

17 tests passed, including 100,000 generated transitions across 1,000 seeds and ten simulated minutes with fixed row and pickup pools. Chrome keyboard and touch regression scenarios passed. Reproduce generator failures with seeded(seed) in tests/trail.test.ts. Next add records and verify the release flow.
