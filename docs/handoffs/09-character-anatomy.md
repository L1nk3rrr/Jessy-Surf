# Character anatomy and motion

The new Jessie rig uses a continuous head and tapered muzzle, a white ruff, dark saddle, curled tail and articulated lower legs. Guard hairs are baked into the joint meshes. The human rigs use shaped facial surfaces, slimmer adult proportions, articulated elbows and shoes, plus a separate swinging towel. Keep the rig query version in src/actors.ts aligned with changes to joint names.

Run npm run models to rebuild the three GLBs. No reference photos or video are shipped. These are artistic approximations from the supplied views, with procedural poses rather than motion capture. Collision bounds and run timing are unchanged.

The 2.7 MB production directory includes all three models. All 17 tests passed. Chrome checked the desktop and phone layouts, carry, shield, chase, clean run and 20 restarts. GPU performance on physical phones remains unmeasured.
