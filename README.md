# Ezlock the Everweaver’s Character Sheet

A browser-based D&D character sheet with character creation, spellcasting, dice, and a rules reference.

## Run locally

Requires Node.js 20 or newer and Python 3. From this directory:

```sh
npm run build:static
python3 -m http.server 8000 --directory dist/static
```

Open [the spellbook cover](http://localhost:8000/home.html) or [the character sheet](http://localhost:8000/index.html). Use the build output when serving the site because the build embeds rules references in the character sheet.

Saved characters live in browser storage on the current site origin. To move a character to another origin or browser, use Character Transfer on the New/Saved Characters page. The static build does not connect to historical ChatGPT account saves.

## Push to GitHub

Create an empty GitHub repository. From the extracted directory, run these commands with your own repository URL:

```sh
git init -b main
git add .
git commit -m "Initial import of Ezlock character sheet"
git remote add origin https://github.com/YOUR-ACCOUNT/ezlock-character-sheet.git
git push -u origin main
```

The repository contains the source. For static hosting, deploy the contents of `dist/static` after running `npm run build:static`. The root opens the character sheet and `home.html` opens the cover.

## Source layout

- `public/` contains the pages, styles, scripts, and artwork.
- `scripts/build.mjs` builds the static site or, with `npm run build`, the original Worker bundle.
- `worker/` and `drizzle/` retain the original Worker and database schema for historical account saves. That backend requires compatible authentication and a D1 database binding named `DB`.
