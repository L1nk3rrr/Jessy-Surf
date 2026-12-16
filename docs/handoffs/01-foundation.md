# Stage 0 — Browser foundation

Vite serves the project under /Jessy-Surf/. The Three.js scene renders a three-lane course, reusable scenery and capsule markers. The development overlay reports mean frame time over 30 frames.

The base path test and production build passed. The Three.js bundle exceeds Vite's 500 kB raw chunk warning threshold. Check actual transfer and performance on devices before adding models.

The manual Pages workflow publishes only dist. After integration into the default branch and selection of GitHub Actions as the Pages source, dispatch Pages for a hosted smoke test. Deployment and real phone validation are pending.
