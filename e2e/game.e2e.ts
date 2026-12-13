import { expect, test, type Page } from "@playwright/test";
import { decodeMap } from "../src/mapCode";

// Plays the board in a real browser. Each test gets a fresh browser profile, so a fresh game.
// The tests read the saved game to know where the agents are, like a handler would.

const NEUTRAL = 0;
const RED = 1;
const BLUE = 2;
const ASSASSIN = 3;
type Agent = typeof NEUTRAL | typeof RED | typeof BLUE | typeof ASSASSIN;
type Team = typeof RED | typeof BLUE;

type Saved = { words: string[]; map: Agent[]; revealed: boolean[]; covered: boolean[]; turn: Team };

const teamName = (team: Team) => (team === RED ? "Red" : "Blue");
const other = (team: Team): Team => (team === RED ? BLUE : RED);

const saved = (page: Page): Promise<Saved> =>
  page.evaluate(() => JSON.parse(localStorage.getItem("codenames:board:v1")!));

/** The first card not yet revealed that hides this kind of agent. */
async function cardFor(page: Page, agent: Agent) {
  const game = await saved(page);
  const i = game.map.findIndex((a, j) => a === agent && !game.revealed[j]);
  return { i, word: game.words[i], card: page.locator(".card").nth(i) };
}

const turnLabel = (page: Page) => page.locator(".tally__turn-text");
const count = (page: Page, team: Team) => page.locator(`.tally__team.agent-${teamName(team).toLowerCase()} .tally__count`);

async function startGame(page: Page) {
  await page.goto("./");
  await page.getByRole("button", { name: "Close" }).click();
  return saved(page);
}

test("each team's tally shows its symbol and agents left", async ({ page }) => {
  const game = await startGame(page);
  for (const team of [RED, BLUE] as const) {
    const tally = page.locator(`.tally__team.agent-${teamName(team).toLowerCase()}`);
    await expect(tally.locator(".tally__symbol")).toBeVisible();
    await expect(tally).toHaveText(`${teamName(team)} team: ${team === game.turn ? 9 : 8} agents left`);
  }
});

