# Moving sleeves and wardrobe prices

The plush arms now have shoulder and elbow pivots. Separate damped springs drive each arm. The prop shares the glove mesh and trails the shoulder slightly longer. Turns, slide depth, airborne state and landing affect the pose. The fitting room uses an independent spring state. The animation changes no collision or score logic.

| Item | Old price | Current price |
| --- | ---: | ---: |
| Yellow visor | 250 | 5,000 |
| Amber glasses | 500 | 12,500 |
| Swirl hat | 888 | 25,000 |
| Striped costume | 1,500 | 50,000 |
| Total | 3,138 | 92,500 |

A 4,000 m run at the theoretical maximum multiplier plus one daily word would pay 21,000 points. The collection now takes multiple runs at that distance. Prices alone changed. The wallet key, owned IDs, saved slots and score payouts remain intact.

Run `npm test` for spring behavior, pause, independent preview, frame rates, balances and previous save compatibility. Build and serve the preview, then run `node tests/shop.mjs` and `npm run test:browser`. The latter captures three stride phases, a slide and a flight with the costume equipped. Check actual player earnings before further price changes.
