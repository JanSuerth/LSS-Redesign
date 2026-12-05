# Testing behavior

The system has two parts: repeatable browser regressions on synthetic game pages, and player-run observations on a real game page. [Issue #2](https://github.com/JanSuerth/LSS-Redesign/issues/2) tracks the offline scheduled-mission fixture; the observer and checklist below supplement that fixture and do not replace its requested coverage.

## Automated browser checks

Use Node.js 24 LTS:

```sh
npm ci
npx playwright install chromium firefox
npm test
```

On Linux, use `npx playwright install --with-deps chromium firefox` if browser system libraries are missing. Dependency and browser installation require internet access; the tests themselves fulfill all fixture and update requests locally and abort unexpected requests. No game login, server, credentials, or production signing key is needed.

Use `npm run test:headed` to watch the fixtures, `npm test -- --project=chromium` for one browser, or `npm test -- --debug --project=chromium -g 'mission: en, standalone, 390px'` to inspect a narrow mission step by step. `npm run test:report` opens the local HTML report. Failed tests retain synthetic screenshots and traces under `test-results/`. GitHub Actions runs both browsers and uploads failure evidence for seven days.

| Area | Automated evidence |
|---|---|
| Scheduled missions | English/German labels, live countdown node identity and changing value, requirements expansion, native control handlers, restoration after disabling styling |
| Layout | Standalone/same-origin frame, 390/1280px widths, column alignment, horizontal overflow, overview mount/unmount, map resize calls |
| Theme | Explicit Light/Dark settings overriding the OS preference, Automatic following simulated native classes, live class changes, and matching neutral card/button surfaces at 390/1280px |
| Settings | Mode, width and mission feature synchronization; reload persistence; isolation between two synthetic origins |
| Updates | Actual installer and Pages bridge, test-signed manifest, Subresource Integrity failure/fallback, manual check during a background check and request spacing |
| Version selection | Actual retained 1.8.4/1.8.5 modules, persistent pins, return to Automatic, per-origin selection, existing-tab notification, tampered/offline catalog, invalid pin, fallback and installer-owned recovery |
| LSSM-style header | Synthetic sticky-header spacer responding to the resize event |
| Live observer | Safe report fields, ticking countdown observation, no game action or update request |

Fixtures in `tests/fixtures/` intentionally contain only sample data. `tests/harness.js` supplies a synchronous Tampermonkey storage mock with cross-document notifications, mocked network transport, and an ephemeral signing key. Game URLs are `https://game.test` and `https://other-game.test`; no request reaches those hosts. The CSS approximates the native structure and is not the game's Bootstrap stylesheet. The suite mocks Tampermonkey and does not load LSSM. See the real Tampermonkey extension section below.

## Real Tampermonkey extension

The fixture suite mocks Tampermonkey. A separate Chromium suite runs the development build inside the real Tampermonkey extension:

```sh
npm run extension:setup    # once: downloads Tampermonkey into the ignored .local/extensions/
npm run test:extension
```

The helper turns on Chrome's per-extension **Allow user scripts** switch, installs the build through Tampermonkey's install page and serves the same synthetic fixtures with `loader=extension`. In that mode the fixture marks itself ready instead of loading the layout, and the test build starts after that marker, as the game's server-rendered markup would be present. Missions (standalone and framed, with the live countdown node and a native control) and the overview across a reload are checked. The suite runs the development build only: it does not cover the installer, the Pages bridge or preference changes. Host name resolution is disabled from browser start, and every request outside the fixtures and the local install endpoint is aborted. The download script records the Tampermonkey version and CRX SHA-256 in `.local/extensions/tampermonkey.json`. Tampermonkey is third-party software and is never committed. The suite is not part of CI and does not load LSSM v4.

To look at a view, run `npm run extension:open` for a visible browser, or `npm run extension:open -- --headless --screenshot .local/view.png --url 'https://game.test/frame?lang=de&theme=dark' --width 390`. A screenshot waits until the layout is active. With a real game URL, the launcher opens a visible browser on the real network and keeps its sign-in in `.local/extension-profile/`. Screenshots, headless runs and detailed page errors are limited to the synthetic fixtures there. The player signs in and performs every game action.

## Automated accessibility scans

`tests/accessibility.spec.js` runs axe-core (WCAG 2.0–2.2 A/AA rules) on the overview and scheduled-mission fixtures at 390 and 1280 px, each in light and dark mode. Known findings are listed in the test with their issue and are limited to one rule on one exact target in one view. Two fixture-only areas that the layout does not style are excluded: the map container (placeholder text where the game shows third-party map tiles) and the native footer (no dark-mode link colors in the fixture CSS). A scan covers only the fixture markup and does not replace keyboard, contrast or screen reader checks.

## Observe a real game view

Install the optional [behavior observer from the 1.8.9 release](https://github.com/JanSuerth/LSS-Redesign/releases/download/v1.8.9/lss-redesign.behavior.user.js) in Tampermonkey. To test changes from a local checkout, build the observer:

```sh
node scripts/build-probe.mjs
```

Install the local build `.local/lss-redesign.behavior.user.js` as a separate Tampermonkey script. Keep the layout you want to test enabled alongside the observer. Open an overview or mission, then choose **LSS-Redesign · Check this view** from Tampermonkey's menu. In framed missions, select the mission frame's command if your userscript manager exposes commands per frame. You can also use a standalone mission for the observer and check the frame manually.

The command observes layout structure and, where present, watches the countdown for 1.5 seconds. It adds a report panel but never clicks game controls, sends requests, saves settings, or uploads data. Copy the report manually with **Select report to copy**. Reports include only the hostname, broad view/viewport/theme/runtime categories and check results. They omit the URL path, mission identifiers, page text, account details and countdown values. The observer remains idle until invoked; disable it when finished.

`pass` describes that observation only. `review` asks for a manual check and can be expected, for example when the countdown has finished, the map is popped out, or the game is replacing the mission. `not-applicable` means the observed view has no relevant element. The observer cannot certify dispatching, game correctness, or extension compatibility.

## Manual acceptance record

Use the [German player checklist](spieltest.md) for a copyable, plain-language acceptance record. Link completed records before a UI release and explicitly list untested combinations. The observer uses German for a German browser language and English otherwise. It shows named results and next steps; the technical report is under **Report to share** / **Bericht zum Weitergeben**. The German menu command is **LSS-Redesign · Diese Ansicht prüfen**.

Before a UI release, test the affected view with the real game's current markup when access is available and record:

- Game hostname, browser and Tampermonkey version, layout and installer versions from View.
- LSSM v4 enabled/disabled and its version; check the real fixed mission header.
- Standalone and framed mission, wide and narrow window, Light/Dark/Automatic modes.
- Countdown stays live; expand requirements; switch each feature off/on; verify original controls remain usable. The player performs any gameplay action deliberately.
- Map pan/zoom and pop-out/restore; sidebar keyboard navigation; preferences in another tab, after reload, and on another game origin.
- Observer report, expected behavior, actual result, and any unverified scenarios. Use synthetic screenshots or redact all player information before sharing.

Keep this evidence on the relevant GitHub issue or PR. If real-game access is unavailable, say so and provide the relevant fixture/browser results plus an explicit list of unverified scenarios. If a live regression exposes a different DOM shape, reproduce only the necessary anonymized structure in the fixtures and add an assertion before changing the layout.

The development build exercises the layout source directly. To test installer-owned version selection, run the signed-bridge fixtures or install the generated production installer in a test profile. The published package can bundle a newer layout than the signed Pages channel; the View menu reports the active version and source. [Release process](releasing.md)
