# Jessie Surf

Jessie Surf is a browser-based 3D endless runner. Help Jessie dodge bushes, jump over logs and roll in cow pats as Slavik chases her down a park trail with a towel.

The project is in planning. The first playable build will use simple shapes, keyboard controls and touch gestures. The target platform is GitHub Pages.

## Contributing

- Start each feature from the latest main branch in its own `feat/<short-name>` branch. Use `docs/` for documentation and `fix/` for bug fixes.
- Write documentation, commit messages and milestone handoffs in English.
- At each milestone, record completed work, verification, pending decisions and the next task in `docs/handoffs/`.
- Keep personal reference photos, videos and credentials out of version control.

## Project documents

- [Roadmap and acceptance criteria](ROADMAP.md)
- [Planning handoff](docs/handoffs/00-planning.md)

## Local development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Open the printed URL at /Jessy-Surf/. Run `npm test` for logic tests and `npm run build` for type checking and production output. Serve dist with `npm run preview`.
