# Route sequences and rainbow feedback

The seven-band arch uses a single reusable transparent sprite beside Jessie. Check the ear clearance during flight and the countdown when landing.

The introductory route stays fixed. After it, Trail selects from 48 sequences across six tiers. New sequences increase from two to seven gates at 600, 1300, 2600, 5000 and 8500 metres. Each tier has eight alternatives. The last three sequences are excluded. Each sequence ends with a more widely spaced recovery row. Blue chevrons require a slide. A fork can offer a log and a rewarded slide lane.

For each incoming lane, allow reaction time, steering and vertical movement at 20 m/s. Extend short gaps until each lane has an exit. Bone gates and landings have 43 m of clearance between obstacle rows. Keep the existing Anya reservation and reuse the row pool.

[Chromium's history filter](https://github.com/chromium/chromium/blob/main/components/neterror/resources/dino_game/horizon.ts#L250-L281) and [speed-dependent spacing](https://github.com/chromium/chromium/blob/main/components/neterror/resources/dino_game/obstacle.ts#L187-L194) informed the repeat and gap rules. [Unity's segment generator](https://github.com/Unity-Technologies/EndlessRunnerSampleGame/blob/master/Assets/Scripts/Tracks/TrackManager.cs#L461-L510) informed the use of reusable sections.

## Regression loop

1. Run `npm test`. Check 1,000 routes to 10 km and 32 seeds under two speed profiles to 10.5 km. The input simulation waits 300 ms before reacting. Check for pursuit and late mud opportunities.
2. Run `npm run build`, start the preview and run `npm run test:browser`. Inspect the rainbow and late screenshots for both viewport sizes. Practice seed 66 starts with the left lane, centre slide and right lane.
3. Replay any failing seed, adjust the sequence or clearance and repeat both checks. Simulations measure feasibility. Human difficulty and device frame rates need playtesting.
