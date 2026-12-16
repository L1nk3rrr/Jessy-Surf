# Stage 2 — Mud and protection

Branch feat/mud-shield builds on feat/stage-one-course. JS-08 through JS-10 add nine reusable patches to the 300 m loop, three paw indicators, splash particles, a shield and a final roll count. Character models remain placeholders.

## Rules and tuning

- Roll on the ground within 1.1 m of the patch centre and 0.42 lane widths laterally. Each patch counts once per lap. A missed patch has no penalty.
- Three rolls activate the shield. Further rolls count towards the run total without banking extra charges. Anya preserves charges and clears her route of pickups.
- A protected collision consumes all three paws before applying pursuit logic. An existing pursuit timer continues normally. Turquoise fragments and a message show the shield breaking.
- At 100 m the right lane is clear. The middle offers a patch and then a log at 115 m. The 1.5 s gap allows a 0.55 s roll and a subsequent jump.

## Verification and follow-up

Node tests cover contact, duplicate prevention, recycling, the detour, pursuit, carry and reset. Chrome scenarios use the production build with keyboard and emulated touch to collect three charges, absorb a hit during pursuit, see the final count and restart. They also replay the Stage 1 route.

A first-time player walkthrough and physical phone measurements remain open. Check whether players notice the arrow and understand the shield break without coaching. Stage 3 should preserve these timings when generating sections and increasing speed.
