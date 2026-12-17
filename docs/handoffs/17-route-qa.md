# Route expansion QA

Use Node 24, installed dependencies and Google Chrome. Build with `npm run build`, then serve `dist` with `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Run `npm test`, `npm run test:browser`, `node tests/shop.mjs` and `node tests/route-browser.mjs`. For the route replay, set `ROUTE_QA_DIR` to change the screenshot directory from `/tmp/jessy-route-qa`. Use `--fence-only` when testing the A branch.

The full route starts with seed 21 at 0 m. The replay uses the production page with keyboard at 960 × 600 and emulated touch swipes at 390 × 844. It controls frame delivery for a reproducible input recording. It checks the rendered HUD's distance and pickup totals against the recording and captures approach, inside and exit for each encounter. The desktop and touch browser checks use the same local Chrome installation.

The 10.5 km regression uses 32 seeds under normal speed and continuous rainbow speed, with real simulation actions and zero allowed hits. It takes the ground bypass when approaching a boardwalk. The focused boardwalk checks traverse both ramps, exercise deck jumps and lateral exit and verify that the high deck neither lifts nor rewards a player arriving underneath. The route generator test checks transitions for 1,000 seeds at 20 m/s using each interval's entrance and tail.

## Results

A source `bd0af46` passed the production build and 45 Node tests. The standalone fence replay passed on desktop and touch through 963 m. Seed 21 encountered the right-side fence at 909–933 m with a visible center-lane reward line and a clear post-tail transition.

B source `dd70de1` passed the production build and 49 Node tests. Seed 21 encountered the left-side boardwalk at 1627–1651 m. Desktop and touch both collected all four deck rewards and cleared the next gate. The additional `--boardwalk-bypass` and `--boardwalk-under` replays check ground paths in both viewports. The latter enters the lane late underneath the deck and keeps Jessie visible through the translucent surface. The narrow viewport captures show a readable uphill ramp, unobscured lane boundaries and the next obstacle from the downhill return. These checks cover emulated touch and a local preview.
