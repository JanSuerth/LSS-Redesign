# Accessibility

- **MUST** meet all applicable WCAG 2.2 Level A and AA success criteria for project-owned UI and the behavior the change controls. Preserve the accessibility of integrated game controls. Evaluate the affected task end to end and identify native game or extension barriers separately. A fixture result covers only the tested integration, and a WCAG conformance claim requires evaluating complete pages and processes. [WCAG 2.2 and conformance](https://www.w3.org/TR/WCAG22/#conformance)

The checks below identify recurring risks in this project. The full WCAG criteria govern when the change introduces other content or interactions.

## Semantics and input

- **MUST** use native elements where they supply the required behavior. Expose meaningful headings, relationships, and accessible names, roles, values and states. Match accessible names to visible labels, including names of icon-only actions through localized text alternatives. Keep decorative icons out of the accessibility tree. Inspect the computed tree, including state changes. [WCAG 1.1.1, 1.3.1, 2.5.3 and 4.1.2](https://www.w3.org/TR/WCAG22/)
- **MUST** make all changed flows keyboard-operable with a meaningful focus order, no keyboard traps and no positive `tabindex` in project-owned markup. Keep DOM, visual and focus order aligned where order affects meaning. Preserve native keyboard operation when relocating controls and restore meaningful focus when a panel closes or the overview falls back. [WCAG 1.3.2 and 2.1, 2.4.3](https://www.w3.org/TR/WCAG22/)
- **MUST** follow the matching APG semantics and keyboard behavior when a custom widget is needed. A role change alone does not supply behavior. Test in the browser with the actual keys and inspect the resulting state. [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- **MUST** give every keyboard-focusable control a visible focus indicator. Project-owned sticky bars, overlays, scroll containers and frame bounds must leave the focused control and indicator visible. Tab in both directions and test jump targets with the native alarm bar or relevant LSSM v4 header active when available. This adopts full visibility as a project requirement. [WCAG 2.4.7 and 2.4.11](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum)
- **MUST** apply WCAG 2.5.8 to pointer targets. Use at least 24 × 24 CSS px or verify and document the specific criterion exception, such as qualifying spacing. Project-added drag operations must also offer a single-pointer alternative unless a WCAG exception applies. Keyboard access still applies. [WCAG 2.5.7 and 2.5.8](https://www.w3.org/TR/WCAG22/#input-modalities)
- **SHOULD** aim for 44 × 44 CSS px for commonly used touch controls, while preserving density and the required minimum. This is a project recommendation informed by touch usability. [Vercel interaction guidance](https://vercel.com/design/guidelines#interactions)

## Contrast, reflow and comprehension

- **MUST** measure contrast in Light and Dark modes for the changed surfaces and meaningful states. Use at least 4.5:1 for ordinary text and 3:1 for large text (at least 18 pt regular or 14 pt bold) unless a WCAG exception applies. Essential visual cues for controls, states and graphics require 3:1 against adjacent colors as applicable. Evaluate actual rendered pairs, including hover, focus and selected surfaces. Convey meaningful status through text, shape or another visible cue as well as color. [WCAG 1.4.1, 1.4.3 and 1.4.11](https://www.w3.org/TR/WCAG22/#distinguishable)
- **MUST** preserve text and functionality at 200% text resizing and reflow at the equivalent of 320 CSS px wide for vertically scrolling content or 256 CSS px high for horizontally scrolling content. Allow local two-dimensional scrolling only where required for use or meaning, such as maps or comparison tables. Keep surrounding controls in reflow and preserve browser zoom and applicable orientation support. [WCAG 1.3.4, 1.4.4 and 1.4.10](https://www.w3.org/TR/WCAG22/)
- **MUST** accommodate text-spacing overrides without losing text or functionality. Test line height at 1.5 times font size, paragraph spacing at twice font size, letter spacing at 0.12 times font size and word spacing at 0.16 times font size where the properties apply. Apply WCAG dismissal, hover and persistence requirements to applicable content revealed on hover or focus. [WCAG 1.4.12 and 1.4.13](https://www.w3.org/TR/WCAG22/#distinguishable)
- **SHOULD** inspect affected controls in forced-colors mode when borders, icons, selection, or focus rely on custom styling.

## Updates, time and announcements

- **MUST** expose relevant project-owned status messages to assistive technology without moving focus. Use a polite announcement for results or progress when appropriate and reserve urgent announcements for urgent information. Announce meaningful transitions once and keep routine ticks and count changes readable on demand. [WCAG 4.1.3](https://www.w3.org/TR/WCAG22/#status-messages)
- **MUST** apply WCAG timing, pause and flashing requirements to project-added timed or changing content. Keep game-owned timers authoritative. A native countdown is not a reason to introduce extra timed UI or announcements every second. [WCAG 2.2 and 2.3](https://www.w3.org/TR/WCAG22/)
- **SHOULD** use a screen reader for changed complex widgets, form errors and asynchronous announcements. Record the browser, assistive technology and task.
- **MAY** add focused Playwright assertions for names, state, focus progression or announcements alongside automated accessibility scans. Keep manual keyboard and semantic verification in the review.

[Source mappings and rationale](REFERENCES.md)