test("a new game deals 25 cards and shows the handlers their map", async ({ page }) => {
  await page.goto("./");
  const dialog = page.getByRole("dialog", { name: "Handlers' map" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".map-code")).toHaveText(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/);
  await expect(dialog.getByRole("img", { name: /QR code/ })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();

  const game = await saved(page);
  await expect(page.locator(".card")).toHaveCount(25);
  // The starting team has 9 agents to find, the other team 8.
  await expect(count(page, game.turn)).toHaveText("9");
  await expect(count(page, other(game.turn))).toHaveText("8");
  await expect(turnLabel(page)).toHaveText(`${teamName(game.turn)}'s turn`);
});

test("finding your own agent keeps the turn", async ({ page }) => {
  const game = await startGame(page);
  const { word, card } = await cardFor(page, game.turn);
  await card.click();

  await expect(card).toHaveAccessibleName(`${word}: ${teamName(game.turn).toLowerCase()} agent`);
  await expect(card.locator(".card__symbol")).toBeVisible();
  await expect(count(page, game.turn)).toHaveText("8");
  await expect(turnLabel(page)).toHaveText(`${teamName(game.turn)}'s turn`);
  await expect(page.locator(".handover")).toHaveCount(0);
});

test("contacting a bystander passes the turn, with a banner saying why", async ({ page }) => {
  const game = await startGame(page);
  const next = teamName(other(game.turn));
  await (await cardFor(page, NEUTRAL)).card.click();

  await expect(page.locator(".handover__title")).toHaveText(`${next}'s turn`);
  await expect(page.locator(".handover__type")).toHaveText(
    `${teamName(game.turn)} team contacted an innocent bystander`,
  );
  await expect(turnLabel(page)).toHaveText(`${next}'s turn`);
  // The banner clears itself after a couple of seconds.
  await expect(page.locator(".handover")).toHaveCount(0, { timeout: 5000 });
});

test("contacting the other team's agent passes the turn", async ({ page }) => {
  const game = await startGame(page);
  const next = other(game.turn);
  await (await cardFor(page, next)).card.click();

  await expect(page.locator(".handover__type")).toHaveText(
    `${teamName(game.turn)} team contacted a ${teamName(next).toLowerCase()} agent`,
  );
  await expect(count(page, next)).toHaveText("7");
  await expect(turnLabel(page)).toHaveText(`${teamName(next)}'s turn`);
});

test("End turn waits for a guess, then passes the turn with a banner but no reason", async ({ page }) => {
  const game = await startGame(page);
  const endTurn = page.getByRole("button", { name: "End turn" });
  // The rules: at least one guess before the team can stop.
  await expect(endTurn).toBeDisabled();
  await (await cardFor(page, game.turn)).card.click();
  await expect(endTurn).toBeEnabled();
  await endTurn.click();

  await expect(page.locator(".handover__title")).toHaveText(`${teamName(other(game.turn))}'s turn`);
  await expect(page.locator(".handover__note")).toHaveCount(0);
  await expect(turnLabel(page)).toHaveText(`${teamName(other(game.turn))}'s turn`);
  // The new team hasn't guessed yet.
  await expect(endTurn).toBeDisabled();
});

test("contacting the assassin loses the game", async ({ page }) => {
  const game = await startGame(page);
  await (await cardFor(page, ASSASSIN)).card.click();

  const stamp = page.locator(".verdict__stamp");
  await expect(stamp).toContainText(`${teamName(other(game.turn))} team wins`);
  await expect(stamp).toContainText(`${teamName(game.turn)} team contacted the assassin`);
  // End turn stays, but can't be used.
  await expect(page.getByRole("button", { name: "End turn" })).toBeDisabled();

  // Clicking the stamp hides it, to look over the board.
  await stamp.click();
  await expect(stamp).toHaveCount(0);

  // The game is over: picking another card does nothing. (Picked with the stamp gone, as a
  // player would: a forced click on a card under the stamp would land on the stamp instead.)
  const { card } = await cardFor(page, NEUTRAL);
  await card.click();
  await expect(card).not.toHaveClass(/card--revealed/);
  expect((await saved(page)).revealed.filter(Boolean)).toHaveLength(1);
});

test("finding all your agents wins the game", async ({ page }) => {
  const game = await startGame(page);
  const ours = game.map.flatMap((a, i) => (a === game.turn ? [i] : []));
  for (const i of ours) await page.locator(".card").nth(i).click();

  const name = teamName(game.turn);
  await expect(page.locator(".verdict__stamp")).toContainText(`${name} team wins`);
  await expect(page.locator(".verdict__stamp")).toContainText(`All ${name.toLowerCase()} agents found`);
});

test("the game survives a refresh", async ({ page }) => {
  const game = await startGame(page);
  const { word, card } = await cardFor(page, NEUTRAL);
  await card.click();
  await page.reload();

  // No map dialog this time: it's the same game, not a new one.
  await expect(page.getByRole("dialog", { name: "Handlers' map" })).toBeHidden();
  await expect(page.getByRole("button", { name: `${word}: innocent bystander` })).toBeVisible();
  await expect(turnLabel(page)).toHaveText(`${teamName(other(game.turn))}'s turn`);
  expect((await saved(page)).words).toEqual(game.words);
});

test("revealed cards' words still show after a refresh", async ({ page }) => {
  const game = await startGame(page);
  await (await cardFor(page, game.turn)).card.click();
  await page.getByRole("button", { name: "Show all" }).click();
  await page.getByRole("dialog", { name: "Reveal every card?" }).getByRole("button", { name: "Show all" }).click();
  await page.reload();
  await expect(page.locator(".card--revealed")).toHaveCount(25);

  // What's on top at the middle of each word must be the word itself, not the ink or symbol.
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".card__word")].flatMap((word) => {
      const r = word.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return word.contains(top) ? [] : [word.textContent];
    }),
  );
  expect(hidden).toEqual([]);
});

