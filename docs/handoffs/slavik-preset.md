# Slavik character handoff

[Slavik's design preset](../../design/characters/slavik.json) defines the pursuer for the first park scene. He wants to give Jessie a bath. Keep the chase playful and his expression determined.

## Local reference index

The two original screenshots live only in the ignored references/slavik/ directory. Keep them out of public assets, build output and commits. The game must work without them.

| File | Use |
| --- | --- |
| 01.png | Primary look. Use the three-quarter face, swept hair, black frames, jaw stubble, grey hoodie, blue shirt and left wristwatch. |
| 02.png | Check the glasses from a second angle and the smile for the catch. Use the draped white cloth for towel folds. Omit the bottle, background and screenshot controls. |

The hoodie is the default outfit. The dark sweatshirt in the second image is an alternate reference. The shoes, precise colours, back view and right-hand towel grip are proposed design choices.

## Integration

Use the blue capsule while the model field is null. The preset is design data only. No renderer or animation clips exist yet. Keep pursuit timing and collisions independent of the model.

For the first camera test, view Slavik from behind at his closest approach. Check that the hair silhouette, lowered hood and swinging towel read clearly without covering Jessie or her next obstacle. Reserve the smile and glasses close-up for the catch.
