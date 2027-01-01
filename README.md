# Ezlock the Everweaver’s Character Sheet

A browser-based D&D character sheet with character creation, spellcasting, dice, and a rules reference.

## Run locally

Use Node.js 20 or newer with npm and Python 3. No package installation or credentials are needed. From the repository root run the following commands.

```sh
npm run build:static
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist/static
```

Open [the spellbook cover](http://127.0.0.1:3000/home.html) or [the character sheet](http://127.0.0.1:3000/index.html). Use the build output when serving the site because the build embeds rules references in the character sheet.

Saved characters live in browser storage on the current site origin. To move a character to another origin or browser, use Character Transfer on the New/Saved Characters page. The static build does not connect to historical ChatGPT account saves.

## Verify a change

Rebuild after editing `public/` and refresh the page. Use a fresh browser profile or private window to avoid changing a real character. The project has no automated test script.

1. Open the character sheet, set Strength to 16 and leave the field. Reload and check that it still shows 16.
2. Open **Saved Characters**, select **Save character**, then reload. Check that the character remains in the list.
3. Visit the cover, Spellcasting, Character Profile and Reference. Check the changed screen at desktop and phone widths and try a related feature.

## Working together

Ezlock leads product decisions and tries changes. DJ reviews code, resolves conflicts, merges and handles releases. Check [open PRs](https://github.com/collabris-collective/ezlock-character-sheet/pulls) for overlap before starting. Use a short-lived branch from the latest `main` for each independent task. Keep fixes to an open PR on its branch.

- [Ezlock’s setup and task prompts](docs/Owner-Guide.md) · [Printable guide](docs/Codex-Collaboration-Guide.pdf)
- [Working agreement](docs/Collaboration.md) · [Codex instructions](AGENTS.md)

## Source layout

- `public/` contains the pages, styles, scripts, and artwork.
- `scripts/build.mjs` builds the static site or, with `npm run build`, the original Worker bundle.
- `worker/` and `drizzle/` retain the original Worker and database schema for historical account saves. That backend requires compatible authentication and a D1 database binding named `DB`.

The static site is built in `dist/static/`. The root opens the sheet and `home.html` opens the cover. Keep generated files out of Git.
