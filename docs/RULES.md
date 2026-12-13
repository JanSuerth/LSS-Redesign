# Rules

These rules apply from v2 (epic [#165](https://github.com/JanSuerth/LSS-Redesign/issues/165), rules issue [#163](https://github.com/JanSuerth/LSS-Redesign/issues/163)). They replace the MUST levels in the older guideline documents. Where this file and another document disagree, this file wins.

## Hard rules

A change that breaks one of these is not merged.

1. **One press, one native dispatch.** Gameplay actions stay with the player. A single deliberate click or keypress may trigger at most one native game dispatch ([#85](https://github.com/JanSuerth/LSS-Redesign/issues/85), [the game operator's rule](https://forum.leitstellenspiel.de/index.php?thread/30427-skript-vs-bot-was-ist-erlaubt-was-nicht/)).
2. **Keep native values and controls.** Live countdowns, counters, form controls and their handlers remain the game's own nodes. We read and arrange them. We never replace them with copies that can drift.
3. **Performance.** Scope observers, listeners, queries and styles to the regions we own or deliberately target. Batch bursty updates. Nothing may stutter with many missions open. The PR score tracks script size and time until the SimModus window is ready.
4. **Follow the game theme.** Every skin supplies light and dark values and follows the game's Light, Dark and Automatic setting.
5. **No player data.** Player names, account details, mission or building IDs, locations, cookies, tokens and keys never go into code, fixtures, logs, screenshots, issues or pull requests. Use synthetic fixtures.

## Recommendations

Follow these by default. A pull request that departs from one says why.

- **Keyboard and accessibility.** Controls should work with the keyboard and show a visible focus. Aim for WCAG 2.2 AA (contrast, 24 px targets, names and states). The axe count in the PR score shows the trend. It does not block a merge.
- **Components.** Use the shared components. Components take their look only from skin tokens, so one component can produce the SimModus look and other skins.
- **Density.** Keep decision-critical mission data (requirements, time remaining, dispatch rules, vehicles) in view and secondary details one step away.
- **Localization.** Every in-game string comes from the localization source. Game terms follow the edition.

The older documents [UI/UX guidelines](UI-UX-GUIDELINES.md), [design system](DESIGN-SYSTEM.md), [accessibility](ACCESSIBILITY.md) and [components](COMPONENTS.md) remain as background with the same recommendation level.

## Devices

Desktop and laptop browsers with mouse and keyboard, including touch on 2-in-1 laptops and large tablets. Phones are out of scope, because phone players use the game's app.

## Editions

A police host (for example `polizei.leitstellenspiel.de`) and its main edition are one game. They share behaviour and settings.

## Pull requests

**Blocking checks:** build, typecheck, Chromium tests and a short smoke test in real Tampermonkey.

**Non-blocking score:** the job summary compares the pull request with its base commit using axe violations per view, script size, SimModus readiness and main-thread blocking on 300 missions. The workflow artifact includes screenshots. Pull requests from this repository also get one bot comment. A worse score is a reason to look, not a reason to block the release.

The score comes from `.github/workflows/score.yml` and `scripts/pr-score.mjs`. `.github/workflows/score-comment.yml` publishes the comment ([#163](https://github.com/JanSuerth/LSS-Redesign/issues/163)). Until the v1 suite is retired, its axe assertions still fail a run.

## Documentation

Project documentation is written in English. Localization is for in-game text only.
