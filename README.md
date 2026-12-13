# Callsign

A spy word game for two teams, played on one shared screen, served at
[jeremyy.dev/callsign](https://jeremyy.dev/callsign/). Inspired by
[Codenames](https://czechgames.com/en/codenames/) by Vlaada Chvátil; not affiliated with Czech
Games Edition.
Built with React, TypeScript and Vite, and deployed to GitHub Pages.

## How to play

You still need people to give the clues; this replaces the cards and the key card.

1. Open the board on a screen everyone can see. Split into two teams and choose a handler for each.
2. Handlers scan the QR code (or open `jeremyy.dev/callsign/handler` and enter the map code)
   to see the key card on their phones. The lights around the edge show which team starts.
3. Play by the usual rules. When an operative picks a word, click its card to reveal who it is.
4. **Show all** reveals every card at the end. **New game** deals a new board and map.

## Run locally

Needs Node 26, the version in `.node-version`, which nodenv and the deploy workflow read.

```bash
npm install
npm run dev       # dev server at http://localhost:5173/callsign/
npm test          # unit tests: game rules, map codes, board state
npm run test:e2e  # browser tests: plays the app in headless Chromium
npm run build     # production build in dist/
npm run preview   # serve the production build
npm run render-ink  # redraw the revealed cards' ink images in src/assets/
```

The browser tests (`e2e/`, with Playwright) run on your machine only, not in the deploy
workflow, to save GitHub Actions minutes. They start their own dev server on port 5190. Before
the first run, download Playwright's Chromium:

```bash
npx playwright install chromium
```

On Ubuntu, Chromium also needs a system library or two; `sudo npx playwright install-deps chromium`
installs them (here it was only `libasound2`).

## How it works

- `index.html` is the board and `handler.html` is the handlers' map; Vite builds both.
- `src/game.ts` deals the words and the map (the key card), following the rules:
  9 agents for the starting team, 8 for the other, 7 bystanders and 1 assassin.
- `src/mapCode.ts` packs a map into a 10-character code like `7KQ2M-XD94F`. The map's number
  takes 39 bits and the other 11 are a check, so about 1 typo in 2,800 gets through. Codes
  use Crockford's base 32 (no I, L, O or U), and typing ignores case, spaces and dashes.
  Changing the alphabet, the numbering or the scrambling breaks every code already shown.
- `src/words/` holds the word lists a board can be drawn from: `classic.ts`, the original
  game's 400 words, and `duet.ts`, Codenames: Duet's 400, with 28 words changed (copied from
  [sagelga/codenames](https://github.com/sagelga/codenames), which credits a list on
  BoardGameGeek), `singapore.ts`, our own list of words from Singapore and nearby, and
  `technology.ts`, our own words from computers, the internet, AI and tech companies.
  `src/wordLists.ts` names them and saves which ones the players have ticked
  in the ☰ menu; a new board draws 25 words from those, without repeats.
- Players can also add their own words in the ☰ menu (`CustomWordsDialog.tsx`), typed,
  pasted or loaded from a text file: up to 1,000 words of up to 16 letters each. They make
  a fourth list, Custom, saved in this browser only. If the ticked lists have fewer than 25
  words between them, Classic is ticked as well.
- Classic and Duet are base lists; Singapore, Technology and Custom are themes. With both
  kinds ticked, the ☰ menu's **Theme words** range (5 to 10 by default) sets how many theme
  words a board gets, each from a theme list picked at random; the rest come from the base
  lists (`dealWords` in `src/wordLists.ts`).

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds the site and
publishes `dist/` to GitHub Pages. In the repo's **Settings → Pages**, **Source** must be set
to **GitHub Actions**. `vite.config.ts` uses `base: "/callsign/"` because this is a project
site under the `jeremyy.dev` user site.

The game used to be called Codenames. Saved games and settings keep their `codenames:`
storage keys, so they carry over.
