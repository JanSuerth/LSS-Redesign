# Working on LSS-Redesign

Start with the linked issue, [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/architecture.md](docs/architecture.md). Use English for shared summaries when possible and preserve the original language and meaning of player reports.

The audience is desktop and laptop browser players. Phone players use the game's app, so do not add phone- or touch-specific work. Keep changes small and the process light.

## Where to work

| Area | Source |
|---|---|
| Layout, preferences, UI strings, and in-game changelog | `src/layout/` (parts of one function, joined in file-name order) |
| Tampermonkey hosts, permissions, fallback, and permitted settings bridge | `installer.user.js.in` |
| GitHub Pages module bridge | `src/pages-runtime.js` |
| Public keys and build checks | `pages-public-key.json`, `scripts/` |

`src/kartenlayout.js` is the joined layout that the installer and the Pages release read from Git. After a merge to `main`, the publish workflow builds and commits it from `src/layout/`. A pull request may leave it untouched, or update it with `node scripts/build-layout.mjs`. It must never be edited by hand. The root `*.user.js`, `release.json`, and the modules, manifest and catalog in `docs/layouts/`, `docs/layout-release.json` and `docs/layout-catalog.json` are generated release artifacts. Make ordinary fixes in source. Never bump a version in a pull request: describe player-visible changes in a note in [changes/](changes/README.md). The release workflow assigns versions. Follow [docs/releasing.md](docs/releasing.md) for a release task.

## UI/UX requirements for all agents

- **MUST** read the [UI/UX guidelines](docs/UI-UX-GUIDELINES.md), [design system](docs/DESIGN-SYSTEM.md), [accessibility rules](docs/ACCESSIBILITY.md), [component rules](docs/COMPONENTS.md), and [UI review checklist](docs/UI-REVIEW-CHECKLIST.md) before starting any UI task. Consult the relevant [source mappings](docs/REFERENCES.md). This applies to every implementing or reviewing agent, including delegates, and to changes in layout, styles, UI text, semantics, focus, or interaction.
- **MUST** apply the relevant rules during implementation. After implementation, every agent assigned to the UI task must complete the [UI review checklist](docs/UI-REVIEW-CHECKLIST.md) for their scope. The integrating agent must review the combined result and record what was tested, failed, or remains unverified.
- **SHOULD** include browser screenshots, automated accessibility scans, and visual regression comparisons when the affected states can be exercised safely. Follow the checklist for evidence and reporting.

## Verification

- Run `node scripts/check.mjs`. Build a local userscript with `node scripts/build-dev.mjs`. Run `npm test` (both browsers, including the axe scans) and, for injection-timing or frame changes, `npm run test:extension`, which runs the development build in real Tampermonkey. It does not cover the installer, the Pages bridge or preference changes; use the signed-bridge fixtures for those. [Testing](docs/testing.md)
- A live test browser belongs to the thread that started it: never stop, restart or reuse another thread's session, and run `npm run extension:open -- --list` before asking the player to act ([extension skill](.claude/skills/lss-browser-extension/SKILL.md)).
- Agent workflows live in `.claude/skills/`: `lss-verify`, `lss-browser-extension`, `lss-ui-review` and `lss-release`. Agents without skill support read the `SKILL.md` files directly.
- For UI changes, check the affected native markup, theme, narrow layout, and relevant LSSM v4 interaction. Report the game edition, fixture or test environment, and any unverified behavior in the pull request.
- Preserve the native controls and live counters. Prefer scoped layout changes. A single deliberate player action may invoke one native dispatch (issue #85 and the [game operator’s rule](https://forum.leitstellenspiel.de/index.php?thread/30427-skript-vs-bot-was-ist-erlaubt-was-nicht/)). Preserve per-origin preferences and the installer/package/layout version separation.
- Use anonymized or synthetic fixtures. Keep account information, cookies, tokens, private keys, and exact player or mission identifiers out of code, logs, attachments, and public discussion.
- Link decisions and follow-up work to GitHub issues. The issue, pull request, and source history are the shared record.
