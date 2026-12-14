# Mission window design

This is the working design for [SimModus #156](https://github.com/JanSuerth/LSS-Redesign/issues/156). It records planning decisions, not a release inventory. The linked issues track implementation and outstanding questions. Segment numbers stay stable when a player changes the order.

## Segment index

| Segment | In-game term | Decision status | Studies |
| --- | --- | --- | --- |
| [01 · Mission information](https://github.com/JanSuerth/LSS-Redesign/issues/223) | Einsatzinformationen | Direction agreed | [personal-vor-ort](studies/personal-vor-ort.png) |
| [02 · Mission help](https://github.com/JanSuerth/LSS-Redesign/issues/224) | Einsatzhilfe | Direction agreed | [einsatzhilfe-vergleich](studies/einsatzhilfe-vergleich.png) · [fahrzeuganforderungen](studies/fahrzeuganforderungen.png) |
| [03 · Generation prerequisites](https://github.com/JanSuerth/LSS-Redesign/issues/222) | Voraussetzungen | Direction agreed | [voraussetzungen](studies/voraussetzungen.png) |
| [04 · Missing requirements](https://github.com/JanSuerth/LSS-Redesign/issues/225) | Fehlende Anforderungen | Direction agreed | [nachforderungen](studies/nachforderungen.png) |
| [05 · Dispatch rules (AAO)](https://github.com/JanSuerth/LSS-Redesign/issues/226) | AAO | Direction agreed | [aao-vergleich](studies/aao-vergleich.png) |
| [06 · Available vehicles](https://github.com/JanSuerth/LSS-Redesign/issues/227) | Verfügbare Fahrzeuge | Direction agreed | [fahrzeugliste](studies/fahrzeugliste.png) |
| [07 · Assigned vehicles](https://github.com/JanSuerth/LSS-Redesign/issues/228) | Alarmierte Fahrzeuge | Direction agreed | [im-einsatz](studies/im-einsatz.png) |
| [08 · Selected vehicles](https://github.com/JanSuerth/LSS-Redesign/issues/229) | Fahrzeugauswahl | Partly decided | [Docking](studies/auswahl-ziehen.png) · [A–D](studies/auswahl-vergleich.png) · [auswahl](studies/auswahl.png) · [fahrzeugliste](studies/fahrzeugliste.png) |
| [09 · Patients](https://github.com/JanSuerth/LSS-Redesign/issues/230) | Patienten | Partly decided | [patienten](studies/patienten.png) |
| [09b · People requiring care](https://github.com/JanSuerth/LSS-Redesign/issues/244) | Zu betreuende Personen | Direction agreed | — |
| [10 · Prisoners](https://github.com/JanSuerth/LSS-Redesign/issues/231) | Gefangene | Partly decided | [gefangene](studies/gefangene.png) |
| [11 · Mission log and replies](https://github.com/JanSuerth/LSS-Redesign/issues/232) | Rückmeldungen | Partly decided | [Templates A–C](studies/textvorlagen-vergleich.png) · [A–C](studies/rueckmeldungen-vergleich.png) · [rueckmeldungen](studies/rueckmeldungen.png) |
| [12 · Mission actions](https://github.com/JanSuerth/LSS-Redesign/issues/233) | Einsatzaktionen | Direction agreed | [Shortcuts](studies/schnellzugriff-vergleich.png) · [A–C](studies/aktionen-vergleich.png) · [aktionen](studies/aktionen.png) |
| [13 · Combined dispatch bar](https://github.com/JanSuerth/LSS-Redesign/issues/234) | Alarmierungsleiste | Direction agreed | [A–C](studies/alarmierungsleiste-vergleich.png) · [alarmierung](studies/alarmierung.png) · [werkzeugleiste](studies/werkzeugleiste.png) · [einsatzfenster](studies/einsatzfenster.png) |

## Reading the studies

Each section links to a preview and a standalone HTML file. On GitHub, use **Download raw file** on the HTML page, then open the saved file in a browser. The studies are in German and use synthetic data without a game connection. The eighteen interactive comparisons preserve the alternatives considered. The eight static discussion sketches illustrate possible groupings. The decisions below take precedence over earlier graphics.

For example, the original toolbar study allowed detached actions. The agreed dispatch bar moves as one unit. The original personnel mockup used a large block. The agreed design uses a compact row. The vehicle mockup predates the full-height square status option.

## Layout and interaction

Use extended desktop docking (C) throughout the mission window. In layout editing mode, players can dock and resize multiple panels side by side or above one another within a single tab. Support full-width docking below the header and above the footer for eligible panels. For example, the vehicle selection can stay inside Vehicles or remain visible across tab changes when docked outside it.

During layout editing, dragging a panel previews its final position and size. Drop at a panel’s left, right, top or bottom edge to split the space. Drop in the center to group panels as tabs, or onto an existing tab to place the panel inside it. Dock at a window edge to span the available width or height.

Allow at most two levels of tabs, counting the outer group as level one. For example, the Vehicles tab can contain a second group for AAO and Mission help while the vehicle list remains visible. Do not offer drops that would create a third tab level. Side-by-side and vertical splits do not count as tab levels.

**Tab management** — In layout editing mode, players can create, name, rename, delete and drag tabs into a new order. They can choose each tab’s icon, arrange tab groups horizontally or vertically and place the tab bar on any of the four sides. Keep configured tabs visible and selectable even when all their panels are empty.

**Stable layout** — Missing or returning mission data must never hide, collapse, resize or move a configured panel or redistribute its space. Show the localized panel name with “N/A” in place of missing content, for example “Patienten N/A”. Restore live content in the same space when it becomes available.

When switching missions, keep the last active tab even if it is empty. Open the first visible tab in the group’s configured order only if the previous tab no longer exists in the current layout. This applies to every layout, including SimModus. Do not switch tabs automatically when mission data changes.

Offer icons only (A), labels only (B), icons and labels (C) or individual settings per tab (D). The bundled SimModus layout uses D with the v1 presentation. Show icons and labels at window widths of 1200 px and above. Below 1200 px, show icons with tooltips and keep accessible names. Use the v1 people icon for the combined “Personen” tab.

Support live tab indicators for open radio requests, patient counts and unread mission replies. The v1 log badge counted all replies. Verify unread tracking separately.

**Panel sizing** — Players choose width and height independently for each panel. Each dimension can use a percentage of available space, a fixed pixel value or automatic sizing. Measure automatic dimensions only in layout editing mode using synthetic sample content. Save each dimension’s mode, explicit or measured value and optional maximum with the layout. During play, keep the saved dimensions as mission data changes. Scroll overflowing content inside the panel and keep the same space for an empty panel showing “N/A”.

**Window resizing** — When the mission window changes size, redistribute the available space among proportional dimensions according to their saved shares, respecting minimums and maximums. Fixed and automatically measured dimensions retain their saved sizes. Allow the mission window to scroll on an axis only when the layout cannot fit without violating these constraints. Resizing the window leaves the saved layout unchanged.

**Multiple placements** — Allow multiple placements of selected information panels within a mission layout, including Mission information (#223), Mission help (#224) and Missing requirements (#225). All views use the same live mission data. Panels with interactive game actions, including the vehicle list (#227), AAO (#226) and combined dispatch bar (#234), can appear only once per layout. Never duplicate native controls.

Duplicating an information panel copies its current settings once. From then on, each instance has independent settings, including display style, field order and visibility. Changes to one instance leave all others unchanged. All instances continue to show the same live mission data. Preserve each instance’s settings when saving a layout or restoring a backup.

Only layout editing allows players to drag dividers, enter percentages or pixel values directly, or double-click a divider to split the space equally between adjacent areas. Respect panel minimum sizes and player-defined maximums. Show scrollbars automatically when content overflows.

[Compare three layout systems](studies/layoutsysteme.html) · [Preview](studies/layoutsysteme.png) · [Prototype issue #236](https://github.com/JanSuerth/LSS-Redesign/issues/236)

The study compares desktop docking (A), a free grid (B) and extended docking with several panels inside a tab (C). Move the vehicle selection to the highlighted targets by dragging or choosing a destination. Switch tabs to compare which panels remain visible. Save and Cancel affect only the current preview. The study starts in editing mode and limits movement to example positions.

Players arrange mission panels as they do on the desktop. A skin change preserves the layout, enabled features and current selection. Each feature owns its behavior and settings. Skins control its appearance through shared components and tokens in light and dark mode.

Players must be able to recreate the v1 SimModus arrangement with v2 panels. Check every new panel against this layout. A tab must accommodate multiple panels together. Keep the mission column on the left and tabs for assigned vehicles, vehicles, “Personen”, actions and log on the right. In Vehicles, keep the combined dispatch bar above the scrollable AAO, selection, outstanding needs, filters and vehicle list. Verify that changing tabs preserves the selection.

The bundled SimModus layout groups Patients (#230), People requiring care (#244) and Prisoners (#231) in that order in the “Personen” tab. Keep the tab and all three panels in place even when all are empty. Show the localized panel name with “N/A” for each empty panel, for example “Patienten N/A”. Preserve each panel’s saved position so players can move them independently.

[Compare three layout editors](studies/layout-editor.html) · [Preview](studies/layout-editor.png) · [Editor issue #242](https://github.com/JanSuerth/LSS-Redesign/issues/242)

The study compares a sidebar (A), controls on each panel with a settings popup (B) and a collapsible sidebar with panel controls (C). All three share the same synthetic draft. Try changing the selected vehicle view, adding a panel or duplicating Mission help. Save and Cancel affect only the preview.

Use the combined editor (C). In layout editing mode, a collapsible sidebar lists available panels and shows settings for the selected panel. A compact toolbar on each panel lets players move it, open its settings, duplicate it where allowed or remove it. Hide the sidebar and editing tools during play.

The editor sidebar opens on the right by default. Players can move it to the left, drag its edge to resize it and collapse or reopen it at any time while editing.

- **Segments** — Search or browse the panel library by category and drag panels into the layout. Mark single-use panels that are already placed. Show the instance count for repeatable panels. Hovering over an entry shows a small preview with synthetic content.
- **Properties** — Selecting a panel automatically opens its settings for appearance, size and content.
- **Layout** — Manage tabs, adjust general layout settings and reset the layout.

**Panel library** — Offer collapsible categories, search across categories, an “Available panels only” filter, a short description for each panel and labels for required features. Support dragging a panel or selecting it by click or tap to highlight valid docking targets. A second click or tap on a target places the panel.

- **Mission** — Mission information, mission help, generation prerequisites and missing requirements.
- **Dispatch** — AAO, available vehicles with filters, selected vehicles and the combined dispatch bar.
- **Assigned units** — Assigned vehicles as a group or separate panels for radio requests, units on scene and units en route.
- **People** — Patients, people requiring care and prisoners.
- **Communication** — Mission log and replies.
- **Actions** — Mission actions and the shortcut bar.

[Compare editor positions on the desktop](studies/editor-positionen.html) · [Preview](studies/editor-positionen.png)

The synthetic desktop compares the docked sidebar (A), a floating tool window beside the mission (B) and one over the mission (C). Move, resize, minimize and redock the editor. The study simulates both windows on one page. Cross-frame behavior remains unverified.

**Open proposal** — Allow players to undock the editor sidebar into a movable tool window with the same three sections. In the overview, the surrounding page could host the editor beside or over the mission frame. In a standalone mission tab, keep it inside the browser viewport. Verify cross-frame docking and keyboard focus before implementation.

Every mission opens with layout editing off. Moving, resizing, docking and rearranging tabs are available only while editing. Hide handles and drop targets during play. Switching tabs and using game controls remain available. Place a fixed pencil button in the mission header immediately beside Close, independent of the configurable shortcut bar. Give it the localized tooltip and accessible name “Edit layout” (“Layout bearbeiten”).

Preview layout changes before saving. While editing, show Save, Cancel, Undo (Ctrl+Z) and Redo (Ctrl+Y). Keep layout shortcuts scoped to the editor and preserve native text editing in input fields. Save commits the layout. Cancel restores the previous layout. Both exit editing. Every new mission starts in play mode.

In layout editing mode, players can reorder the information fields within each configurable panel. Save field order and visibility independently for each panel in each mission layout. Preserve positions when a field is hidden or unavailable, and apply the chosen order within visible and collapsed content. For each field in mission information, mission help and generation prerequisites, players can choose always visible, initially collapsed or hidden. During layout editing, include hidden fields so players can restore them. During play, let players expand details without changing their saved preferences. Omit unavailable values.

Plan First Responder, vehicle suggestions and clearing the selection separately. Each can be enabled on its own. Switching skins must never invoke an action. Save dispatch bar placement with the mission layout. Keep each general action available only once in the dispatch bar. All five suggestion actions in Patients (#230) and People requiring care (#244) require the shared “Ressourcen-Vorschlag” feature (#240). When it is off, none of these actions is available, even in SimModus. When it is on, each action follows its layout setting.

Mission layouts have their own named presets, reset and backup state per game edition. Restoring one must leave the overview desktop unchanged. Preserve slots for panels that a mission lacks. Allow a player to return to the saved arrangement after cancelling an edit. Keep the existing game controls accessible when a panel cannot be mounted.

## Fixed header

Before a scheduled mission starts, use the v1 SimModus header arrangement. Show the start time, the live countdown to the start and the duration when available in place of the progress bar and remaining work time. Once the mission starts, switch to the regular progress bar and remaining time.

Keep the native mission progress bar in the fixed header. As in v1 SimModus, always show the native countdown immediately to the right of the bar whenever the game provides it. No hover or focus is required. Hide the time label and value when no countdown is available. Its fill represents work remaining and shrinks as work is completed. When 75% remains, the bar is three quarters full. Any percentage label and screen reader announcement for this bar should describe the same remaining work. Check the existing completed-work conversion in the v2 mission model and accessibility labels during implementation.

Still open are the precise position of navigation controls and when to display a numeric percentage. No embedded mission map is planned.

## 01 · Mission information

[Issue #223](https://github.com/JanSuerth/LSS-Redesign/issues/223) · Einsatzinformationen

Group the mission address, creator and creation time in the movable mission information panel, including for alliance missions. Players choose the position of these details by arranging the panel. Keep all three out of the fixed header. Place the native personnel counts by service below these details in one compact row with small coloured numbers and readable labels. Omit a separate heading and border.

Show average credits, mission category (“Einsatzart”) and generation source (“Generiert von”) here as separate fields. Keep the generation source distinct from the player who created the mission. Verify the native fields and availability per edition.

[personal-vor-ort preview](studies/personal-vor-ort.png) · [HTML](studies/personal-vor-ort.html)

## 02 · Mission help

[Issue #224](https://github.com/JanSuerth/LSS-Redesign/issues/224) · Einsatzhilfe

Keep response requirements and mission type details together in one movable panel. Include vehicles and personnel needed at the scene, probabilities, patient and prisoner information, water needs, possible mission expansions and follow-up missions where available. Keep the native help link accessible. Live missing resources belong to a separate panel.

Group water and foam concentrate together under “Wasser und Schaummittel”, with a separate quantity for each. Include breathing apparatus wearers (“Atemschutzgeräteträger”) under personnel requirements.

Treat mission expansions and follow-up missions as two independently configurable groups. Each mission name links to its native help page. In A, list names inline with separators. In B and C, show one mission per row and include its probability only when reliably available for that mission. The current v2 model stores only the linked mission type IDs for these groups.

### Vehicle and personnel requirements

One shared setting per mission layout controls the view for both vehicle and personnel requirements. Changing it updates both together.

- A — Compact list with quantities, short vehicle or personnel labels and conditional probabilities where available.
- B — Table with vehicle type or personnel category, quantity and probability where available.
- C — Compare requirements with vehicles and personnel on scene and en route, showing the outstanding need. Treat unavailable counts as unknown.

In B and C, use a shared column grid across the vehicle and personnel sections. Align each heading with its values and use identical column widths across both sections. Right-align numeric values with tabular digits. Check that long labels, differing counts and narrow panels keep corresponding columns aligned. In C, this includes required quantity, probability, on scene, en route and status.

Show patient and prisoner details compactly in A and as one label and value per row in both B and C.

In C, mark a requirement with probability below 100% as missing only when the game explicitly confirms it for the current mission. Until then, show it as unconfirmed even if no matching vehicle is present or en route. For example, a 30% chance of needing a rescue vehicle does not establish a shortage.

[einsatzhilfe-vergleich preview](studies/einsatzhilfe-vergleich.png) · [HTML](studies/einsatzhilfe-vergleich.html)

[fahrzeuganforderungen preview](studies/fahrzeuganforderungen.png) · [HTML](studies/fahrzeuganforderungen.html)

## 03 · Generation prerequisites

[Issue #222](https://github.com/JanSuerth/LSS-Redesign/issues/222) · Voraussetzungen

Provide a separate movable panel for the conditions required for this mission type to be generated. Show required stations, station extensions and vehicles where the game specifies them as generation conditions. Keep these separate from dispatch requirements and live missing resources. Verify the source for each condition. Keep the generation source in mission information. Offer only A (compact inline list with counts) and B (one prerequisite and required count per table row). Store this choice per layout independently of mission help. The mission has already been generated, so omit inventory comparisons.

[voraussetzungen preview](studies/voraussetzungen.png) · [HTML](studies/voraussetzungen.html)

## 04 · Missing requirements

[Issue #225](https://github.com/JanSuerth/LSS-Redesign/issues/225) · Fehlende Anforderungen

Players choose how to display outstanding requirements per mission layout.

- A — Native game message styled with the selected skin.
- B — Compact list grouped by requirement with quantities.
- C — Table with the original requested amount, coverage from selected vehicles and estimated remaining need. Update the preview as selection changes. Preserve the actual game request until the game updates it. Show unknown coverage when crew or qualification data is unreliable.

Keep the panel at its configured size and position when there are no outstanding requirements. Show “Fehlende Anforderungen N/A” in German and restore requests in place when they return.

[nachforderungen preview](studies/nachforderungen.png) · [HTML](studies/nachforderungen.html)

## 05 · Dispatch rules (AAO)

[Issue #226](https://github.com/JanSuerth/LSS-Redesign/issues/226) · AAO

Players choose the AAO presentation per layout. The bundled “SimModus” layout defaults to B and players can change it independently of the skin.

- A — Preserve the game’s AAO arrangement and apply the selected skin.
- B — Compact v1-style AAO with one visible row and an option to expand it.
- C — Configurable column count and categories shown as tabs or groups.

In all three views, players can configure each of the following independently in layout editing mode. Save these choices per layout.

- “Passend” filter for fully available AAO entries.
- Categories defined by the player in the game.
- Search by AAO name.
- Availability indicators.
- Display of existing keyboard shortcuts.
- Control to collapse and expand the entire AAO panel during play, independently of the extra rows in compact view.

[aao-vergleich preview](studies/aao-vergleich.png) · [HTML](studies/aao-vergleich.html)

## 06 · Available vehicles

[Issue #227](https://github.com/JanSuerth/LSS-Redesign/issues/227) · Verfügbare Fahrzeuge

Offer A (game-like), B (compact v1-style) and C (extended) per mission layout. The bundled “SimModus” layout starts with B and the square SimDispatcher FMS status display. Let players choose visible columns and their order in all three views. Keep native vehicle selection accessible in every view.

Make the FMS status display a separate layout option across all three views. For “Kompakt”, use the game’s own FMS status element and native styling. The alternative is a SimDispatcher-style square with the status digit centered. The square fills the entire row height without inset or rounded corners. Its width equals the actual row height. Keep the native status value and verify alignment at different row heights.

Keep the vehicle filters and the available vehicle list together in one panel. Moving, docking or grouping the panel in a tab always moves both together. The position of the filters within the panel remains open.

In layout editing mode, players choose which filters to show independently for each mission layout. Offer all seven options.

- Native vehicle categories
- Text search by vehicle name, type or station
- Vehicles matching outstanding requests
- Selected vehicles only
- Available vehicles only
- Organisation (fire, EMS, police and others)
- Distance and travel time

### Arrival forecast

Offer the same optional forecast in panels 6 and 7. For available vehicles assume dispatch now and use the game’s estimated travel time. For vehicles en route use the remaining travel time. Save separate switches for scheduled and running missions per layout. Keep the travel time itself independent of these switches.

Before a scheduled start, indicate whether the vehicle should arrive by the start or later. Once the mission is running, compare the travel time with the live mission countdown. Use a fixed 30-second margin for “Knapp” with no threshold setting.

| Time left at estimated arrival | Running mission forecast |
| --- | --- |
| More than 30 seconds | Before the estimated end |
| 0 through 30 seconds | Knapp |
| Less than zero | After the estimated end |

Recalculate when either time changes. Hide the estimate if either time is missing or unreliable. A distance alone is insufficient. Never change selection or dispatch based on the forecast.

[fahrzeugliste preview](studies/fahrzeugliste.png) · [HTML](studies/fahrzeugliste.html)

## 07 · Assigned vehicles

[Issue #228](https://github.com/JanSuerth/LSS-Redesign/issues/228) · Alarmierte Fahrzeuge

Players can place three groups independently or combine them into one view per mission layout. The groups are open radio requests (FMS 5), vehicles on scene and vehicles en route. In layout editing mode, players can arrange the three groups in any order, including within a single tab. Save the group order per layout independently of column order. Preserve each group’s position when it becomes empty and later receives vehicles again. The v1 SimModus order is one supported arrangement. In the combined view, show each vehicle once. While a radio request is open, show the vehicle in the requests group. When the request clears, use its current game status to place it.

Each mission layout has one shared column configuration for all three groups. Changing column visibility or order applies to all three, even when placed separately. Reordering the groups leaves their columns unchanged.

Players choose per layout whether a new radio request (FMS 5) automatically expands the collapsed requests group. With the option off, the group stays collapsed. Refreshing an existing request must respect a manual collapse.

Offer individual recall and bulk recall for all vehicles, vehicles en route or vehicles on scene only where the game provides the corresponding native action. Players can enable or disable the extra confirmation for bulk recalls. When enabled, ask before execution and name the affected group. Preserve native confirmations in either setting and avoid duplicate prompts. Cancelling leaves all assignments unchanged. For individual recall, add no LSSR prompt and preserve any native confirmation. Never emulate bulk recall by triggering multiple individual actions.

Use the [shared arrival forecast](#arrival-forecast) for vehicles en route, based on their remaining travel time.

For all three groups, offer A (game-like), B (compact) and C (extended). Choose the FMS display independently of the row view. Use either the native game status or the SimDispatcher square that fills the row height and centers the status digit. The bundled SimModus layout defaults to B with the SimDispatcher square.

**Open** — Verify which columns the game can supply and finalize the field list.

[im-einsatz preview](studies/im-einsatz.png) · [HTML](studies/im-einsatz.html)

## 08 · Selected vehicles

[Issue #229](https://github.com/JanSuerth/LSS-Redesign/issues/229) · Fahrzeugauswahl

Players choose A (removable chips), B (compact vehicle rows), C (extended table) or D (expandable groups by vehicle type) per layout. The bundled SimModus layout defaults to B. Keep individual removal available in all four views. Manual selection, AAO and optional features share the native checkboxes and count.

**Placement** — In layout editing mode, players choose and save one of three positions per layout. The bundled SimModus layout follows v1 with the selection in the Vehicles tab directly below the AAO and above outstanding needs, filters and the vehicle list. The other positions span the full window width directly below the header or directly above the footer. Preserve the current selection when moving the panel and keep the footer accessible with a long selection.

**Proposed interaction** — During play, let players drag a vehicle from panel 6 onto the selection, including an empty selection. A valid drop selects one vehicle through its native checkbox and never dispatches. Recheck availability on drop. Ignore cancelled drops, disabled vehicles and vehicles already selected. Keep ordinary selection, keyboard access and touch scrolling available. Disable vehicle dragging during layout editing.

**Danach fehlt** — Players can show the estimated remaining requirements below the current selection in any view. Save this option per layout and enable it by default in the bundled SimModus layout. Use the same estimate as panel 4, view C, even when panel 4 is hidden or uses another view. Update the estimate on selection changes, keep uncertain coverage marked as unknown and preserve the original game request.

The first comparison illustrates the four views inside Vehicles. The second study tests dragging a vehicle onto the selection. In the study, use “Layout bearbeiten” to compare a full-width row above the footer, a row below the header and placement inside Vehicles. Save applies only for the current session.

[Drag and docking preview](studies/auswahl-ziehen.png) · [Interactive HTML](studies/auswahl-ziehen.html)

[Selection comparison preview](studies/auswahl-vergleich.png) · [Interactive HTML](studies/auswahl-vergleich.html)

[auswahl preview](studies/auswahl.png) · [HTML](studies/auswahl.html)

[fahrzeugliste preview](studies/fahrzeugliste.png) · [HTML](studies/fahrzeugliste.html)

## 09 · Patients

[Issue #230](https://github.com/JanSuerth/LSS-Redesign/issues/230) · Patienten

Players place Patients and People requiring care (#244) independently in each layout. In SimModus, Patients appears first in “Personen”.

Players choose a patient view per layout. A uses the native presentation in the selected skin. B uses compact rows based on v1 SimModus and is the default in the bundled SimModus layout. C offers a configurable table with treatment progress, required rescue vehicles and transport status where the game provides these values.

Each layout stores a grouping mode (individual, grouped or automatic) and a configurable patient count threshold. Automatic mode shows individual patients below the threshold and groups them at or above it. The bundled SimModus layout defaults to automatic grouping from 31 patients. Group patients by treatment status and required rescue vehicles. Players can expand each group and switch between individual and grouped views at any time during a mission.

Players can search by patient name, required rescue vehicle type or treatment status. While a search term is present, show matching patients individually. Clearing the search restores the previous grouping. Save search visibility per layout. A keeps the field visible, B lets players expand it with a magnifying glass button and C hides it. The bundled SimModus layout defaults to A.

The patient summary shows counts for outstanding needs, stopped treatment, ongoing treatment and all patients, plus a color-coded bar showing the distribution across the three states. Selecting a status count filters the list to that group. Selecting it again clears the filter. Each layout can show the summary always, automatically from a configurable patient count or never. The summary threshold is independent of the grouping threshold. The bundled SimModus layout shows the summary automatically from 31 patients.

Players can reorder patient fields and set each to visible, collapsed or hidden per layout. In the bundled SimModus layout, show the patient name, treatment status, treatment progress, required rescue vehicles and transport status. Collapse additional patient details and the transport destination. Only show transport information when the game provides it.

For treatment progress, offer A (bar only), B (bar with percentage) and C (percentage only). Save the choice per layout. The bundled SimModus layout defaults to B.

Players can request vehicle suggestions for one patient, one patient group or all patients with outstanding needs. Each option can be enabled independently per layout. The bundled SimModus layout enables all three options by default. All three patient suggestions require “Ressourcen-Vorschlag” (#240) to be enabled. These actions reuse the dispatch bar’s suggestion logic and account for vehicles already selected. They only update the selection. Dispatch requires a separate player action.

Save the transport action per layout. A shows the transport status only. B takes the player to the corresponding radio request in Assigned vehicles (#228). C opens that request directly from the patient list and is the default in the bundled SimModus layout. For B and C, show only the status if the game does not uniquely link the patient to a request.

**Open** — Decide which treatment actions appear here. Keep general probabilities in mission help. Review zero, one and 16 patients, including access to the AAO (#100). Preserve native controls and live values.

[patienten preview](studies/patienten.png) · [HTML](studies/patienten.html)

## 09b · People requiring care

[Issue #244](https://github.com/JanSuerth/LSS-Redesign/issues/244) · Zu betreuende Personen

This panel has its own position even when no patients are present. Check missions with only people requiring care, only patients, both or neither.

Players choose the order and visibility of each item per layout. Include counts of affected people, responders on scene and everyone requiring care, plus required care units, fulfilled requirements and outstanding needs. Show care progress when the game provides it.

Offer three views per layout. A uses the native presentation in the selected skin. B shows the three counts above compact requirement bars with current and required values. C aligns the available counts in columns for required units, units on scene, units en route and missing units.

The bundled SimModus layout uses B and places this panel below Patients in “Personen”.

Players can request vehicle suggestions for one outstanding care requirement or all outstanding care requirements. Both actions require “Ressourcen-Vorschlag” (#240). Players can enable each action separately per layout. The bundled SimModus layout enables both options by default. Suggestions use the shared planner, account for vehicles already selected and never dispatch.

## 10 · Prisoners

[Issue #231](https://github.com/JanSuerth/LSS-Redesign/issues/231) · Gefangene

Players choose one of three prisoner views per layout. A uses the native presentation in the selected skin. B provides a compact summary. C presents available details in a table with configurable columns. Use only information the game provides.

The bundled SimModus layout defaults to B (compact) for Prisoners. This panel appears third in “Personen”.

**Open** — Identify native prisoner details and transport actions across supported editions. Review an example with multiple people. Keep possible counts in mission help separate from actual cases.

[gefangene preview](studies/gefangene.png) · [HTML](studies/gefangene.html)

## 11 · Mission log and replies

[Issue #232](https://github.com/JanSuerth/LSS-Redesign/issues/232) · Rückmeldungen

The mission log and native reply field move together as one panel. Players can place the field above or below the log and choose whether to show templates and other optional controls. Save these choices per layout. The bundled SimModus layout places the field below the log, as in v1.

Players choose a log view per layout. A uses the native presentation in the selected skin. B shows compact message blocks and is the default in the bundled SimModus layout. C uses chat bubbles with the player’s own messages on the right and other players’ messages on the left.

All layouts use the same keyboard controls in the reply field. Enter sends the message and Shift + Enter inserts a line break. Do not offer alternative send modes. Keep the send button available and its label unchanged (“Senden” in German), even when alliance chat is enabled.

[Reply templates (#245)](https://github.com/JanSuerth/LSS-Redesign/issues/245) · [Compare template controls](studies/textvorlagen-vergleich.html) · [Preview](studies/textvorlagen-vergleich.png)

The study compares a dropdown, an expandable menu with live previews and a shortcut bar above or below the field. Switch between two synthetic missions to see how values change. Each view keeps its own editable draft. Sending only updates the study.

Reply templates are an optional feature in the mission log (#232). Players create named templates in one library shared across layouts. Each layout controls how and where templates appear. Selecting a template fills its placeholders with current mission data and inserts an editable draft into the native reply field. Only a separate player action sends the reply.

Players choose a template control per layout. A is a dropdown beside the reply field. B is an expandable menu showing each template’s name, original text and live preview. C is a shortcut bar above or below the field. Players can mark templates as favorites for quick access in C. The bundled SimModus layout defaults to B when templates are enabled.

Manage templates and favorites exclusively in Settings under “Textvorlagen”. The mission window offers template selection and insertion without an editor or a shortcut to template management. Editing an inserted draft leaves the saved template unchanged.

In Settings, players can browse a library of bundled templates and copy individual entries into their own collection. Translate the bundled message text for each supported game language while keeping the English placeholder names unchanged.

Use the same English placeholder names across all supported game editions and interface languages. Localize the descriptions and displayed values. Use `{my_vehicles_en_route}` for the player’s own vehicles on their way to the mission. Verify the same template in German, English and Dutch, including missions where a value is unavailable.

| Placeholder | Value |
| --- | --- |
| `{mission}` | Mission name |
| `{address}` | Mission address |
| `{progress}` | Mission progress |
| `{missing}` | Outstanding requirements |
| `{remaining}` | Remaining duration |
| `{patients}` | Patient count |
| `{my_vehicles_en_route}` | Own vehicles en route |
| `{arrival}` | Latest available ETA of own vehicles en route, as in v1 |

Proposed additions use the same naming convention.

| Placeholder | Value |
| --- | --- |
| `{my_vehicles_on_scene}` | Own vehicles on scene |
| `{my_vehicles_total}` | All own vehicles assigned to the mission |
| `{first_arrival}` | Earliest available ETA of own vehicles en route |
| `{last_arrival}` | Explicit name for the same value as `{arrival}` |
| `{patients_with_open_needs}` | Number of patients with outstanding needs |
| `{prisoners}` | Prisoner count |
| `{affected_people}` | Number of affected people |

**Verification** — Preserve the native reply field, draft and handlers across tab changes. Confirm that editing a layout never submits a reply.

[Compare three log views](studies/rueckmeldungen-vergleich.html) · [Preview](studies/rueckmeldungen-vergleich.png)

The study compares a game-style list, compact messages and chat bubbles. Change the field position, timestamps, highlighting, reply buttons and sort order across all three views. Sending a sample reply updates only the local preview.

[rueckmeldungen preview](studies/rueckmeldungen.png) · [HTML](studies/rueckmeldungen.html)

## 12 · Mission actions

[Issue #233](https://github.com/JanSuerth/LSS-Redesign/issues/233) · Einsatzaktionen

Players choose per layout which actions appear in the central overview, including actions also available in other panels. The bundled SimModus layout includes the full v1 Actions overview by default. Each shortcut uses the same underlying action and availability rules as its original control. Preserve native confirmations and keep the combined dispatch bar intact.

Players choose a view per layout. A groups compact buttons with icons and labels by category. B lists each action with its icon, name, description, current status and action button. C displays individually arranged tiles. The bundled SimModus layout defaults to B.

In all three views, players can reorder categories and actions in layout editing mode, expand or collapse categories, mark favorites and filter by favorites. They can show or hide the search field, search actions, hide unavailable actions or show them disabled, and choose whether to show completed actions. Save these preferences per layout.

**Quick access** — In layout editing mode, players can place a separate mission action shortcut bar in the header, in the footer or as a standalone panel. Save its position, selected actions and display style per layout. Players choose icons only, labels only or both. Changing favorites in the overview leaves the shortcut selection unchanged and vice versa. Keep the combined dispatch bar (#234) intact and independently positioned.

The bundled SimModus layout places four icon-only shortcuts with tooltips on the right of the header, for reloading the mission, opening mission help, sharing with the alliance and recalling all vehicles. Keep the paid “Finish now” action in the overview by default. Players can add it to the shortcut bar themselves.

**Verification** — Inventory the native controls available for owned and alliance missions. Verify unavailable actions stay unavailable. Verify that each activation triggers the action at most once.

[Compare shortcut positions](studies/schnellzugriff-vergleich.html) · [Preview](studies/schnellzugriff-vergleich.png)

The study places the same four shortcuts in the header, in the footer or in a separate panel in the mission column. Compare icons, labels or both. Gold highlights the shortcuts for comparison. The dispatch bar stays above the AAO.

[Compare mission action views](studies/aktionen-vergleich.html) · [Preview](studies/aktionen-vergleich.png)

Compare grouped buttons, a detailed list and tiles using the same six synthetic actions. Search, toggle favorites, filter by availability or completion, collapse groups and reorder categories or actions. Changes stay in the study.

[aktionen preview](studies/aktionen.png) · [HTML](studies/aktionen.html)

## 13 · Combined dispatch bar

[Issue #234](https://github.com/JanSuerth/LSS-Redesign/issues/234) · Alarmierungsleiste

Keep the native dispatch controls together with enabled First Responder, vehicle suggestion and clear-selection controls. Only the complete bar can move. Each feature retains its own settings. The SimModus reference places the bar above the AAO in Vehicles. Check footer docking as a second arrangement.

Players can reorder all buttons within the combined dispatch bar only while editing the layout. Save the order per layout. The bundled SimModus layout follows v1 with the selected vehicle count first, followed by resource suggestion, clear selection, dispatch, dispatch and next, dispatch and share with the alliance, then First Responder. Show only enabled features and available native actions.

Save the button style per layout. A shows icons with tooltips. B shows icons and full labels. C lets players choose an icon, text or both separately for each button. Give icon-only buttons tooltips and accessible names.

The bundled SimModus layout uses C. Show an icon and text for resource suggestion and dispatch, an icon with “FR” for First Responder, and icons only for clear selection, dispatch and next, and dispatch and share with the alliance.

In all three styles, wrap buttons automatically onto additional rows when space is limited. Keep their configured order and every available button visible, including in the footer.

**[Resource suggestions (#240)](https://github.com/JanSuerth/LSS-Redesign/issues/240)** — Save the resource suggestion mode per layout. A (“Ergänzen”) immediately adds vehicles for unmet requirements when the player requests a suggestion. C (“Vorschau”) shows the proposed additions and applies them only after confirmation. Cancelling leaves the selection unchanged. Both modes preserve all selected vehicles and count their contributions toward the requested needs. The bundled SimModus layout defaults to A. There is no replacement mode. Suggestions and clearing never dispatch.

**[Clear selection (#241)](https://github.com/JanSuerth/LSS-Redesign/issues/241)** — Clear all vehicles selected for the current mission, including manual, AAO and resource suggestion selections. Disable the button when the selection is empty. Save the behavior per layout. A clears immediately. B asks for confirmation before clearing. C clears immediately and offers Undo for five seconds. Undo restores only previously selected vehicles that are still available in the same mission. Neither clearing nor undoing dispatches vehicles. The bundled SimModus layout defaults to C.

**[First Responder (#239)](https://github.com/JanSuerth/LSS-Redesign/issues/239)** — Save the First Responder control style per layout. A shows separate buttons for dispatch and for dispatch with alliance sharing. B uses a split button with dispatch as the main action and dispatch with sharing in the dropdown. C shows one button for the action chosen by the player. The bundled SimModus layout defaults to A, as in v1. Keep vehicle types, dispatch behavior and the hotkey independent of the layout. Opening the dropdown never dispatches.

When First Responder finds an eligible vehicle, add it to the existing selection and dispatch the entire selection with one native action. This applies both with and without alliance sharing. Keep the existing behavior for no match and disabled controls.

[Compare dispatch button styles](studies/alarmierungsleiste-vergleich.html) · [Preview](studies/alarmierungsleiste-vergleich.png)

The study compares icons only, icons with full labels and a per-button mix using the same six actions and vehicle count. Adjust the available width to test wrapping. In C, choose an icon, text or both for each button. C starts with the agreed SimModus preset. The preview has no game connection and cannot dispatch.

[alarmierung preview](studies/alarmierung.png) · [HTML](studies/alarmierung.html)

[werkzeugleiste preview](studies/werkzeugleiste.png) · [HTML](studies/werkzeugleiste.html)

[einsatzfenster preview](studies/einsatzfenster.png) · [HTML](studies/einsatzfenster.html)

## Verification

Follow the [v2 rules](../RULES.md) and [test guide](../testing.md). Exercise standalone missions and same-origin frames with keyboard and touch, light and dark skins, and a narrow window. Use synthetic data. Report the edition and whether LSSM v4 was present.

- Compare a routine mission with 16 patients at 1280 × 900. Keep dispatch rules within reach without scrolling through patient cards ([#100](https://github.com/JanSuerth/LSS-Redesign/issues/100)).
- Keep native values, timers, form ownership and event handlers live. Verify one deliberate press triggers at most one dispatch. Reordering, filtering and changing skins must not dispatch.
- Exercise two saved layouts with different field orders and visibility. Switch tabs, change skins, load additional vehicles and confirm the current selection survives.
- Check cost on large missions. Scope observers and batch updates. Never infer missing data from unrelated mission variants.
