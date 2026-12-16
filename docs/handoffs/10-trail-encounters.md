# Trail encounters

The five feature branches build on each other in this order.

1. **feat/mud-slide** lowers the body, stretches the legs and keeps the spine upright. Down in midair still fast-lands. Each mud slide charges one paw.
2. **feat/bone-flight** adds a gate across all lanes at 155 m. The 2.65 m log pile at 171 m exceeds the normal jump. The bone carries Jessie to 3.45 m and returns control of jumping at 189 m. Steering stays available throughout. The generator skips the entire sequence near Anya.
3. **feat/rainbow-pickups** awards a four-second boost and up to ×5 points per metre. Speed stays at 125% with repeated pickups. The timer refreshes. The airborne route is left, centre, left at 163, 171 and 179 m. Ground pickups use the same rules. The record remains in metres.
4. **feat/ponds** puts the first pond in the right lane at 25 m. A grounded touch slows Jessie to 60% for 1.6 seconds without spending the shield. The slowdown multiplies rainbow speed.
5. **feat/fig-monster** adds a troll with the thumb between the index and middle fingers. It forces a dodge even with a shield and triggers the regular hit rule. The first encounter is in the middle at 88 m.

## Verification loop

Run npm test and npm run build. Start npm run preview on port 4173 and run npm run test:browser. Repeat after any failed check or visual correction. Set GAME_URL to repeat against Pages. The deterministic browser scenario covers both input types, loss and replay, the three airborne pickups, pond slowdown and landing. Physical phone performance still needs measurement.
