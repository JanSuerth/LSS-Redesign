---
name: lss-browser-extension
description: Run or inspect the LSS-Redesign userscript inside a real Tampermonkey extension in Chromium - automated suite, screenshots of fixture views, or a visible browser for the player to test the real game. Use when a change touches injection timing or frames, or when the user asks to test "in the browser" or "with the extension".
---

# Test with the real extension

LSS-Redesign ships as a Tampermonkey userscript. The fixture suite (`npm test`) mocks the GM_* APIs; this workflow runs the development build inside real Tampermonkey (MV3) in Playwright's Chromium.

## Setup (once per machine)

```sh
npm run extension:setup   # downloads Tampermonkey into .local/extensions/tampermonkey/ (ignored, never commit)
```

The helper enables Chrome's per-extension "Allow user scripts" switch and installs the build through Tampermonkey's own install page, as a player would.

## Automated suite

```sh
npm run test:extension
```

Covers standalone and framed missions (live countdown node, native control handler) and the overview across a reload, using the development build. It does not cover the installer, the Pages bridge or preference changes; use the signed-bridge fixtures in `npm test` for those. Page errors from the fixture origins and any request outside the fixtures fail the test. Host name resolution is disabled from browser start; Tampermonkey's own pages and analytics are blocked and ignored.

## Look at a view

```sh
npm run extension:open -- --headless --screenshot .local/extension.png \
  --url 'https://game.test/frame?lang=de&theme=dark' --width 390
```

`--width` and `--height` set the page size in CSS pixels (default 1280 × 900), for example `--width 1920 --height 1080` for a full-HD screen. A headless page keeps that size; in a visible browser it is the window's start size and the page follows the window when the player resizes it. Then read the screenshot. Fixture URLs: `https://game.test/` (overview), `/missions/1` (mission), `/frame` (mission in a same-origin frame). Query options from `tests/fixtures/native.ts` apply (`lang`, `theme`, `scheduled`, `vehicleNeeds`, ...). The launcher adds `loader=extension`.

## Real game (only when the user asks)

```sh
npm run extension:open -- --session <name> --purpose 'What the player tests' --url https://www.leitstellenspiel.de/
```

Opens a visible browser with a persistent profile of that session in the shared registry (see Parallel sessions). `--purpose` is required for real game sessions. Screenshots and headless runs are refused for real game URLs, and page errors are printed without details. The player signs in and performs every game action; an agent never clicks game controls, never reads or stores credentials, and redacts player, mission and location details from any evidence. Report the game edition, browser, Tampermonkey version and LSSM v4 state. For structural evidence without page text, the player can run `npm run --silent inspect:ui` and paste its JavaScript output into the console.

With the player's consent, add `--watch`: the player navigates, and the agent requests a read-only capture by creating `request` in the session's watch directory (`<registry>/<name>/live/`, printed by the launcher). The launcher saves `shot-N.png` and the `inspect-ui.js` report of the focused tab there (ignored). A `{"size": [1920, 1080]}` step resizes the running session's window until the page has that size, without activating it; the screen can limit it, and the step result reports the real size. The agent may open a mission window from the overview with the `{"openMission": n}` step, which only follows the mission's window link (labelled "Alarm" in the overview) and never dispatches. Otherwise the agent never clicks, types or evaluates other code in a live page, keeps captures local and redacts player, mission and location details from anything shared.

## Parallel sessions

All checkouts (main checkout, worktrees, scratchpad worktrees) share one session registry outside the repository: `~/.local/state/lss-redesign/test-browsers/` (`$XDG_STATE_HOME` moves it, `LSS_TEST_BROWSER_STATE` overrides it for tests). Each thread that keeps a browser open uses its own session:

```sh
npm run extension:open -- --session review --detach --purpose 'Check the mission list' --url https://www.leitstellenspiel.de/ --watch
npm run extension:open -- --list                      # sessions of all checkouts: color, owner, checkout, purpose, player active
npm run extension:open -- --session review --stop     # only the thread that started it
```

