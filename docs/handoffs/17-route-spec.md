# Route expansion • SOL delivery specification

Source: [open items in the obstacle analysis](14-park-traffic.md). Preserve the current tutorial, seven tiers, carts, Anya slalom, aerial rewards, saves, shop and audio. No new currency or character assets. Use original park scenery. Keep per-frame work bounded.

## A • Long fence and reward path

1. Define a finite interval in one outer lane. Share the start, end and footprint between simulation and rendering.
2. Place it in seeded recurring segments after the tutorial. Leave a reachable entrance and enough time after the tail to reach the next mandatory lane at maximum speed. Keep other lanes continuous.
3. Block jumping or sliding through the fence. Check late side entry and both ends. Charge at most one hit per fence. Respect shields and flight.
4. Put a visible line of existing pickups beside it. Pay each once. Keep the alternative lane safe. Avoid conflicts with timed events.
5. Render a readable park fence with contrasting posts at both ends. Reuse resources. Retire it cleanly on recycle and restart.

## B • Raised boardwalk

1. Add a separate, recurring optional lane with an uphill ramp, raised deck and downhill return. Keep a safe ground bypass. No gaps in this release.
2. Derive visual geometry and player height from one profile. Enter from the ramp, prevent side teleportation onto a high deck, handle lateral departure, jumps and return to level ground.
3. Place reachable rewards on the deck. Verify that a player below cannot collect raised pickups. Preserve flight and carry precedence.
4. Make ramp direction, exit and lane boundaries readable on narrow screens. Keep the next obstacle visible and reachable from both exits.
5. Verify deterministic placement, no overlap with A, bounded lifetime and clean reset. Document activation distances and reproduction steps in an English handoff.

## Delivery loop

- Developer SOL owns src and implementation notes. Commit A then B on separate stacked codex/ branches. Tester SOL owns tests and QA evidence. Reviewer SOL independently checks diffs and owns release. Use the existing personal Git identity only.
- Review each feature for edge collisions, timing from all legal exits, visual alignment, resource lifetime and existing mechanics. Report defects with locations, reproduction and expected behavior. Developer fixes and returns to review. Resolve findings before acceptance.
- Tester runs independent boundary and regression tests including seed 21, long boosted routes and normal play, production build, desktop and touch browser checks. Inspect both new encounters in a running browser. Return any failure to development then repeat review and affected checks. Record actual results and limitations.
- Release only the reviewed and tested revision with both approvals. Push feature branches and fast-forward main only if safe. Dispatch Pages, verify live build and smoke test. Never force push or use work credentials. Stop for unresolved external blockers. Future deck gaps require separate clearance evidence.