test("New game asks first once a card has been picked", async ({ page }) => {
  const first = await startGame(page);
  // The toolbar's button: the confirm dialog has one too, still on screen as it fades out.
  const newGame = page.locator(".toolbar").getByRole("button", { name: "New game" });
  const confirm = page.getByRole("dialog", { name: "Start a new game?" });

  // Nothing picked yet: no need to ask.
  await newGame.click();
  await expect(confirm).toBeHidden();
  await page.getByRole("button", { name: "Close" }).click();
  const second = await saved(page);
  expect(second.words).not.toEqual(first.words);

  await (await cardFor(page, second.turn)).card.click();
  await newGame.click();
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Keep playing" }).click();
  expect((await saved(page)).words).toEqual(second.words);

  await newGame.click();
  await confirm.getByRole("button", { name: "New game" }).click();
  expect((await saved(page)).words).not.toEqual(second.words);
});

test("Show all reveals every card, after asking, then can't be used again", async ({ page }) => {
  await startGame(page);
  const showAll = page.locator(".toolbar").getByRole("button", { name: "Show all" });
  await showAll.click();
  const confirm = page.getByRole("dialog", { name: "Reveal every card?" });
  await confirm.getByRole("button", { name: "Show all" }).click();
  await expect(page.locator(".card--revealed")).toHaveCount(25);
  await expect(showAll).toBeDisabled();
});

test("How to play, in the options menu, opens the rules at the top", async ({ page }) => {
  await startGame(page);
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: "How to play" }).click();
  await expect(page.getByRole("group", { name: "Options" })).toHaveCount(0); // the menu closes
  const rules = page.getByRole("dialog", { name: "How to play" });
  await expect(rules).toBeVisible();
  await expect(rules.getByRole("heading", { name: "How to play" })).toBeFocused();
  await expect(rules.getByRole("heading", { name: "Guessing" })).toBeAttached();
  expect(await rules.evaluate((d) => d.scrollTop)).toBe(0);

  await rules.getByRole("button", { name: "Close" }).click();
  await expect(rules).toBeHidden();
});

test("a confirmation keeps its own words while it fades out", async ({ page }) => {
  await startGame(page);
  await page.getByRole("button", { name: "Show all" }).click();
  const confirm = page.getByRole("dialog", { name: "Reveal every card?" });
  await confirm.getByRole("button", { name: "Keep playing" }).click();

  // Read the title every frame until the dialog has gone.
  const titles = await page.evaluate(async () => {
    const dialog = document.querySelector<HTMLDialogElement>(".dossier--confirm")!;
    const seen = new Set<string>();
    const start = performance.now();
    while (getComputedStyle(dialog).display !== "none" && performance.now() - start < 2000) {
      seen.add(dialog.querySelector(".dossier__title")!.textContent!);
      await new Promise(requestAnimationFrame);
    }
    return [...seen];
  });
  expect(titles).toEqual(["Reveal every card?"]);
});

test("the timer shows the time since the turn started or the last guess, in place of whose turn it is", async ({ page }) => {
  await page.clock.install();
  const game = await startGame(page);
  const label = page.locator(".tally__turn-text");
  await expect(label).toHaveText(`${teamName(game.turn)}'s turn`);

  await page.getByRole("button", { name: "Options" }).click();
  const timer = page.getByRole("switch", { name: "Turn timers" });
  await expect(timer).toHaveAttribute("aria-checked", "false");
  await timer.click();
  await expect(timer).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Escape");
  await page.clock.runFor(75_000);
  await expect(label).toHaveText(/^1:1[56]$/);
  // It's on the side of the team whose turn it is.
  await expect(page.locator(`.tally__turn--${teamName(game.turn).toLowerCase()} .tally__timer`)).toBeVisible();

  // Finding your own agent restarts it, and so does passing the turn.
  await (await cardFor(page, game.turn)).card.click();
  await expect(label).toHaveText("0:00");
  await page.clock.runFor(20_000);
  await expect(label).toHaveText(/^0:2[01]$/);
  await page.getByRole("button", { name: "End turn" }).click();
  await expect(page.locator(`.tally__turn--${teamName(other(game.turn)).toLowerCase()} .tally__timer`)).toHaveText("0:00");

  // A refresh keeps both the setting and the time so far.
  await page.clock.runFor(9_000);
  await page.reload();
  await expect(page.locator(".tally__turn-text")).toHaveText(/^0:(09|10)$/);
});

