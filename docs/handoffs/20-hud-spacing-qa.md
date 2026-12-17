# HUD spacing QA

The previous production build placed 5 px of the salo counter under the pause button and 3 px under the sound-effects button. The regression reproduced both overlaps across phone, landscape and desktop viewports.

The fix positions the salo counter below the running controls and keeps the warning and action clear of each other in short landscape. The production build and all 52 Node tests passed. Chrome checked the running HUD and pause/resume at nine viewport sizes from 320 × 568 to 1440 × 900, including four landscape touch sizes. The geometry checks also passed with a five-digit distance, a chase warning and an active chase button.

Run `npm test` and `npm run build`. Serve the production build with `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, then run `node tests/hud-browser.mjs`. Set `GAME_URL` to test a different deployment or `HUD_QA_DIR` to change the screenshot directory from `/tmp/jessy-hud-qa`.
