# Testing behavior

The system has two parts: repeatable browser regressions on synthetic game pages, and player-run observations on a real game page. [Issue #2](https://github.com/JanSuerth/LSS-Redesign/issues/2) tracks the offline scheduled-mission fixture; the real-extension suite and the checklist below supplement that fixture and do not replace its requested coverage.

## Source checks

Run `node scripts/check.mts` with full Git history to verify the joined v1 layout, signed Pages artifacts and pinned releases alongside the current installer and tooling. Manual CI runs and release builds keep this full check.

For pull requests confined to `src/v2/`, `locales/`, `changes/` and `tests/`, CI uses `node scripts/check.mts --v2-only` ([#163](https://github.com/JanSuerth/LSS-Redesign/issues/163)). This skips the frozen v1 sources and historical artifacts. Installer checks, release notes, locale validation, build, type checks and browser suites still run. Any other changed path or an unavailable comparison triggers the full check.

## Required checks on main

The `Protect main` ruleset should require the GitHub Actions jobs `check` (build, type checks and Chromium), `tampermonkey` (v2 smoke tests) and `dependency-review`. Keep the separate CodeQL rule. The PR score stays advisory. Coordinate job renames with the ruleset so a required status can still be reported.

Stable installer updates follow the [installer PR process](releasing.md) and run the same checks. If GitHub cancels `tampermonkey` before a macOS runner starts, rerun the job on the current PR commit. A cancelled job provides no smoke test result.

## Automated browser checks

Use Node.js 24 LTS:

```sh
npm ci
npx playwright install chromium
npm test
```

On Linux, use `npx playwright install --with-deps chromium` if browser system libraries are missing. Dependency and browser installation require internet access; the tests themselves fulfill all fixture and update requests locally and abort unexpected requests. No game login, server, credentials, or production signing key is needed.

Use `npm run test:headed` to watch the fixtures, `PW_FIREFOX=1 npm test` to add Firefox, or `npm test -- --debug --project=chromium -g 'mission: en, standalone, 390px'` to inspect a narrow mission step by step. `npm run test:report` opens the local HTML report. Failed tests retain synthetic screenshots and traces under `test-results/`. GitHub Actions runs Chromium and uploads failure evidence for seven days.

| Area | Automated evidence |
|---|---|
| Scheduled missions | English/German labels, live countdown node identity and changing value, requirements expansion, native control handlers, restoration after disabling styling |
| Layout | Standalone/same-origin frame, 390/1280px widths, column alignment, horizontal overflow, overview mount/unmount, map resize calls |
| Theme | Explicit Light/Dark settings overriding the OS preference, Automatic following simulated native classes, live class changes, and matching neutral card/button surfaces at 390/1280px |
| Settings | Mode, width and mission feature synchronization; reload persistence; isolation between two synthetic origins |
| Updates | Actual installer and Pages bridge, test-signed manifest, Subresource Integrity failure/fallback, manual check during a background check and request spacing |
| Version selection | Actual retained 1.8.4/1.8.5 modules, persistent pins, return to Automatic, per-origin selection, existing-tab notification, tampered/offline catalog, invalid pin, fallback and installer-owned recovery |
| LSSM-style header | Synthetic sticky-header spacer responding to the resize event |

Fixtures in `tests/fixtures/` intentionally contain only sample data. `tests/harness.ts` supplies a synchronous Tampermonkey storage mock with cross-document notifications, mocked network transport, and an ephemeral signing key. Game URLs are `https://game.test` and `https://other-game.test`; no request reaches those hosts. The CSS approximates the native structure and is not the game's Bootstrap stylesheet. The suite mocks Tampermonkey and does not load LSSM. See the real Tampermonkey extension section below.

## PR score

The read-only score workflow compares the two commits from the pull request event and writes a job summary and a `pr-score-*` artifact with measurements and screenshots. A workflow on the default branch reads the measurements from the completed run and updates one bot comment for pull requests from this repository. Fork pull requests get the summary and artifact. The score never blocks a merge (#163).

The SimModus measurements use exactly 300 synthetic missions. The report shows how many of the five runs reached readiness. It reports both timing medians only when all five finish. Main-thread blocking counts the portion of long tasks before readiness. A base commit without a v2 build or dependency lockfile is shown as `n/a`.

To compare locally, run `npm ci` and `npx playwright install chromium` in the current checkout. Use the pull request event's base SHA in place of `origin/main` when reproducing a specific run.

```sh
git worktree add --detach .score/base origin/main
if { [ -f .score/base/scripts/build-v2.mts ] || [ -f .score/base/scripts/build-v2.mjs ]; } && [ -f .score/base/package-lock.json ]; then
  npm ci --prefix .score/base
fi
node scripts/pr-score.mts measure .score/base --allow-missing-build --out .score/base.json --shots .score/shots/base
node scripts/pr-score.mts measure --out .score/head.json --shots .score/shots/head
node scripts/pr-score.mts report .score/base.json .score/head.json
```

## Real Tampermonkey extension

The fixture suite mocks Tampermonkey. A separate Chromium suite runs the development build inside the real Tampermonkey extension:

```sh
npm run extension:setup    # once: downloads Tampermonkey into the ignored .local/extensions/
npm run test:extension
```

The **Tampermonkey** job in [Checks](../.github/workflows/check.yml) runs `npm run test:extension -- v2.spec.ts` on macOS with Chromium’s sandbox enabled. It tests v2 startup on the overview and in a mission frame and checks that settings propagate across tabs. The full local suite also checks the v1 fixtures and the signed v2 installer with temporary test keys. It uses synthetic pages and does not load LSSM v4.

The helper enables **Allow user scripts** and installs the script through Tampermonkey. The isolated browser blocks external traffic. The separate setup command downloads the CRX from the Chrome Web Store. CI checks the SHA-256 in the workflow before extraction. A changed package stops the job. To review an update, run `npm run extension:setup` locally, check the version and digest in `.local/extensions/tampermonkey.json`, verify the package source and run the full extension suite. Update the version comment and digest together in a PR. Never commit the extension.

To look at a view, run `npm run extension:open` for a visible browser, or `npm run extension:open -- --headless --screenshot .local/view.png --url 'https://game.test/frame?lang=de&theme=dark' --width 390`. `--width` and `--height` set the page size in CSS pixels (default 1280 × 900); in a visible browser they are the window's start size, and the page follows the window when it is resized. A screenshot waits until the layout is active. Add `--v2` to install the v2 development build (`src/v2/`) instead of v1. A visible browser opens behind the active app and does not take the keyboard focus, so the player can keep working elsewhere; on macOS it keeps the display awake until it closes (`--allow-sleep` turns this off), because a locked screen draws no window. With a real game URL, the launcher opens a visible browser on the real network and keeps its sign-in in the profile of its session (see below); `--purpose` names what the player tests. Screenshots, headless runs and detailed page errors are limited to the synthetic fixtures there. The player signs in and performs every game action.

Several browsers can run at once, one per session. All checkouts share one session registry in `~/.local/state/lss-redesign/test-browsers/`: `--session <name>` gives a run its own profile and watch directory there, `--detach` keeps it running in the background with its output in `<name>.log`, `--list` shows the open sessions of every checkout with owner thread, checkout, purpose and whether the player is using the window, and `--session <name> --stop` closes that session, but only from the thread that started it. Every visible session gets a frame color that is unique across checkouts (red, blue, green, …; the launcher and `--list` name it), and an agent names that color whenever it asks the player to act; the page and its color scheme stay unchanged. Every start and end is logged with its reason in `events.log`. A second start of an open session stops with a message. Never end a test browser with `pkill` or a shared command-line pattern, since other sessions run the same launcher. `--headless --watch` keeps a fixture session open without a window. The [extension skill](../.claude/skills/lss-browser-extension/SKILL.md) describes the agent workflow.

## Automated accessibility scans

`tests/accessibility.spec.ts` runs axe-core (WCAG 2.0–2.2 A/AA rules) on the overview and scheduled-mission fixtures at 390 and 1280 px, each in light and dark mode. Known findings are listed in the test with their issue and are limited to one rule on one exact target in one view. Two fixture-only areas that the layout does not style are excluded: the map container (placeholder text where the game shows third-party map tiles) and the native footer (no dark-mode link colors in the fixture CSS). A scan covers only the fixture markup and does not replace keyboard, contrast or screen reader checks.

## Check a real game view

Run `npm run extension:open -- --url <game address>` to open a visible Chromium window with Tampermonkey and the local development build. Sign in and open the view yourself; every game action stays with the player. On macOS, real game sessions share one sign-in per game host: it is stored encrypted, with its key in a separate test browser keychain that `--sign-in-unlock <password file>` creates or unlocks after a restart, and `--forget-sign-in` deletes it (see the [extension skill](../.claude/skills/lss-browser-extension/SKILL.md#shared-sign-in)). To record the structure of a view without copying page text, run `npm run --silent inspect:ui` and paste its JavaScript output into the browser console. It returns only fixed keys and measurements such as viewport, overflow, and tab counts.

## Manual acceptance record

Use the [German player checklist](spieltest.md) for a copyable, plain-language acceptance record. Link completed records before a UI release and explicitly list untested combinations.

Before a UI release, test the affected view with the real game's current markup when access is available and record:

- Game hostname, browser and Tampermonkey version, layout and installer versions from View.
- LSSM v4 enabled/disabled and its version; check the real fixed mission header.
- Standalone and framed mission, wide and narrow window, Light/Dark/Automatic modes.
- Countdown stays live; expand requirements; switch each feature off/on; verify original controls remain usable. The player performs any gameplay action deliberately.
- Map pan/zoom and pop-out/restore; sidebar keyboard navigation; preferences in another tab, after reload, and on another game origin.
- Expected behavior, actual result, and any unverified scenarios. Use synthetic screenshots or redact all player information before sharing.

Keep this evidence on the relevant GitHub issue or PR. If real-game access is unavailable, say so and provide the relevant fixture/browser results plus an explicit list of unverified scenarios. If a live regression exposes a different DOM shape, reproduce only the necessary anonymized structure in the fixtures and add an assertion before changing the layout.

The development build exercises the layout source directly. To test installer-owned version selection, run the signed-bridge fixtures or install the generated production installer in a test profile. The published package can bundle a newer layout than the signed Pages channel; the View menu reports the active version and source. [Release process](releasing.md)

## Project quality

Run `npm run quality` after the setup above, including `npm run extension:setup`. Repeat after each improvement
and before handoff. The Project quality workflow runs on Mondays at 04:17 UTC and on demand. Every run repeats
all checks, including previously perfect suites. On main, the workflow looks for the most recent available scheduled
aggregate snapshot (retained for 30 days). Without that baseline, rows appear as New. Locally, compare `.local/quality/latest.md` with
the preceding measurement using the Change column. The raw counts and PR measurements stay in
`.local/quality/history.jsonl`. Keep runs in one checkout sequential.

Each percentage counts passed checks divided by all discovered checks in that row, rounded down.
A command row measures command completion. Inspect the individual test files for skips and failures.
A clean axe view counts as one pass. Every dense startup must complete within the PR score limit.
Timing, blocking and size are observations to compare under similar conditions. Axe findings remain advisory.
Skipped tests, missing suite reports and incomplete starts fail the assessment. Every run also checks the
reports against all `tests/**/*.spec.ts` files, including the separate extension suite. Review removed tests and
disappeared files in the Change column even when the remaining tests pass.
A successful command alone cannot certify accessibility, privacy, game compatibility or compliance with
the [hard rules](RULES.md#hard-rules). There is no combined grade.

1. Investigate hard-rule violations first, then regressions, missing evidence, fewer checks and remaining gaps.
   Reproduce on a synthetic fixture and check issue ownership before editing.
2. Add a failing test where possible, make one focused change and run the entire assessment again.
   Keep the evidence for unaffected areas. Investigate any decline before accepting the change.
3. When all rows pass, take the rotating exploratory check. If already covered, vary the edition, skin,
   input method or frame context. Turn a reproducible gap into a regression test and track the fix on GitHub.
   Record manual evidence separately, including the edition, environment and anything still unverified.
