# Jessie Surf

Jessie Surf is a browser-based 3D endless runner. Help Jessie dodge bushes, jump over logs and slide through mud as Slavik chases her down a park trail with a towel.

[Play Jessie Surf](https://l1nk3rrr.github.io/Jessy-Surf/) with keyboard controls or touch gestures.

## Contributing

- Start each feature from the latest main branch in its own `feat/<short-name>` branch. Use `docs/` for documentation and `fix/` for bug fixes.
- Write documentation, commit messages and milestone handoffs in English.
- At each milestone, record completed work, verification, pending decisions and the next task in `docs/handoffs/`.
- Keep personal reference photos, videos and credentials out of version control.

## Project documents

- [Roadmap and acceptance criteria](ROADMAP.md)
- [Planning handoff](docs/handoffs/00-planning.md)

## Local development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Open the printed URL at /Jessy-Surf/. Run `npm test` for logic tests and `npm run build` for type checking and production output. Serve dist with `npm run preview`.

## First playable run

Press Enter to start, use Left and Right to switch lanes, Up or Space to jump, Down to slide or descend and Escape to pause. On touchscreens swipe in those directions. Jump over logs and low bushes. Move around tall bushes. Meet Anya in her lane for a short speed boost. You can steer, jump, and slide while she carries Jessie.

With Chrome installed and the production preview running on port 4173, run `npm run test:browser` in another terminal. See [the Stage 1 handoff](docs/handoffs/03-stage-one.md).

## Mud shield

Press Down or swipe down as Jessie reaches a brown patch with a gold arrow. Three successful slides fill the paw meter. Orbiting flies and stink wisps show that the mud armor can absorb one obstacle hit. Passing a patch without sliding is safe.

For a quick test, slide in the middle at 12 m and 42 m, jump over the log and low bush between pickups, then slide on the right at 73 m. See the [Stage 2 handoff](docs/handoffs/04-mud-shield.md).

## Release checks

The first 300 m teach the controls. The course then varies and accelerates up to 16 m/s. Append `?seed=1975` to reproduce the browser scenario or `?seed=1975&markers` to replay it with primitive markers. The best distance stays in this browser.

Run `npm run models` to regenerate the GLB files from the local geometry definitions. The original photos and video are not required. Run `npm run test:browser` against a running preview, or set GAME_URL to the deployed site. See [the character handoff](docs/handoffs/07-characters.md).

## Flight and trail encounters

Run through a floating bone in its lane to take off. Steer sideways in flight to collect 💩, then pick a clear lane as Jessie descends. Regular obstacles, paths, and pickups stay in place through flight and Anya’s carry. Each 💩 pickup adds one score multiplier tier up to ×5 and refreshes a four-second 25% speed boost. The best distance tracks actual metres. Blue ponds slow Jessie briefly. Jump or change lanes to avoid them. The purple monster blocks even a jumping Jessie. Move away from its raised fist.

See [the gameplay handoff](docs/handoffs/10-trail-encounters.md) for the first route and regression checks.

## Advanced routes

Slide under blue panels with Down or a downward swipe. Watch for forks where you can jump on one side or slide toward a pickup on the other. The small rainbow beside Jessie shows that her speed boost is active.

[Practice at 5 km](https://l1nk3rrr.github.io/Jessy-Surf/?practice=5000&seed=66) without changing your best distance. Start left, return to the middle to slide, then move right. Remove the seed for a fresh route. See the [route generation handoff](docs/handoffs/11-trap-sequences.md).

## Pickups and daily word

Follow ground pickups from 13 m or steer toward the aerial pickups after collecting a bone. The red cross in front of a fist marks a blocked lane. One arrow suggests one switch and two arrows suggest crossing both lanes. Jumping cannot clear the fist.

Collect turquoise letters in order for 1,000 extra points. Each run uses the UTC daily word and starts with empty tiles. A missed letter returns. See the [effects and rewards handoff](docs/handoffs/12-effects-and-rewards.md).

## Sound

Start a run to hear [Park Dash](public/audio/park-dash.mp3), an original 128 BPM loop. Use the note and speaker buttons to toggle music and effects independently. The browser remembers both settings. See [the audio handoff](docs/handoffs/13-sound.md) for asset generation and verification.

## Chase encounters and weather

A scooter warning marks the courier’s lane and steers Jessie toward it once. Switch lanes to dodge. Collect salo between the trucks. When Slavik gets close and you have five pieces, tap the 💩 button or press P to leave a pile for him to clean up.

Collect a tennis ball and tap its button or press B within three seconds to launch it. Jessie gains protection and a speed boost for seven seconds. When you collect a dried fish, Slavik stops to eat and falls behind before rejoining the chase. When he catches Jessie, he leads her into the lake to wash before the retry screen opens.

Weather and lighting cycle through sunrise, rain, dusk, and night at 10,000-point intervals. See the [encounter handoff](docs/handoffs/18-events.md) and [presentation handoff](docs/handoffs/18-presentation.md).

## Practice routes

[Practice Anya’s carry](https://l1nk3rrr.github.io/Jessy-Surf/?practice=anya). Move into her lane to pick up the boost. During the carry, steer, jump, and slide to get past the regular trail obstacles. An unprotected collision brings Slavik closer. A second hit during pursuit ends the run.

[Try oncoming carts at 5 km](https://l1nk3rrr.github.io/Jessy-Surf/?practice=5000&seed=73). Neither practice mode updates your distance record.

See the [obstacle analysis and handoff](docs/handoffs/14-park-traffic.md) and [audio sample credits](design/foley/README.md).

## Jessie's wardrobe

[Open the fitting room](https://l1nk3rrr.github.io/Jessy-Surf/?shop=visor) before playing, during a pause or after a run. Tap an item to preview it. Drag Jessie or use the turn buttons. Buying an item equips it. Switch or remove owned items for free.

Each completed regular run credits its whole score to the wallet. Practice earns no points. Purchases leave the distance record unchanged. The wallet and outfit are saved in this browser on this device. See the [wardrobe handoff](docs/handoffs/15-wardrobe.md).

Current prices are 5,000 points for the visor, 12,500 for the glasses, 25,000 for the swirl hat and 50,000 for the costume. Existing purchases stay unlocked. [Preview the moving costume](https://l1nk3rrr.github.io/Jessy-Surf/?shop=slasher) or see the [animation and pricing handoff](docs/handoffs/16-sleeves-and-prices.md).
