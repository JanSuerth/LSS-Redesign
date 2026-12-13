---
name: lss-verify
description: Verify an LSS-Redesign change before handing it back - source checks, dev build, Chromium fixture suite with axe scans and the real-Tampermonkey suite - and report exact outcomes. Use after any change to src/, installer.user.js.in, scripts/ or tests/, and before opening or updating a pull request.
---

# Verify a change

Run from the repository root. Record each command with its real outcome. Never report a step as passed that did not run.

1. **Toolchain.** `node -v` must print v24 (CI uses Node 24). If Node is missing, stop and report it. Run `npm ci` when `node_modules/` is missing or `package-lock.json` changed.
2. **Source checks.** `node scripts/build-layout.mjs` after editing `src/layout/`, then `node scripts/check.mjs` (fails when `src/kartenlayout.js` does not match its parts) and `npm run typecheck` (TypeScript checks the JavaScript; errors name the part and line).
3. **Development build.** `node scripts/build-v2.mjs` writes `.local/lss-redesign-v2.dev.user.js`. The legacy fixture build uses `node scripts/build-dev.mjs`.
4. **Fixture suite.** `npm test` runs Chromium, including the axe scans. v2 focuses on Chromium (`docs/RULES.md`). `PW_FIREFOX=1 npm test` adds Firefox when a change needs it. In a sandboxed agent shell, browser launches may need the sandbox disabled.
5. **Real extension.** `npm run test:extension` loads the layout through real Tampermonkey in Chromium. Without `.local/extensions/tampermonkey/`, the tests are skipped: run `npm run extension:setup` once (downloads Tampermonkey from the Chrome Web Store into the ignored `.local/`). Report a skip as `NOT RUN`, never as passed.
6. **UI changes** also need the `lss-ui-review` skill.

## Report

```text
| Command | Status | Notes |
| node scripts/check.mjs | PASS/FAIL | ... |
| node scripts/build-dev.mjs | ... | ... |
| npm test (chromium) | ... | N passed / failures |
| npm run test:extension | ... | Tampermonkey version |
```

Name the failing test and the first relevant error line for each failure. Keep logs short. Use only synthetic data.
