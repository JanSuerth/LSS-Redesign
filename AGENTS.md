# Working on LSS-Redesign

Start with the linked issue, [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/architecture.md](docs/architecture.md). Use English for shared summaries when possible and preserve the original language and meaning of player reports.

**v2 rules apply** ([docs/RULES.md](docs/RULES.md), epic #165). The audience is desktop and laptop browser players, including touch on 2-in-1 laptops and large tablets. Phone players use the game's app, so do not add phone-specific work. Keep changes small and the process light. Project documentation is in English.

## Where to work

| Area | Source |
|---|---|
| Layout, preferences, UI strings, and in-game changelog (v1, bug fixes only) | `src/layout/` (parts of one function, joined in file-name order) |
| v2 (built next to v1, #164) | `src/v2/` (ES modules, bundled by `scripts/build-v2.mjs`; one folder per module in `src/v2/modules/`) |
| Tampermonkey hosts, permissions, fallback, and permitted settings bridge | `installer.user.js.in` |
| GitHub Pages module bridge | `src/pages-runtime.js` |
| Public keys and build checks | `pages-public-key.json`, `scripts/` |

`src/kartenlayout.js` is the joined layout that the installer and the Pages release read from Git. After a merge to `main`, the publish workflow builds and commits it from `src/layout/`. A pull request may leave it untouched, or update it with `node scripts/build-layout.mjs`. It must never be edited by hand. The root `*.user.js`, `release.json`, and the modules, manifest and catalog in `docs/layouts/`, `docs/layout-release.json` and `docs/layout-catalog.json` are generated release artifacts. Make ordinary fixes in source. Never bump a version in a pull request: describe player-visible changes in a note in [changes/](changes/README.md). The release workflow assigns versions. Follow [docs/releasing.md](docs/releasing.md) for a release task.

## Rules for all agents

- **MUST** keep the [hard rules](docs/RULES.md#hard-rules): one press triggers at most one native dispatch, native values and controls stay the game's own, performance, follow the game theme, no player data.
- **SHOULD** follow the recommendations in [RULES.md](docs/RULES.md) and the background documents it links. Say in the pull request where a change departs from one.
- Do not port parts that v2 drops (listed in #165 and its issues) without asking.

## Verification

- Run `node scripts/check.mjs`. Build a local userscript with `node scripts/build-dev.mjs`. Run `npm test` (Chromium, including the axe scans) and, for injection-timing or frame changes, `npm run test:extension`, which runs the development build in real Tampermonkey. It does not cover the installer, the Pages bridge or preference changes; use the signed-bridge fixtures for those. [Testing](docs/testing.md)
- A live test browser belongs to the thread that started it: never stop, restart or reuse another thread's session, and run `npm run extension:open -- --list` before asking the player to act ([extension skill](.claude/skills/lss-browser-extension/SKILL.md)).
- Agent workflows live in `.claude/skills/`: `lss-verify`, `lss-browser-extension`, `lss-ui-review` and `lss-release`. Agents without skill support read the `SKILL.md` files directly.
- For UI changes, check the affected native markup, light and dark theme and a narrow window. Report the game edition or fixture and anything unverified in the pull request.
- Preserve the native controls and live counters. Prefer scoped layout changes. A single deliberate player action may invoke one native dispatch (issue #85 and the [game operator’s rule](https://forum.leitstellenspiel.de/index.php?thread/30427-skript-vs-bot-was-ist-erlaubt-was-nicht/)). Preserve the installer/package/layout version separation until the v2 delivery (#155) replaces it.
- Use anonymized or synthetic fixtures. Keep account information, cookies, tokens, private keys, and exact player or mission identifiers out of code, logs, attachments, and public discussion.
- Link decisions and follow-up work to GitHub issues. The issue, pull request, and source history are the shared record.
