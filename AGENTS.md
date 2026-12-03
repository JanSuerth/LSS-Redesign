# Working on LSS-Redesign

Start with the linked issue, [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/architecture.md](docs/architecture.md). Use English for shared summaries when possible and preserve the original language and meaning of player reports.

## Where to work

| Area | Source |
|---|---|
| Layout, preferences, UI strings, and in-game changelog | `src/kartenlayout.js` |
| Tampermonkey hosts, permissions, fallback, and permitted settings bridge | `installer.user.js.in` |
| GitHub Pages module bridge | `src/pages-runtime.js` |
| Installer-owned version selection and recovery | `src/version-picker.js` |
| Public keys and build checks | `pages-public-key.json`, `scripts/` |

The root `*.user.js`, `release.json`, and the modules, manifest and catalog in `docs/layouts/`, `docs/layout-release.json` and `docs/layout-catalog.json` are generated release artifacts. Make ordinary fixes in source. Follow [docs/releasing.md](docs/releasing.md) for a release task.

## Verification

- Run `node scripts/check.mjs`. Build a local userscript with `node scripts/build-dev.mjs`.
- For UI changes, check the affected native markup, theme, narrow layout, and relevant LSSM v4 interaction. Report the game edition, fixture or test environment, and any unverified behavior in the pull request.
- Preserve the native controls and live counters. Prefer scoped layout changes and keep game actions with the player. Preserve per-origin preferences and the installer/package/layout version separation.
- Use anonymized or synthetic fixtures. Keep account information, cookies, tokens, private keys, and exact player or mission identifiers out of code, logs, attachments, and public discussion.
- Link decisions and follow-up work to GitHub issues. The issue, pull request, and source history are the shared record.
