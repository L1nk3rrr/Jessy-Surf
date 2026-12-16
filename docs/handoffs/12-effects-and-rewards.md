# Water, slide, pickups and monster feedback

## Playthrough

- Stay in the middle and slide at 10 m. Jessie lowers her chest, extends her paws, turns slightly and keeps her head along the trail. The slide lasts 0.55 s. Mud sprays behind her.
- On a separate run, take the right lane through the pond at 25 m. A shared procedural water shader animates the shore, reflections and impact wave. A single instanced mesh animates 64 drops. Jumping clear leaves the water undisturbed. Contact retains the 40% penalty for 1.6 s.
- Pick up the first daily letter at 36 m in the middle. Teal tiles show progress. The UTC date selects a Ukrainian word independently of the course seed. Progress resets every run. Completing the word awards 1,000 points once, without affecting distance.
- Approach the middle monster at 88 m. A red cross marks the blocked lane. The warning suggests a clear lane and uses two arrows for a two-lane switch. A hit forces a sidestep and costs a shield or triggers pursuit. A second unprotected hit during pursuit ends the run.
- Take the bone at 155 m. The first landing is at 253 m. Follow left, middle, left, middle, right, middle and left for 21 pickups. The wall row retains its pickup bit mask until landing. Keep each trail below 32 entries. Suppress conflicting rows until 24 m past landing. Ground rewards appear singly in the introduction and in pairs on selected later approaches.

## Verification

Run `npm test` and `npm run build`. Serve the preview on port 4173 and run `npm run test:browser` for keyboard and emulated touch. Review the slide, shore, water, monster and rainbow captures. Repeat with GAME_URL pointing to the release. Test a physical phone separately for frame pacing.
