# Stage 5 — Character release

The three GLBs use rigid articulated groups with vertex colours. Procedural motion lives in src/actors.ts. Jessie tilts her head, runs, jumps, lands, rolls, stumbles and rides in Anya's arms. Slavik carries the striped towel and reaches for Jessie at capture. Anya waves before pickup. These stylized designs use the supplied references. No personal media is served.

Use npm run models after changing scripts/models.mjs. Keep the node names stable. On asset failure the actor retains a capsule. The game loop has no dependency on mesh availability.

Chrome checks cover model loading, clean and protected runs, 20 restarts, saved score, loss, capture, Anya pickup and release. The same seed drives keyboard and touch paths. Screenshots prompted camera adjustments for the front paws and the pursuit. The build remains below the 3 MB transfer budget even before compression. The combined Three.js and GLTF loader chunk exceeds the Vite warning threshold.

Physical iOS and Android frame timings remain unverified. JS-15 stays open for on-device performance measurements. The character motion is hand-authored and approximate.
