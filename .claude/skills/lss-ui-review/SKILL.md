---
name: lss-ui-review
description: Plan, implement and review an LSS-Redesign UI change against the v2 rules in docs/RULES.md (hard rules plus recommendations) and record what was tested. Use for any change to layout, skins, styles, UI text, semantics, focus or interaction, for implementing and reviewing agents alike.
---

# UI change and review (v2)

## Before implementing

Read `docs/RULES.md`. The hard rules decide whether a change can merge:

1. One press triggers at most one native dispatch (#85).
2. Native values, counters and controls stay the game's own nodes.
3. Performance: scoped observers and styles, batched updates, no stutter with many missions.
4. Follow the game theme (light, dark, automatic) through skin tokens.
5. No player data anywhere.

Consult `docs/UI-UX-GUIDELINES.md`, `docs/COMPONENTS.md`, `docs/DESIGN-SYSTEM.md` and `docs/ACCESSIBILITY.md` only where they help. They are recommendations.

## Evidence to collect

1. **Checks:** run the `lss-verify` skill.
2. **Hard rules:** confirm each one for the changed flow. In fixtures, `window.__nativeActions` shows native dispatches. Count them per press.
3. **Theme:** light and dark (`theme=light|dark|auto`).
4. **Screenshots:** before and after the change, same fixture, width and theme, at 1280 px and one narrow width.
5. **Performance:** for rendering-heavy changes, compare script size and time to ready on a dense fixture against `main`.
6. **Keyboard and axe:** recommended. Note results, but they do not block.

## Pull request record

Write a short list: each hard rule with `PASS`, `FAIL` or `NOT RUN` and its evidence, then what was tested (fixture or game edition, browser, theme, width) and what was not. Keep fixture and real-game results apart.
