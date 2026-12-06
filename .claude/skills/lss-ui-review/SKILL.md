---
name: lss-ui-review
description: Plan, implement and review an LSS-Redesign UI change against the project's UI/UX guidelines, design system, accessibility and component rules, then produce the required UI review record. Use for any change to layout, styles, UI text, semantics, focus or interaction, for implementing and reviewing agents alike.
---

# UI change and review

## Before implementing

Read these in full. AGENTS.md makes it mandatory for every implementing or reviewing agent:

- `docs/UI-UX-GUIDELINES.md`, `docs/DESIGN-SYSTEM.md`, `docs/ACCESSIBILITY.md`, `docs/COMPONENTS.md`
- `docs/UI-REVIEW-CHECKLIST.md`, and the relevant entries in `docs/REFERENCES.md`

Keep native controls, live counters and game actions with the player. Prefer scoped layout changes. Preserve per-origin preferences and the installer/package/layout version separation.

## Evidence to collect

1. **Checks:** run the `lss-verify` skill (check, dev build, both browsers, axe scans, extension suite).
2. **Screenshots:** take matched before/after screenshots with the same fixture, width, theme and state. Use 390 and 1280 px, plus each affected breakpoint (overview 991/992, AAO/vehicle split 1199/1200 inner width). Cover standalone and `/frame` missions. Use `npm run extension:open -- --headless --screenshot <file> --url <fixture-url> --width <px>`, or a Playwright test, and capture the "before" state from `git stash` or the base branch.
3. **Themes:** Light, Dark and Automatic (`theme=light|dark|auto`, plus `page.emulateMedia({ colorScheme })` for Automatic).
4. **Keyboard:** Tab and Shift+Tab through the changed flow. Check names, states, focus order, unobscured focus and focus return.
5. **Axe:** extend `tests/accessibility.spec.js` when the change adds a new view or interactive state. A new allowance needs an open issue and one rule on one target.
6. **Native integration:** check restoration when the feature or mode is switched off, the live countdown and the native handlers (`window.__nativeActions` in fixtures).

Visual regression baselines do not exist yet. Record `NOT RUN` with that reason.

## Review record

Fill in the table from `docs/UI-REVIEW-CHECKLIST.md` with `PASS`, `FAIL`, `NOT RUN` or `N/A` for each check, with evidence or reasons. State that fixture results cover only fixtures. Record real-game, LSSM v4, screen reader and Firefox gaps explicitly. Put the record in the PR under Verification.
