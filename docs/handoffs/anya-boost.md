# Anya and the carry sprint

[Design preset](../../design/characters/anya.json) · Proposed tuning for the prototype. Runtime work is pending.

## Reference notes

Use the full-body silhouette, black and white outfit and trainers from local references/anya/01.png. Use 02.png for facial proportions and hair colour in warmer light. Keep the hair behind the shoulders so Jessie stays visible. Omit the glass and bystanders. Keep both photos outside Git and the site build.

## Encounter contract

1. Draw a seeded interval of 35–65 seconds of active running after start, release or a missed encounter. Defer until a reachable lane offers three seconds of warning and a safe exit. Anya waves. Other lanes remain playable.
2. Enter her lane at contact to trigger pickup once. Missing her carries no penalty. Clear Slavik's close pursuit and preserve all mud charges and shield state.
3. Anya carries Jessie automatically along a clear lane for four seconds at 1.5 times normal speed. Count actual distance. Suspend steering, obstacle hits and pickups. Pause freezes the sprint too.
4. Restore the current normal speed, clear stale input and return control on touchdown. Reserve two seconds of clear trail at normal speed. Restart clears every encounter state.

Check both missed and successful encounters, pickup during pursuit, pause mid-sprint and restart before release. At a constant base speed of 10 m/s the four-second sprint should cover 60 m. Flight is an optional later variation.
