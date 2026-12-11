# Codenames

A board for playing [Codenames](https://czechgames.com/en/codenames/) on one shared screen,
served at [jeremyy.dev/codenames](https://jeremyy.dev/codenames/).
Built with React, TypeScript and Vite, and deployed to GitHub Pages.

## How to play

You still need people to give the clues; this replaces the cards and the key card.

1. Open the board on a screen everyone can see. Split into two teams and choose a spymaster for each.
2. Spymasters scan the QR code (or open `jeremyy.dev/codenames/spymaster` and enter the map code)
   to see the key card on their phones. The lights around the edge show which team starts.
3. Play by the usual rules. When an operative picks a word, click its card to reveal who it is.
4. **Show all** reveals every card at the end. **New game** deals a new board and map.

## Run locally

Needs Node 20 or newer.

```bash
npm install
npm run dev       # dev server at http://localhost:5173/codenames/
npm test          # map-code tests
npm run build     # production build in dist/
npm run preview   # serve the production build
```

## How it works

- `index.html` is the board and `spymaster.html` is the spymasters' map; Vite builds both.
- `src/game.ts` deals the words and the map, and packs the map into a 9-character code.
  The code format is unchanged since 2016, so old codes and QR links still work, and
  `src/game.test.ts` checks it against the original functions. Don't change `CODE_CHARS`
  or the bit layout without breaking every existing code.
- `src/words.ts` holds the 400 words a board is drawn from.

## Deploy

Every push to `master` runs `.github/workflows/deploy.yml`, which tests, builds the site and
publishes `dist/` to GitHub Pages. In the repo's **Settings → Pages**, **Source** must be set
to **GitHub Actions**. `vite.config.ts` uses `base: "/codenames/"` because this is a project
site under the `jeremyy.dev` user site.
