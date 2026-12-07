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

Then read the screenshot. Fixture URLs: `https://game.test/` (overview), `/missions/1` (mission), `/frame` (mission in a same-origin frame). Query options from `tests/fixtures/native.js` apply (`lang`, `theme`, `scheduled`, `vehicleNeeds`, ...). The launcher adds `loader=extension`.

## Real game (only when the user asks)

```sh
npm run extension:open -- --url https://www.leitstellenspiel.de/
```

Opens a visible browser with a persistent profile in `.local/extension-profile/` (the `default` session; see Parallel sessions). Screenshots and headless runs are refused for real game URLs, and page errors are printed without details. The player signs in and performs every game action; an agent never clicks game controls, never reads or stores credentials, and redacts player, mission and location details from any evidence. Report the game edition, browser, Tampermonkey version and LSSM v4 state. For structural evidence without page text, the player can paste `scripts/inspect-ui.js` into the console.

With the player's consent, add `--watch`: the player navigates, and the agent requests a read-only capture by creating `request` in the session's watch directory (`.local/live/` for the default session). The launcher saves `shot-N.png` and the `inspect-ui.js` report of the focused tab there (ignored). The agent may open a mission window from the overview with the `{"openMission": n}` step, which only follows the mission's window link (labelled "Alarm" in the overview) and never dispatches. Otherwise the agent never clicks, types or evaluates other code in a live page, keeps captures local and redacts player, mission and location details from anything shared.

## Parallel sessions

Each thread that keeps a browser open uses its own session, so two threads never share a profile or watch directory:

```sh
npm run extension:open -- --session review --detach --url https://www.leitstellenspiel.de/ --watch
npm run extension:open -- --list                      # open sessions: name, PID, origin
npm run extension:open -- --session review --stop     # stops exactly this session
```

- Without `--session`, a run belongs to `default` (`.local/extension-profile/`, `.local/live/`). A named session uses `.local/sessions/<name>/profile/` and `.local/sessions/<name>/live/`. A new named profile has no sign-in: the player signs in once per session. Each worktree has its own `.local/`.
- Every visible session gets a colored window frame and tab strip (red, blue, green, purple, orange, teal: the first color no other open session uses). The launcher output, `--list` and `attention` notifications name the color. The page itself and its color scheme stay unchanged.
- **Always name the browser by its color** whenever you ask the player to do or look at something in a test browser, in chat and in `attention` messages, in the player's language (for example "Bitte im **blauen** Test-Browser anmelden."). Read the color from the launcher output or `--list`; never guess it.
- `.local/sessions/<name>.json` records the launcher's PID. Starting a session that is already open stops with a message naming its PID; a record left by a crashed launcher is ignored and replaced.
- `--detach` starts the session in the background, waits until the page is open, prints the PID and writes the output to `.local/sessions/<name>.log`. Use it instead of a harness background task or `nohup … &`: those can end with the agent's turn (exit code 144).
- Stop a session with `--stop` or `kill <PID>` from `--list`. Both close only that session's browser. Never stop a browser with `pkill`, `killall` or a shared command-line pattern: other threads run the same launcher. The launcher's process title is `lss-extension-browser <name>`.
- Fixture sessions can stay open without a window: `--headless --watch` with a `game.test` URL. `attention` requests are only logged there.

## Focus and the player's other work

A visible browser opens behind the active app and never takes the keyboard focus: it starts without a start-up window, opens its window and tabs through Tampermonkey's tabs API, and sets itself up with DOM clicks. The player can keep working in other programs while an agent drives it. In `--watch`, a click on a link that opens a new tab or window is followed in the same tab instead. A page that opens a popup itself can still bring the browser to the front.

To ask the player to act in the browser (sign in, confirm something), name its frame color (see Parallel sessions) and write `attention` in the session's watch directory during `--watch`, for example `{"message": "Please sign in."}`. The Dock icon bounces and a macOS notification shows the message, while the player keeps the focus. Add `"focus": true` only for a step that cannot wait: the window then comes to the front. Keep player, mission and location details out of the message.

macOS does not draw any window while the screen is locked or asleep, and no Chromium flag changes that (tested 2026-12-07): screenshots and Playwright clicks then fail with a clear message. A visible session therefore runs `caffeinate -d -i` until it ends, so the screen does not lock itself while the player is away (the player approved this; `--allow-sleep` turns it off). A screen the player locks by hand still stops drawing: use `--headless` for fixtures then.

## Limits

- Chromium only. The suite does not load LSSM v4.
- Fixtures build some markup in a deferred script; the test build waits for the fixture's `data-fixture-ready` marker so the game's server-rendered order is kept. Real game timing is not measured here.
- Tampermonkey is third-party software: keep it under `.local/`.
