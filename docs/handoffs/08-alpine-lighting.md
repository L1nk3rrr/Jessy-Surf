# Alpine lighting and character surfaces

The trail uses a seeded, tiled soil texture with worn tracks, instanced firs, grass, rocks and meadow flowers. All scenery advances with simulated distance. Sun shadows are disabled before further resolution reductions on slow frames. Character contact shadows remain active.

Run npm run models to reproduce the indexed GLBs. The generator updates proportions, hair, muzzle, ears and vertex shading. Runtime textures supply fabric and fur grain. No reference images are included in the release.

Verified the 2.1 MB build in Chrome at 1152 × 720 and 390 × 844. All 17 tests and desktop and emulated touch scenarios passed, including repeated restarts. On-device GPU timing remains unverified. Game rules and collision volumes are unchanged.
