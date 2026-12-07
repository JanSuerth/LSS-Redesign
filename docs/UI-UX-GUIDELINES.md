# UI/UX guidelines

LSS-Redesign is a userscript for a data-dense dispatch game. The interface supports scanning missions, comparing resources, and reaching the game's controls with little interruption. Efficiency, clarity, accessibility, and predictable behavior take priority over decoration.

Players use the web version on desktop and laptop browsers with a mouse and keyboard. Phone players use the game's own app, so phone- or touch-specific layouts and features are out of scope. Narrow widths still matter: they stand in for browser zoom, text resizing and split windows.

## Scope and rule levels

These rules cover changes to layout, styles, text, semantics, interaction, and rendering behavior across the overview, mission views, preferences, and installer-owned interface. Apply the relevant [design system](DESIGN-SYSTEM.md), [accessibility](ACCESSIBILITY.md), and [component](COMPONENTS.md) rules together.

| Level | Meaning |
| --- | --- |
| **MUST** | Required for every applicable change. A known violation introduced by the change blocks approval. Where the game or extension prevents verification or limits a fix, record the affected owner, scenario, and outstanding evidence in the issue or review. |
| **SHOULD** | Expected by default. Document the concrete reason when the change departs from an applicable recommendation. |
| **MAY** | Optional when it supports the task and meets the applicable MUST rules. |

- **MUST** inspect the affected game markup and behavior before implementation. Use available native markup, `scripts/inspect-ui.js` on a live view, and representative fixtures. Record which edition or fixture the design assumes and treat edition-specific selectors and optional sections accordingly.
- **MUST** use the [UI review checklist](UI-REVIEW-CHECKLIST.md) after implementation. Match claims to the scenarios actually verified.

## Hierarchy, density and cognitive load

- **MUST** keep the identity, current status, decision-critical values and native controls of the affected view discoverable. For missions this includes applicable requirements, time remaining, AAO (dispatch rules), vehicle selection and the alarm controls. Check the first view and the path to each control at wide and narrow widths.
- **MUST** keep labels, live counters and actions associated with their mission, vehicle, filter, or panel when the layout wraps, collapses, or reorders. Use spacing, alignment and headings to make these relationships recognizable without relying on color.
- **SHOULD** group related data and emphasize the current task's main action and exceptional statuses. Keep compact rows easy to scan with consistent alignment and enough separation between interactive targets. Remove redundant labels or decoration that obscures useful data.
- **SHOULD** disclose secondary details on demand where that reduces scanning effort. Keep the summary, disclosure control, and decision-critical information available. Avoid adding steps to frequent workflows.
- **MAY** offer a denser presentation or a shortcut when it demonstrably reduces repeated work and the full interaction remains available through ordinary controls.

## Consistency, localization and player control

- **MUST** preserve authoritative native values, node identity and event behavior where the game binds to live elements. Keep native controls and defaults available through styling changes, layout toggles and supported fallbacks. Treat missing markup as an optional state and keep the game accessible.
- **MUST** require deliberate player interaction for gameplay actions. A single deliberate click or keypress may invoke one native dispatch ([issue #85](https://github.com/JanSuerth/LSS-Redesign/issues/85), [game operator’s rule](https://forum.leitstellenspiel.de/index.php?thread/30427-skript-vs-bot-was-ist-erlaubt-was-nicht/)). Layout initialization, filter changes, resize, updates and tests must never trigger live gameplay actions.
- **MUST** keep preferences scoped to the game origin and preserve the boundaries between layout, installer/package and selected layout versions. Keep the installer-owned recovery entry point usable when the layout cannot load. Follow [architecture](architecture.md) and [version selection](version-selection.md).
- **MUST** localize added interface strings through the owning source's existing mechanism and retain game terminology for the relevant edition. Verify long labels, expanding numbers and units, and available fallback text.
- **SHOULD** reuse familiar native interaction patterns, names and control placement. Give project-owned actions direct labels and add contextual help when the consequence or recovery path cannot be inferred.

## Responsive layout

- **MUST** keep critical controls and content reachable down to the accessibility reflow widths specified in [ACCESSIBILITY.md](ACCESSIBILITY.md). Prefer wrapping or stacking with one primary scroll direction. Where two-dimensional content needs local scrolling, keep its controls keyboard reachable and prevent page-wide overflow.
- **MUST** check affected layout transitions from both sides, including resizing with a mission lightbox already open and opening it at the narrow width. Measure the host viewport, frame bounds and inner viewport independently when applicable.
- **SHOULD** use layout breakpoints driven by available space. The overview currently mounts at 992 CSS px of window width and the game's AAO/vehicle split starts at 1200 CSS px of mission width (the mission window is 72 px narrower than the browser). Use these as regression boundaries for relevant changes and verify any intentional change to them.

## Feedback, dynamic content and performance

- **MUST** distinguish relevant loading, empty, filtered-empty, and error states from actual zero values. Keep valid last-known game data identifiable if it remains visible after a failed refresh. Preserve input and filter state on recoverable errors and offer a next step when the project can provide one.
- **MUST** keep focus, selection and scroll context stable when native countdowns tick, counters update, and lists reload. Update only the affected content. When a focused item disappears, use a predictable nearby control or heading and preserve the task context.
- **MUST** scope DOM queries, event listeners, styles and observers to owned or explicitly targeted regions. Make updates safe to repeat and remove owned work on teardown or mode change. Batch bursty observer work and avoid full-view rerenders or extra network requests for routine native updates.
- **SHOULD** compare baseline and candidate under a representative dense fixture for performance-sensitive changes. Exercise filtering, resize and live updates. Record input-to-feedback, relevant long tasks or layout shifts, and the fixture, browser and measurement method when profiling.
- **SHOULD** keep feedback close to its trigger, reserve room for changing counts, and avoid moving the target under the pointer during routine updates. Keep the original action label visible during a project-owned pending operation.
- **MAY** defer nonessential rendering when it preserves focus, native updates and access to decision-critical content.

[Source mappings and rationale](REFERENCES.md)
