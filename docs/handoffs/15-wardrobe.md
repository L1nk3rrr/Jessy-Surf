# Wardrobe and fitting room

| Key | Cosmetic | Slot | Points |
| --- | --- | --- | ---: |
| visor | Yellow visor with pink appliqué | Head | 250 |
| shades | Round amber glasses | Eyes | 500 |
| swirl | Smiling swirl hat | Head | 888 |
| slasher | Striped shirt, denim overalls and stuffed arms with a toy blade | Body | 1,500 |

## Design

The outfits use joint-local geometry inspired by the supplied photos. No source photos ship with the game. The fitting room clones the rig, shares meshes and materials with the running dog, and borrows the same WebGL canvas. Preview selection stays separate from the equipped outfit. Closing the dialog returns to the previous phase. Use the shop query parameter with any catalog key to open that preview.

The wallet starts at zero. Each transition to caught in a regular run credits the integer score once. Both practice modes are excluded. Gear never affects collisions, scores or speed. The browser stores the balance, owned item IDs and active slots together under `jessie.wardrobe.v1`. Disabled storage limits changes to the current session. Clearing site data removes purchases. There is no account sync or server-side validation.

## Checks

Run `npm test`, `npm run build` and start the preview on port 4173. Run `node tests/shop.mjs` and `npm run test:browser` locally and with GAME_URL set to the deployed site. The shop test uses an isolated browser profile with a seeded balance, checks insufficient funds, all four purchases, hat swaps, reload, run payout, rotation and a paused outfit change. The gameplay suite checks a dressed run including sliding and flying. Review comfort and prices on a physical phone after release.
