# Stage 1 — First playable run

JS-04 through JS-07 are complete on feat/stage-one-course, based on feat/character-movement. Use the README commands to run the build.

## Course and collisions

The 300 m loop takes 30 seconds at 10 m/s. Ten rows introduce logs, low bushes and tall bushes, then combine jumps and lane choices. On the first lap, the three opening obstacles have Ukrainian prompts. The course repeats with the same objects. Anya can interrupt later laps and reserves a safe approach and exit.

The simulation uses a 120 Hz step and tests Jessie's actual lateral position, foot height and longitudinal overlap. A row can cause one hit even when two adjacent obstacles overlap Jessie. A hit brings Slavik close for five seconds. Another hit within that window stops the run. Restart creates a fresh course and resets distance without reloading.

## Verification

- Node tests cover jump timing, midair lane changes, prolonged contact, two clean laps, pursuit, pausing and Anya's sprint across the loop boundary.
- The Chrome test drives the production preview with controlled frame timing. It exercises desktop keyboard input and touch events at a phone viewport. Both paths verify recovery, capture, restart at zero and a clean 300 m.
- This is a functional check. Hardware performance, physical phone testing and Pages deployment remain pending.

## Next

Stage 2 adds optional cow pats, roll detection, three charges and a shield. Keep shield resolution before the pursuit penalty. Placeholder capsules remain until the character art stage.