test("word lists: the next new game draws from the lists ticked, and one always stays ticked", async ({ page }) => {
  const first = await startGame(page);
  await page.getByRole("button", { name: "Options" }).click();
  const classic = page.getByRole("checkbox", { name: /Classic/ });
  const duet = page.getByRole("checkbox", { name: /Duet/ });
  await expect(classic).toBeChecked();
  await expect(classic).toBeDisabled(); // the only one ticked
  await expect(duet).not.toBeChecked();

  await duet.check();
  await expect(classic).toBeEnabled();
  await classic.uncheck();
  await expect(duet).toBeDisabled();
  // The board in play doesn't change.
  expect((await saved(page)).words).toEqual(first.words);

  await page.keyboard.press("Escape");
  await page.locator(".toolbar").getByRole("button", { name: "New game" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  const { words: duetWords } = await import("../src/words/duet");
  const dealt = (await saved(page)).words;
  expect(dealt.every((w) => duetWords.includes(w))).toBe(true);

  // Remembered after a refresh.
  await page.reload();
  await page.getByRole("button", { name: "Options" }).click();
  await expect(page.getByRole("checkbox", { name: /Duet/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Classic/ })).not.toBeChecked();
});

for (const [name, load] of [
  ["Singapore", () => import("../src/words/singapore")],
  ["Technology", () => import("../src/words/technology")],
] as const) {
  test(`word lists: ${name} can be played on its own`, async ({ page }) => {
    await startGame(page);
    await page.getByRole("button", { name: "Options" }).click();
    await page.getByRole("checkbox", { name: new RegExp(name) }).check();
    await page.getByRole("checkbox", { name: /Classic/ }).uncheck();
    await page.keyboard.press("Escape");
    await page.locator(".toolbar").getByRole("button", { name: "New game" }).click();
    await page.getByRole("button", { name: "Close" }).click();

    const { words } = await load();
    const dealt = (await saved(page)).words;
    expect(dealt).toHaveLength(25);
    expect(dealt.every((w) => words.includes(w))).toBe(true);
  });
}

test("the options menu: Sound remembers its setting, and the menu closes when you're done", async ({ page }) => {
  await startGame(page);
  const menu = page.getByRole("button", { name: "Options" });
  const panel = page.getByRole("group", { name: "Options" });
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");

  const sound = page.getByRole("switch", { name: "Sound" });
  await expect(sound).toHaveAttribute("aria-checked", "false");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-checked", "true");
  await expect(panel).toBeVisible(); // stays open while you change settings

  // Escape closes it and puts you back on the button; so does a click elsewhere.
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator(".tally").click();
  await expect(panel).toHaveCount(0);

  await page.reload();
  await page.getByRole("button", { name: "Options" }).click();
  await expect(page.getByRole("switch", { name: "Sound" })).toHaveAttribute("aria-checked", "true");
});

test("the handlers' page shows the board's map", async ({ page }) => {
  await page.goto("./");
  const code = await page.locator(".map-code").textContent();
  const game = await saved(page);

  await page.goto(`handler.html?${code}`);
  await expect(page.getByRole("img", { name: new RegExp(`^${teamName(game.turn)} team starts`) })).toBeVisible();
  const kinds = ["agent-neutral", "agent-red", "agent-blue", "agent-assassin"];
  const cells = page.locator(".keycard__cell");
  for (const [i, agent] of game.map.entries()) {
    await expect(cells.nth(i)).toHaveClass(new RegExp(kinds[agent]));
  }
});

test("the handlers' page turns away a mistyped code", async ({ page }) => {
  await page.goto("./");
  const code = (await page.locator(".map-code").textContent())!;
  // Change the last character. About 1 typo in 2,800 still decodes, so pick one that doesn't.
  const typo = [..."0123456789ABCDEFGHJKMNPQRSTVWXYZ"]
    .map((c) => code.slice(0, -1) + c)
    .find((t) => t !== code && !decodeMap(t))!;

  await page.goto("handler.html");
  await page.getByLabel("Map code").fill(typo);
  await page.getByRole("button", { name: "Show map" }).click();
  await expect(page.getByRole("alert")).toContainText("That map code doesn't work");
  await expect(page.locator(".keycard__cell .card__ink")).toHaveCount(0);
});

test("the two team counts are the same width, on a computer and on a phone", async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("./");
    // Layout widths, not on-screen ones, which the turn's pulse briefly scales up.
    const widths = await page
      .locator(".tally__team")
      .evaluateAll((teams) => teams.map((t) => (t as HTMLElement).offsetWidth));
    expect(widths[0], `at ${width}px`).toBe(widths[1]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

test("a phone turned sideways: the board fills the height, with everything else beside it", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("./");
  // The handlers' map fits without scrolling.
  const dialog = page.getByRole("dialog", { name: "Handlers' map" });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((d) => d.scrollHeight <= d.clientHeight)).toBe(true);
  await page.getByRole("button", { name: "Close" }).click();

  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  const [toolbar, board, tally] = [await box(".toolbar"), await box(".board"), await box(".tally")];
  expect(board.width).toBeGreaterThan(844 / 2);
  // The top row and the counts are in a column to the left of the board.
  expect(toolbar.x + toolbar.width).toBeLessThan(board.x);
  expect(tally.x + tally.width).toBeLessThan(board.x);
  // Nothing hangs off the screen.
  expect(tally.y + tally.height).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
});

test("the ☰ button is the same height as the other buttons at every screen size", async ({ page }) => {
  for (const [width, height] of [[375, 812], [600, 900], [1280, 800], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await page.keyboard.press("Escape");
    const heights = await page
      .locator(".toolbar .button")
      .evaluateAll((buttons) => buttons.map((b) => (b as HTMLElement).offsetHeight));
    expect(new Set(heights).size, `at ${width}×${height}: ${heights}`).toBe(1);
  }
});

test("long words shrink to stay on one line, and short ones keep the full size", async ({ page }) => {
  const long = ["botanic gardens", "congratulations", "announcement", "mmmmmmmmmmmm", "wwwwwwwwwwwwwwww", "skyscraper", "pasar malam"];
  const words = [...long, ...Array.from({ length: 25 - long.length }, (_, i) => `w${i}`)];
  const map = [ASSASSIN, ...Array(9).fill(RED), ...Array(8).fill(BLUE), ...Array(7).fill(NEUTRAL)];
  const board = { words, map, revealed: Array(25).fill(false), covered: Array(25).fill(false), turn: RED };
  await page.addInitScript((b) => localStorage.setItem("codenames:board:v1", b), JSON.stringify(board));
  for (const [width, height] of [[1280, 800], [844, 390], [375, 812]]) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const sizes = await page.locator(".card__word").evaluateAll((els) =>
      els.map((e) => {
        const style = getComputedStyle(e);
        const lines = Math.round(e.getBoundingClientRect().height / parseFloat(style.lineHeight));
        return { word: e.textContent, lines, size: parseFloat(style.fontSize) };
      }),
    );
    for (const { word, lines } of sizes) expect(lines, `${word} at ${width}×${height}`).toBe(1);
    // Up to 10 letters is the full size; longer words are smaller.
    const size = (word: string) => sizes.find((s) => s.word === word)!.size;
    expect(size("skyscraper")).toBeCloseTo(size("w0"), 1);
    expect(size("announcement")).toBeLessThan(size("skyscraper"));
  }
});

test("custom words: added in the menu, ticked, dealt in the next game, and kept after a refresh", async ({ page }) => {
  await startGame(page);
  const words = Array.from({ length: 30 }, (_, i) => `joke ${i}`);
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: "+ Add your own words" }).click();
  const dialog = page.getByRole("dialog", { name: "Custom words" });
  // Pasted with repeats and odd spacing, which are tidied away.
  await dialog.getByRole("textbox").fill(`${words.join(", ")}\n  JOKE   1  \njoke 2`);
  await expect(dialog).toContainText("30 words (2 repeats left out)");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Options" }).click();
  await expect(page.getByRole("checkbox", { name: /Custom/ })).toBeChecked();
  await page.getByRole("checkbox", { name: /Classic/ }).uncheck();
  // With 30 words, Custom can be played on its own, but not unticked as the only list.
  await expect(page.getByRole("checkbox", { name: /Custom/ })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.locator(".toolbar").getByRole("button", { name: "New game" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  const dealt = (await saved(page)).words;
  expect(dealt).toHaveLength(25);
  expect(dealt.every((w) => words.includes(w))).toBe(true);

  await page.reload();
  await page.getByRole("button", { name: "Options" }).click();
  await expect(page.getByRole("checkbox", { name: /Custom/ })).toBeChecked();
  await expect(page.locator(".options__list", { hasText: "Custom" })).toContainText("30 words");
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(page.getByRole("dialog", { name: "Custom words" }).getByRole("textbox")).toHaveValue(words.join("\n"));
});

test("custom words: fewer than 25 are played with Classic, and clearing them goes back to Classic", async ({ page }) => {
  await startGame(page);
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: "+ Add your own words" }).click();
  const dialog = page.getByRole("dialog", { name: "Custom words" });
  // From a file, with a word too long to fit a card.
  await dialog.locator("input[type=file]").setInputFiles({
    name: "words.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("durian\nkaya toast\nmerlion\nsupercalifragilistic\n"),
  });
  await expect(dialog.getByRole("textbox")).toHaveValue(/durian\nkaya toast/);
  await expect(dialog).toContainText("3 words");
  await expect(dialog).toContainText("Over 16 letters, left out: supercalifragilistic");
  await dialog.getByRole("button", { name: "Save" }).click();

  await page.getByRole("button", { name: "Options" }).click();
  const classic = page.getByRole("checkbox", { name: /Classic/ });
  await expect(page.getByRole("checkbox", { name: /Custom/ })).toBeChecked();
  await expect(classic).toBeChecked();
  await expect(classic).toBeDisabled(); // 3 words alone can't fill a board
  await page.keyboard.press("Escape");
  await page.locator(".toolbar").getByRole("button", { name: "New game" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  const { words: classicWords } = await import("../src/words/classic");
  expect((await saved(page)).words.every((w) => classicWords.includes(w) || ["durian", "kaya toast", "merlion"].includes(w))).toBe(true);

  // Cleared: Custom goes back to an Add link, and Classic is left.
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  await dialog.getByRole("button", { name: "Clear" }).click();
  await dialog.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Options" }).click();
  await expect(page.getByRole("button", { name: "+ Add your own words" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Custom/ })).toHaveCount(0);
  await expect(classic).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem("callsign:custom:v1"))).toBeNull();
});

test("custom words: Cancel keeps the words as they were", async ({ page }) => {
  await startGame(page);
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: "+ Add your own words" }).click();
  const dialog = page.getByRole("dialog", { name: "Custom words" });
  await dialog.getByRole("textbox").fill("durian");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Options" }).click();
  await expect(page.getByRole("button", { name: "+ Add your own words" })).toBeVisible();
});

