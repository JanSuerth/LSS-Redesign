# Components

Since v2 these are recommendations. The hard rules live in [RULES.md](RULES.md).

Each pattern inherits the [accessibility rules](ACCESSIBILITY.md), [design tokens](DESIGN-SYSTEM.md), and native integration rules in the [UI/UX guidelines](UI-UX-GUIDELINES.md). Build buttons, disclosures and badges from the [shared components](DESIGN-SYSTEM.md#shared-components).

## Tables and vehicle selection

- **SHOULD** preserve native vehicle form controls, values, names, selection, and event handlers. For new tabular views use a semantic table with a visible title or caption and programmatically associated row or column headers. Keep individual row actions keyboard-operable and identify their row context when the action label alone is ambiguous.
- **SHOULD** expose the active sort column and direction when sorting is available. Use a named button in a project-owned sortable column header and apply `aria-sort` to the currently sorted header. Verify keyboard sort and behavior for equal or missing values. If selectable, expose each row's selection state and make the scope of any select-all control explicit.
- **SHOULD** align comparable numeric values at the inline end, show units in headers when shared, and keep sort, filter and selection controls close to their data. Use compact rows with clear headings and adequate control targets.
- **MAY** add a local scroll region or sticky header for wide or long tables when it improves comparison and keeps headers, controls and focused items reachable. Use an ARIA grid only when the task needs the grid interaction model and the complete keyboard model is implemented and tested.

## Lists, mission cards and live rows

- **SHOULD** maintain the relationship between each mission's title, status, counts, requirements and actions. Use list semantics for project-owned sequential collections, with headings or native links where useful. Keep interactive children independently usable and avoid nested interactive controls.
- **SHOULD** preserve the native countdown and live counter elements and their update behavior. Adding status labels, card styles or a requirements disclosure must preserve native actions and the relation between a count and its source.
- **SHOULD** use a consistent per-row order, put the most useful comparison fields first, and keep frequently used actions in stable positions when data changes.
- **MAY** collapse secondary detail with a named disclosure or, where supported, page large collections. Preserve the relevant selected item and give users a clear path to the remaining data.

## Filters, search and tabs

- **SHOULD** expose a visible label and an accessible name for project-owned inputs. Show which filters are active and reflect their state programmatically. Use toggle state for independent filter buttons and a single-choice control for mutually exclusive values. Use tabs for distinct panels. Keep result count, filter state and native live counters synchronized with the data each represents.
- **SHOULD** let players remove project-added filters and recover from no matching results without losing unrelated preferences or input. Preserve focus during applying, clearing and refreshing. Verify clear, no-match, delayed-result and repeated-input paths when applicable.
- **SHOULD** keep overview tabs operable with Tab and directional arrows, preserve the existing Home and End behavior, and expose selection and the controlled panel. Verify focus transfer when leaving the tab layout. A manually activated tab responds to Enter and Space.
- **SHOULD** put frequent filters in view and group advanced filters. Show applied values without requiring users to reopen a panel. For remote or expensive searches, coalesce input and discard outdated responses when applicable.
- **MAY** provide a local shortcut or optional preset when ordinary controls remain available and shortcuts meet WCAG 2.1.4.

## Dialogs, disclosures and mission frames

- **SHOULD** keep a project-owned modal named, with initial focus inside, Tab and Shift+Tab confined to the active modal, an operable close control, and Escape support. Make background content inert while the modal is active. Return focus to the opener or a logical next control if the opener is unavailable or the completed task moves the user onward.
- **SHOULD** keep native mission frame close and alarm controls within reach. Test the frame open and during resize, keeping focus visible under sticky headers. Preserve host and frame behavior and avoid a second focus trap around a native dialog.
- **SHOULD** use an accessible expanded state for project-owned disclosures. Keep hidden content out of the tab sequence and return focus to the trigger if collapsing would hide the focused element.
- **SHOULD** use inline disclosure for optional information. Use modals when the user must resolve a decision before safely continuing. Give destructive confirmations action-specific labels and favor initial focus on the safe choice.
- **MAY** use native `<dialog>` or the existing integration pattern when it provides the required semantics and works in the owning document and supported contexts.

## Actions, forms and feedback

- **SHOULD** use buttons for actions and links for navigation. Preserve native form submission behavior when adding layout controls and specify `type="button"` for non-submit buttons within forms. Require explicit confirmation for project-owned irreversible actions, and confirmation or reliable undo for reversible destructive actions.
- **SHOULD** retain valid input on a recoverable failure, associate field errors with their controls and explain the corrective action. For a failed submission with multiple errors, provide a discoverable summary with links to the affected fields. Put focus on the summary or the first invalid field according to the form pattern.
- **SHOULD** prevent duplicate execution of pending project-owned mutations. Keep the action label and expose pending, success or failure where feedback is needed. Preserve native validation and enablement rules.
- **SHOULD** show labels and constraints before the user commits. Keep secondary text brief and place feedback near the affected control. Use native form behavior for input, paste and activation.
- **MAY** add nonblocking feedback or undo for reversible project-owned settings when the result is clear and recovery remains available.

[Source mappings and rationale](REFERENCES.md)
