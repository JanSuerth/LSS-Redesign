# Design system

Since v2 these are recommendations. The hard rules live in [RULES.md](RULES.md).

These rules govern project-owned styles and scoped adjustments to the game's interface. The live definitions are in [the UI part of the layout](../src/layout/02-ui.js).

## Token ownership and use

| Existing layout token family | Purpose |
| --- | --- |
| `--lssw-surface`, `--lssw-soft`, `--lssw-raised` | Base, secondary and raised or interactive surfaces |
| `--lssw-text`, `--lssw-muted`, `--lssw-link` | Main text, supporting text and navigation links |
| `--lssw-line`, `--lssw-control-line` | Decorative separators and boundaries needed to identify controls |
| `--lssw-selected`, `--lssw-focus` | Selected surface and focus indicator |
| `--lssw-red`, `--lssw-yellow`, `--lssw-green`, `--lssw-success-surface` | Existing status and success treatments |
| `--lssw-shadow`, `--lssw-shadow-color` | Shared elevation treatment |
| `--lssw-btn-*`, `--lssw-sidebar-width` | Local button styling and workspace geometry |

- **SHOULD** reuse existing tokens by semantic role for shared values within the layout. Put new shared values in the owning scope with a purpose-based name and applicable theme values. Keep instance-specific geometry close to its component.
- **SHOULD** scope tokens and selectors to the owning surface or intentionally targeted native markup. Installer-owned styles and their fallback values must work independently when no layout is active. Preserve third-party styles outside the affected region.
- **SHOULD** reuse recurring spacing, control heights, radii and typography from the nearest comparable component. Promote a value to a shared token when multiple callers need the same semantic decision. Record the role and affected states when adding a shared token.
- **MAY** use a component-local token to represent a distinct component state or adapt a shared value to a specific surface.

## Shared components

`src/layout/02-ui.js` holds the tokens, the game button colours and the shared components. Every style sheet includes them through `uiStyles`. Modules create the components with its helpers and style only their placement and sizing.

| Component | Helper | Class | Use |
| --- | --- | --- | --- |
| Secondary button | `createButton(text, className?)` | `.lssw-button` | Jumps and other project-owned actions next to game content |
| Disclosure | `createDisclosure(className, open?)` | `.lssw-disclosure` on the `summary`, or on a button with `aria-expanded` | Collapsible sections with the shared chevron |
| Badge | `createBadge()` | `.lssw-summary-badge` | A count or state beside a heading |

- **SHOULD** use a shared component when a pattern matches one, instead of copying its border, colour, chevron or focus ring. Override only placement, size and spacing in the module.
- **SHOULD** add a component to `02-ui.js`, with this table updated, once a second module needs the same pattern.

## Theme and states

- **SHOULD** derive project styling from the game's effective theme, including native Light, Dark and Automatic modes. Verify a live theme transition where supported. Explicit game modes retain precedence over OS preferences.
- **SHOULD** validate the actual foreground, background, border and state combinations specified in [ACCESSIBILITY.md](ACCESSIBILITY.md), including content over tinted surfaces. Give selection, warning and availability cues a visible non-color signal where they convey meaning.
- **SHOULD** provide distinguishable focus and applicable hover, pressed, selected and disabled states. Pending, error and empty states must communicate the relevant meaning through text where applicable.
- **SHOULD** keep elevation and color accents functional. Use stable geometry between states and reserve high emphasis for a primary action or decision-critical status.
- **MAY** add a new semantic state token where an existing role cannot represent the state clearly across both themes.

## Type, spacing and motion

- **SHOULD** keep text and essential controls readable under resizing and reflow. Where an item is shortened, retain a keyboard- and pointer-accessible way to obtain its full value.
- **SHOULD** inherit existing game typography and use relative text sizing. Align comparable numbers, keep units with values where practical, and use tabular figures for ticking counters or numeric comparisons when supported.
- **SHOULD** shrink decorative spacing before shrinking data text or interactive targets. Keep visible hierarchy through headings, alignment and grouping at each supported density.
- **SHOULD** respect `prefers-reduced-motion` for project-added animation. Keep state changes and focus feedback immediate and understandable when animation is disabled.
- **SHOULD** limit transitions to explicit properties and avoid animating layout for frequent updates.
- **MAY** use motion for spatial orientation or feedback when it preserves input responsiveness and meets the accessibility rules.

[Source mappings and rationale](REFERENCES.md)