test("theme words: shown once a theme list is ticked with Classic or Duet, and a board gets that many", async ({ page }) => {
  await startGame(page);
  await page.getByRole("button", { name: "Options" }).click();
  const fewest = page.getByRole("slider", { name: "Fewest theme words" });
  const most = page.getByRole("slider", { name: "Most theme words" });
  await expect(fewest).toHaveCount(0); // only Classic

  await page.getByRole("checkbox", { name: /Technology/ }).check();
  await expect(page.getByRole("group", { name: "Theme words" })).toContainText("5 to 10 a board");
  // Both handles on 8: exactly 8 a board. The fewest can't pass the most.
  await most.focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
  await fewest.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("group", { name: "Theme words" })).toContainText("8 a board");
  await expect(fewest).toHaveValue("8");

  await page.keyboard.press("Escape");
  await page.locator(".toolbar").getByRole("button", { name: "New game" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  const { words: technology } = await import("../src/words/technology");
  expect((await saved(page)).words.filter((w) => technology.includes(w))).toHaveLength(8);

  // Remembered after a refresh; hidden again with Technology unticked.
  await page.reload();
  await page.getByRole("button", { name: "Options" }).click();
  await expect(most).toHaveValue("8");
  await page.getByRole("checkbox", { name: /Technology/ }).uncheck();
  await expect(fewest).toHaveCount(0);
});
