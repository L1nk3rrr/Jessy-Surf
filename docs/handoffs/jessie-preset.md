# Jessie character handoff

[Player preset](../../design/characters/jessie.json) · Design references are ready. The model, rig and gameplay clips are pending.

## Local references

Keep references/jessie/ out of Git and production builds. Use 01.png for the head tilt, ear angles and white chest. Use 02.jpg for the black saddle, tan hindquarters and paw markings. Colours in the preset are approximate.

| beach.mp4 | Motion reference |
| --- | --- |
| 00:08–00:12 | Jessie leans onto one shoulder, rolls belly up and wriggles with paws raised. Compress this into a single readable roll for the mud mechanic. |
| 00:16–00:18 | Side profile shows the low body, short legs and full raised tail. |
| 00:18–00:20 | Turn and rear-view acceleration. Check how the ears, light hindquarters and curved tail separate from the dark back. |
| 00:32–00:33 | Rear three-quarter view of the tail curling over the saddle. |

## Integration checks

Keep the orange placeholder until a model is available. Match the rig to a fixed gameplay root. Rolling must not shift Jessie into a neighbouring lane. Drive stride playback from travel speed and keep paws planted through contact. The short beach run is a visual guide, not a measured continuous gait cycle.

Jump, stumble and carried poses are proposed. During Anya's sprint, attach the carried pose to her arms and stop the running loop. On release restore the ground pose before accepting input. Test that the tail and ears remain legible on a phone.