- **A session belongs to the thread that started it** (`T3CODE_THREAD_ID`, `CODEX_THREAD_ID` or `CLAUDE_CODE_SESSION_ID`; `player` from a plain terminal). `--stop` refuses every other session. Never end, restart or reuse another thread's session, not even with `kill`: leave it open and start your own. The player ends any session by closing its window. Stop your own sessions before you hand back, unless the player still uses them.
- **Run `--list` before you start a session or ask the player to act.** It shows every open session with its frame color, owner (`this thread` for yours), checkout and branch, purpose, and `PLAYER ACTIVE` when the window had the system focus in the last two minutes. Launchers of an earlier version appear as `older launcher`: their color counts as taken and nobody stops them from a thread.
- Session names are unique across all checkouts. Without `--session`, a run belongs to `default`; give every agent session its own name. Each session keeps its profile, watch directory and theme in `<registry>/<name>/`, so it outlives any checkout or scratchpad. A new profile takes the shared sign-in (see Shared sign-in); without it, the player signs in once per session name.
- Every visible session gets a colored window frame and tab strip (red, blue, green, purple, orange, teal), unique across all checkouts. With all six in use, a new visible session is refused. The launcher output, `--list` and `attention` notifications name the color. The page itself and its color scheme stay unchanged.
- **Always name the browser by its color** whenever you ask the player to do or look at something in a test browser, in chat and in `attention` messages, in the player's language (for example "Bitte im **blauen** Test-Browser anmelden."). Read the color from the launcher output or `--list`; never guess it.
- `--detach` starts the session in the background, waits until the page is open, prints the PID and continues `<registry>/<name>.log`. Use it instead of a harness background task or `nohup … &`: those can end with the agent's turn (exit code 144).
- Every start and end is logged with its reason in `<name>.log` and `<registry>/events.log`: `--stop` by which thread, a signal from another process (`kill`, `pkill`, …), the player closing the last tab, the browser quitting or crashing, an uncaught error, or a launcher that vanished without a reason (SIGKILL). Read `events.log` when a browser disappeared.
- Never stop a browser with `pkill`, `killall` or a shared command-line pattern: other threads run the same launcher. The launcher's process title is `lss-extension-browser <name>`.
- `npm test` and `npm run test:extension` start their own browsers with temporary profiles and leave open sessions alone (checked 2026-12-08).
- Fixture sessions can stay open without a window: `--headless --watch` with a `game.test` URL. `attention` requests are only logged there.

## Shared sign-in

Real game sessions share one sign-in per game host (macOS). The game's cookies are stored AES-256-GCM encrypted in `<registry>/sign-in/<host>.bin`; the key lives in a separate keychain file made only for the test browsers (`<registry>/sign-in/sign-in.keychain-db`), never in the player's login keychain. A session stores the cookies while the game shows a signed-in overview, and a new profile gets them before its first page loads, so the player signs in once per host.

- The keychain has its own password and no lock timer; a restart or logout locks it. The launcher then prints that the stored sign-in is locked, and the player signs in by hand as before.
- To create (first use) or unlock it, ask for the password with T3's `request_secret` (`delivery: "file"`), run `npm run extension:open -- --sign-in-unlock <file>`; the launcher deletes the file after reading it. Never read, print or pass the password or the stored cookies yourself; the launcher hands them to `security` on stdin.
- Only the game hosts of the installer share a sign-in; another site opened with `--url` never does.
- `npm run extension:open -- --forget-sign-in` deletes every stored sign-in. Signing out in the game also ends it.
- Known limit: while the keychain is unlocked, any process of the player's macOS user could read the key with `security`, as with any unlocked keychain. Agents never run `security` against it or read the files in `<registry>/sign-in/`.

## Focus and the player's other work

A visible browser opens behind the active app and never takes the keyboard focus: it starts without a start-up window, opens its window and tabs through Tampermonkey's tabs API, and sets itself up with DOM clicks. The player can keep working in other programs while an agent drives it. In `--watch`, a click on a link that opens a new tab or window is followed in the same tab instead. A page that opens a popup itself can still bring the browser to the front.

To ask the player to act in the browser (sign in, confirm something), name its frame color (see Parallel sessions) and write `attention` in the session's watch directory during `--watch`, for example `{"message": "Please sign in."}`. The Dock icon bounces and a macOS notification shows the message, while the player keeps the focus. Add `"focus": true` only for a step that cannot wait: the window then comes to the front. Keep player, mission and location details out of the message.

macOS does not draw any window while the screen is locked or asleep, and no Chromium flag changes that (tested 2026-12-07): screenshots and Playwright clicks then fail with a clear message. A visible session therefore runs `caffeinate -d -i` until it ends, so the screen does not lock itself while the player is away (the player approved this; `--allow-sleep` turns it off). A screen the player locks by hand still stops drawing: use `--headless` for fixtures then.

## Limits

- Chromium only. The suite does not load LSSM v4.
- Fixtures build some markup in a deferred script; the test build waits for the fixture's `data-fixture-ready` marker so the game's server-rendered order is kept. Real game timing is not measured here.
- Tampermonkey is third-party software: keep it under `.local/`.
