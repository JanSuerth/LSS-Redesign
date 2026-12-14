# Working on LSS-Redesign

Start with the linked issue, [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/architecture.md](docs/architecture.md). Use English for shared summaries when possible and preserve the original language and meaning of player reports.

**v2 rules apply** ([docs/RULES.md](docs/RULES.md), epic #165). The audience is desktop and laptop browser players, including touch on 2-in-1 laptops and large tablets. Phone players use the game's app, so do not add phone-specific work. Keep changes small and the process light. Project documentation is in English.

## Track work on GitHub

Codex and Claude follow [the issue workflow](CONTRIBUTING.md#track-work) for implementation work. Check for an existing owner and active PR before starting. Use the authorized maintainer account for your own work and set the native issue status to `In progress` before editing, even if a draft PR will follow. For example, run `gh issue edit NUMBER --add-assignee @me` and `gh api -X PATCH repos/{owner}/{repo}/issues/NUMBER -f status='In progress' --jq .status.name` with the actual number.

Verify the status and project membership after each handoff. If missing, add the issue with `gh project item-add 1 --owner JanSuerth --url ISSUE_URL`. Keep an active parent open when only a child ships. On interruption, record remaining scope and release your assignment if handing off. Report missing permissions or failed updates explicitly. Never expose credentials or assume another contributor's work is yours.

## Where to work

| Area | Source |
|---|---|
| v2 runtime and modules | `src/v2/main.ts`, `src/v2/core/`, one folder per module in `src/v2/modules/` |
| In-game text | `locales/` (English source in `en.yml`) |
| Installer and release build | `src/v2/release/loader.ts`, `scripts/build-v2.mts`, `scripts/build-v2-release.mts` |
| Shared game hosts and installer identity | Metadata in `installer.user.js.in` (its v1 runtime is frozen) |
| Public keys and build checks | `pages-public-key.json`, `scripts/` |

v1 is frozen, including `src/layout/`, `src/kartenlayout.js`, `src/pages-runtime.js` and the published v1 assets. Never edit generated files such as the root `*.user.js` by hand. Never bump a version in a pull request. Describe player-visible changes in a note in [changes/](changes/README.md). The release workflow assigns versions.

GitHub Releases delivers Stable and Nightly modules. Tampermonkey updates the [installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) separately. GitHub Pages publishes only the website and retains old assets for existing v1 installations. The `release-signing` environment is restricted to `main` and uses `deployment: false` for signing. See [docs/releasing.md](docs/releasing.md) for the approval and publishing steps.

## Rules for all agents

- **MUST** keep the [hard rules](docs/RULES.md#hard-rules): one press triggers at most one native dispatch, native values and controls stay the game's own, performance, follow the game theme, no player data.
- **SHOULD** follow the recommendations in [RULES.md](docs/RULES.md) and the background documents it links. Say in the pull request where a change departs from one.
- Do not port parts that v2 drops (listed in #165 and its issues) without asking.

## Verification

- With Node.js 24, run `npm ci`, `node scripts/check.mts` and `npm run typecheck`. Build a local userscript with `node scripts/build-v2.mts`. Install Chromium with `npx playwright install chromium`. Run `npm test` (Chromium, including the axe scans) and, for injection-timing or frame changes, `npm run test:extension`, which runs the development build in real Tampermonkey. For installer changes, include the [release checks](docs/releasing.md#v2-channels). [Testing](docs/testing.md)
- A live test browser belongs to the thread that started it: never stop, restart or reuse another thread's session, and run `npm run extension:open -- --list` before asking the player to act ([extension skill](.claude/skills/lss-browser-extension/SKILL.md)).
- Agent workflows live in `.claude/skills/`: `lss-verify`, `lss-browser-extension`, `lss-ui-review` and `lss-release`. Agents without skill support read the `SKILL.md` files directly.
- For UI changes, check the affected native markup, light and dark theme and a narrow window. Report the game edition or fixture and anything unverified in the pull request.
- Preserve the native controls and live counters. Prefer scoped layout changes. A single deliberate player action may invoke one native dispatch (issue #85 and the [game operator’s rule](https://forum.leitstellenspiel.de/index.php?thread/30427-skript-vs-bot-was-ist-erlaubt-was-nicht/)). Keep installer and module versions independent (#155).
- Use anonymized or synthetic fixtures. Keep account information, cookies, tokens, private keys, and exact player or mission identifiers out of code, logs, attachments, and public discussion.
- Link decisions and follow-up work to GitHub issues. The issue, pull request, and source history are the shared record.
