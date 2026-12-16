# Movement prototype

The integration branch includes the foundation and three character briefs. Only primitive markers are rendered. The interface is Ukrainian.

Run.tick advances the simulation at 120 Hz without Three.js. Jessie can change lanes in midair, jump, fast-land and roll. A single repeated hurdle tests the five-second pursuit window. Two hits in that window end the run. Restart creates a new run.

Anya appears in a random lane with three seconds of notice before contact. Match her lane after 35–65 seconds of running for a four-second carry at 1.5x speed. She clears pursuit and leaves three seconds of clear trail. The stacked markers represent the carry.

Six Node tests and a production build passed. The Chrome smoke test checked launch, input events, viewport resizing and pause at the repository subpath. The camera was adjusted after inspecting the 390 x 844 view. No physical phone benchmark or live Pages deployment yet.

Next implement the Stage 1 course and collision volumes. The current hurdle checks a single crossing, rolling does not grant protection and no mud pickups exist yet.
