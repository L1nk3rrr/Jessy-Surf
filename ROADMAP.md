# Jessie Surf roadmap

Jessie spots Slavik with a towel and bolts down a park trail. The longer she stays ahead, the more chances she gets to roll in cow pats. When Slavik catches her, soap bubbles fill the screen. “Bath time!” One tap starts another run.

The goal is to beat the local distance record. Ship a playable prototype with simple shapes before integrating character art.

## Research and design choices

- [Poki's web game guide](https://poki.com/en/g/subway-surfers) describes automatic running, lane changes, jumps, rolls and increasing speed. Introduce these moves one at a time on three lanes with a chase camera.
- [This gameplay guide](https://www.yudum.net/en/game/subway-surfers/guide) distinguishes stumbles from direct crashes. Jessie gets the same recovery window for every obstacle type.
- Coins encourage risky lane changes. [SYBO's hoverboard guide](https://sybo.helpshift.com/hc/en/5-subway-surfers/faq/208-hoverboards-their-powers/) describes temporary protection. Combine these incentives by rewarding optional rolls in cow pats with a shield. Leave coins and a shop out of the first release.

## Prototype rules

Keep tuning values together in configuration. Playtest the following starting values.

| Action | Keyboard | Touch | Effect |
| --- | --- | --- | --- |
| Change lanes | Left or right | Swipe sideways | Move one lane, including in midair |
| Jump | Up or Space | Swipe up | Clear a log or low bush |
| Roll | Down | Swipe down | Roll on the ground or descend faster in midair |
| Pause | Escape | Pause button | Freeze gameplay and timers |

- Tall bushes require a lane change. Make their silhouettes distinct at a distance.
- Rolling over a cow pat grants one charge per patch. Running past it is safe. Three charges grant a shield for one collision. Stop collecting charges while shielded.
- Resolve protection first. A shield absorbs the hit and resets the charge meter. Otherwise the first hit brings Slavik close for five seconds. Another hit during that window ends the run. After five seconds he falls back. Count each obstacle once.
- Show whole metres, the local best and a separate count of successful rolls in cow pats. Fall back to an in-memory best for the tab if storage fails.

## Stage 0 — Browser foundation

- [x] JS-01. Add Vite, TypeScript, Three.js and scripts for development, tests, production builds and preview. Git setup is complete.
- [x] JS-02. Build a three-lane trail, chase camera, contrasting character placeholders and a development frame-time overlay.
- [x] JS-03. Preview the production build under a subpath. Configure GitHub Actions for a Pages smoke test.

**Acceptance** — Open the scene on desktop and mobile, rotate the phone and verify the camera aspect ratio and asset paths.

## Stage 1 — First playable run

- [x] JS-04. Implement fixed-step movement, automatic running, lane changes, jumping and rolling. Map keys and swipes to shared actions. Prevent page scrolling during play.
- [x] JS-05. Handcraft a repeatable 30-second stretch introducing a log, low bush, tall bush and route choice.
- [x] JS-06. Separate collision volumes from meshes. Test jump edges, midair lane changes and prolonged contact.
- [x] JS-07. Implement pursuit, escape, capture, distance and restart without reloading.

**Acceptance** — On both input types, complete a clean stretch, recover from one hit, lose after two quick hits and restart at zero.

## Stage 2 — Mud and protection

- [x] JS-08. Add cow pats, splash feedback, three paw indicators and a visible shield.
- [x] JS-09. Offer a safe lane and a rewarding detour with time to finish rolling before jumping.
- [x] JS-10. Test skipped patches, duplicate charges, shield use during pursuit and restart resets.

**Acceptance** — A new player can explain how to charge the shield and tell when it breaks. Check visibility and frequency if players ignore the detour.

## Stage 3 — Endless trail

- [x] JS-11. Create 8–12 reusable sections with valid entry and exit states. Recycle sections behind the camera.
- [x] JS-12. Cap speed and check reachability across section boundaries using reaction, lane change, jump and landing times. Insert a clear stretch if no section fits.
- [x] JS-13. Test 1,000 seeded sequences across speeds and record failing seeds for replay.

**Acceptance** — Every tested sequence has a reachable route. Active section counts stay bounded during a ten-minute run.

## Stage 4 — Shareable web build

- [x] JS-14. Add onboarding, automatic pause on tab changes, explicit resume, local records, bubble ending and replay.
- [ ] JS-15. Check mobile Safari and Chrome, desktop, slow loading and 20 restarts. Record devices, browsers, frame times and transfer sizes.
- [ ] JS-16. Verify tests, build and Pages deployment. Open the link in a private window, play, reload and verify the saved record within that session.

**Acceptance** — Players can open the link and play without installation or sign-in. Measure the budgets below with placeholder art.

## Stage 5 — Character integration

- [ ] JS-17. Use supplied references for Jessie's proportions, coat, ears, tail and gait and Slavik's silhouette. Check the chase camera view first. Side and rear running footage will help.
- [ ] JS-18. Prepare lightweight stylized GLB assets. Animate running, jumping, landing, rolling and stumbling for Jessie, plus running with a towel and catching Jessie for Slavik.
- [ ] JS-19. Configure scale, offsets and clips independently of gameplay. Keep fallback shapes on load failure. Repeat Stage 4 measurements.

**Acceptance** — Replaying identical inputs on the same course produces identical results with both sets of visuals. Check paw placement and obstacle visibility during pursuit.

## Engineering targets

- Keep movement, pursuit and generation testable without rendering. Use Three.js for the scene and HTML for menus. Start with one location, local scores and no backend.
- Aim for 60 FPS on primary devices and 30 FPS on slower phones with reduced resolution and effects. Measure 95th-percentile frame times over five minutes against 16.7 ms and 33.3 ms respectively. Verify identical run speed.
- Target at most 3 MB transferred before first control. Cap pixel density, reuse geometry and materials, start with simple shadows and inspect memory after repeated restarts.
- Publish the static dist directory via [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). Set [Vite base](https://vite.dev/guide/static-deploy.html#github-pages) to `/Jessy-Surf/` for the project URL or `/` for a dedicated root domain.
