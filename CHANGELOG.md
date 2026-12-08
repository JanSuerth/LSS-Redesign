# Changelog

## Layout

### 1.16.0

- SimModus mission window: the mission card shows the mission type with its expansions, the average credits (with the factor of a running credits event), possible patients, optional vehicles with their chance, expansions and follow-up missions. The data comes from the game's mission type list, loads after the window is drawn and is kept for a day per game address (#131).
- SimModus mission window: the previous and next buttons show how many missions lie before and after this one, as the game's own buttons do, and the previous or next button is greyed out at 0.

### 1.15.1

- Sim mode mission window: the Suggest, Dispatch and other buttons in the Vehicles tab now sit at the right edge in wide windows too, so they no longer move with the length of the missing list. The spacer before them had lost its flex growth to the rule that keeps the buttons from shrinking.

### 1.15.0

- Mission list, SimModus layout: the head follows the mockup (#146). The mission types are tabs with their total (several can stay selected, as the game's filters allow), search, sorting and speed share a row below them, and the state and participation filters stay open in their own row. A footer counts the listed missions and their patients. All controls remain the game's own nodes and return to their places when the layout is switched off.

### 1.14.0

- Mission list: its layout and design are chosen apart (#146). Layout: Standard (the game's arrangement) or Custom (the framed head grid, search row, alliance actions menu and collapsible needs). Design: Standard (the game's look), Custom (LSS-Redesign's look, with the mission card switch) or SimModus (the SimDispatcher look of the mission window: rows with a state stripe, 6 px progress bars, tinted missing requirements, filled and muted filters). The arrangement now follows the Layout area and the look the Redesign area.
- Mission list: a SimModus layout (#146) shows each mission as one SimDispatcher row (state cell with the mission icon, name and address, patients, time and the Alarm link, a progress line along the bottom), grouped by state under headings with counts. The grouping and a compact one-line row are options. Missing requirements open below a row on hover or focus and close with Escape. New missions flash briefly. It works in the Standard, Custom and SimModus designs and keeps the game's sorting, filters and counters.

### 1.13.0

- SimModus mission window: the game's answer to a dispatch or another action (success or error, for example "<vehicle> wurde erfolgreich informiert") shows for a moment in a strip under the top bar, as wide as the window (#131). The game puts it in a message slot the window hides. Confirmations leave after five seconds, errors stay until closed. Without a message from the game nothing shows.
- Mission window: the layout choice has three values, Standard (the game's own arrangement), Custom (LSS-Redesign's arrangement with collapsible sections, panes and key details in the header) and Sim mode, and every layout takes every design (#143). The game's own arrangement in the Custom or Sim mode design only changes colours. The Custom layout works without the Redesign area, in the game's colours. Key details in the header and collapsible vehicle requirements belong to the Custom layout. Until a player chooses, the window keeps what it showed before.
- Mission window: the design is now a Redesign choice of its own ("Mission window design": Standard, Custom or Sim mode), apart from the Layout choice of the window (#131, #132). Standard is the game's own look (its colours, light and dark, and its font), Custom the layout's restyle, Sim mode the SimDispatcher look. Each window takes each design. The choice replaces the "Restyle mission windows" switch, which stays stored in step for the installer's mission start. Until a player chooses, each window keeps the look it had.
- SimModus mission window: the AAO bar shows one row with "N more" and keeps its place while the game works out which rules fit, so the vehicle list below no longer moves when the window opens. The tab counts turn until then; rules past the row keep their hotkeys (#140).
- SimModus mission window: the Vehicles tab's buttons (Suggest, Clear, Dispatch, First Responder) stay right-aligned in one row and no longer move with the “missing after selection” list, which shortens instead; in very narrow windows they take a row of their own at the right edge.
- SimModus mission window: after loading more vehicles, a second press on “Suggest” ticks the vehicles that now fit what is still missing; with nothing left to add, it takes the suggestion back as before (#131).

### 1.12.0

- Settings: the view separates three areas that players turn on separately (#132). Redesign covers colours, surfaces and effects of the game's elements, Layout covers changes that move or group elements, including the map layout with sidebar and the collapsible needs and patients in the mission list, which used to come with the restyled mission cards, and the choice of the SimModus mission window, and Features covers added functions such as First Responder and, in the SimModus window, the vehicle suggestion and reply templates, which can now be turned off. The map layout and the SimModus window now work without the redesign, and First Responder also runs in the unstyled mission window. Options that need another option say so. The Tampermonkey menu keeps Map layout, Restyle only and Original view as shortcuts. Stored view modes keep their meaning until an area is chosen, and settings files move to schema 2 with a migration for older files.

### 1.11.0

- Mission window: a new SimModus window, chosen in the view menu next to the standard window (#131). It draws its own window over the game's, which stays in the page unchanged with its live counters; each press acts through exactly one of the game's own controls. The mission data sits in a column on the left: picture, location, facts, requirements, response with or without siren, patients, care and the situation on scene. The top bar shows navigation, share, finish, progress, remaining time, creation time, state and number. Tabs hold the assigned vehicles (requests to speak first, arrival times, recall), the vehicles with the dispatch rules, a suggestion and First Responder, the patients, the actions and the log with “@” replies and named reply templates with variables, saved per game address. “Suggest” ticks free vehicles for the missing ones and never dispatches. A request to speak makes the Assigned tab blink. Below 1000 px the column folds into a rail with a drawer. Only one of the two windows runs at a time.

### 1.10.1

- First Responder: repeated presses of the button or hotkey before the game loads the next page no longer select and dispatch further vehicles. One press dispatches one vehicle.
- First Responder: like FirstResponderReloaded, it now also picks a matching vehicle whose row is hidden by the vehicle list's category tab or search. Before, such a mission was skipped to the next one.

### 1.10.0

- Settings: export the LSS-Redesign settings of the current game edition to a file and import them again (#126). Files carry their edition and a schema version; older files keep importing, unknown or invalid entries are skipped, and nothing changes before the player confirms.

### 1.9.2

- First Responder settings: list every vehicle type in the player's fleet, named from the LSS-Manager vehicle catalog of the edition. Before, only types with a custom vehicle class appeared (#120). Editions without a catalog show numbered types.
- View tab: settings, news and info use the full sidebar width. The former 40rem cap was only 400 px in the game, whose root font size is 10px (#124).
- Sidebar: the View tab is a blue "LSSR" mark in every language and at every width, with the tooltip "LSS-Redesign" (#124).

### 1.9.1

- The dispatch rules page lists each column's rules with a small gap, every rule and its menu toggle are 24 px targets, and rules without their own colour stay readable in dark mode. ([#110](https://github.com/JanSuerth/LSS-Redesign/issues/110))
- Alliance pages show their sub-navigation as one compact row of 32 px links, and member names and forum threads in tables are 24 px targets. ([#111](https://github.com/JanSuerth/LSS-Redesign/issues/111))
- The settings page has 24 px checkbox rows with larger boxes, smaller section headings, and a floating save button instead of a full-width coloured bar. ([#112](https://github.com/JanSuerth/LSS-Redesign/issues/112))
- Mission list: the collapsed "Open needs" toggle sits beside the progress bar, and patient needs ("1x Wir benötigen: NEF") are compact pills that share a line instead of full-width blocks. Opened, the needs take the full width again; needs the layout does not group keep their box below the bar. ([#21](https://github.com/JanSuerth/LSS-Redesign/issues/21))
- Sidebar: the unread dots on Chat and Radio are larger (8 px) and sit in room the tab keeps for them, beside the label instead of touching it. ([#21](https://github.com/JanSuerth/LSS-Redesign/issues/21))
- Mission window: the title is set in mixed case at up to 19 px instead of the game's 22 px capitals, so long names usually fit one line and the first screen keeps more room for needs, dispatch rules and vehicles. ([#22](https://github.com/JanSuerth/LSS-Redesign/issues/22))

### 1.9.0

- Police hostnames (for example polizei.leitstellenspiel.de, police.missionchief.com) use their main edition's vehicle types, crew roles and patient commander, so the requirements table shows a full preview there too. Preferences stay per address. ([#16](https://github.com/JanSuerth/LSS-Redesign/issues/16))
- Chat and mission replies: names and mission links use the link colour in both themes; in a message that mentions the player they stay white and mission links are underlined. ([#26](https://github.com/JanSuerth/LSS-Redesign/issues/26))
- Requirements table: a row whose vehicle type is unknown shows ? instead of – as its remaining count, with a tooltip. ([#17](https://github.com/JanSuerth/LSS-Redesign/issues/17))
- Mission list: the filter toggle is named by its visible label for screen readers and speech input. ([#13](https://github.com/JanSuerth/LSS-Redesign/issues/13))
- Mission window, dark mode: one family of surfaces. The page takes the soft surface instead of the game's #505050 grey, striped vehicle rows alternate with the box surface instead of grey and black, the reply field follows the field style instead of staying white, and red patient notices use the calm red state (the game's white on #e74c3c is 3.8:1). ([#23](https://github.com/JanSuerth/LSS-Redesign/issues/23))
- Open View as a right-aligned sidebar tab with the LSS-Redesign mark in the map layout. It splits into Settings, What's new (the changelog in place) and About (game links and versions). A setting keeps focus when the sidebar appears or disappears on resize. ([#82](https://github.com/JanSuerth/LSS-Redesign/issues/82))
- Mission window: **Clear selection** beside the picked-vehicle chips unticks every picked vehicle through the game's own checkboxes and never dispatches. The chips scroll in their own strip with more space above them. ([#83](https://github.com/JanSuerth/LSS-Redesign/issues/83), [#84](https://github.com/JanSuerth/LSS-Redesign/issues/84))

### 1.8.21

- Mission window: First Responder buttons in the dispatch bar (#85). The vehicle types, the dispatch mode (Alarmieren or Alarmieren und weiter) and an optional shortcut are chosen per game address under View. One press picks the first enabled, unchecked vehicle of an allowed type in the game's list order and presses the game's own dispatch button. The share button uses the game's share-and-continue button, is disabled when the mission cannot be shared and shows a check mark once it is shared. When the player is already involved or no vehicle matches, both go to the next mission. Requires installer 1.8.11.

### 1.8.20

- Mission window: the vehicle tables are marked with their column layout by the script instead of a table-wide CSS `:has()`, so a changing travel time no longer recalculates the styles of the whole table (about four times less style work in a synthetic 48-vehicle benchmark). No visual change.

### 1.8.19

- Mission window: the jump row is removed. From 1200 px wide, when there is room for the rows, the mission header stays in view and only the lists scroll: vehicles en route and at the mission on the left, selectable vehicles under a sticky table head on the right.
- The dispatch rules sit in a collapsible box with their own scroll area; the needs and notes above the columns sit in a collapsible box coloured by state (red missing, yellow unchecked or notes, green covered) with the needs sort in its header and the count repeated while closed. Both choices are kept per game address.
- The maximum distance buttons moved behind a gear next to the vehicle categories that opens a panel; Escape closes it.

### 1.8.18

- Mission window: the tables of vehicles en route and at the mission keep one line per vehicle, with the status tile, the arrival countdown as `m:ss` at the end of the row, and the station and owner cut with an ellipsis instead of breaking between letters.
- The jump row shows the situation: vehicles en route with the next arrival, vehicles at the mission, and radio requests (status 5) while there are any. Each jumps to its table or vehicle, and radio request rows are tinted.

### 1.8.17

- Mission vehicle list: the status is a full-height tile in the game's colour; arrival times read `m:ss` or `h:mm:ss`, aligned to the end, with the game's text kept for screen readers and sorting; a one-word time heading stays whole and clear of the game's sort mark.
- Picked vehicles: marked rows and a row of chips at the start of the dispatch bar; each chip deselects its vehicle and moves focus on.
- The open vehicle needs strip moved from the top of the scrolled list into the dispatch bar.
- Vehicle window: actions form one row, the previous and next arrows are separate buttons, and the mission tabs and distance choice use the segmented style.

### 1.8.16

- Mission window: the vehicle needs table fills the width and no longer repeats the game's vehicle list below it; a strip keeps the open needs in view while choosing vehicles; jump buttons lead to the dispatch rules and the vehicle list; notices, the care alert, dispatch-rule buttons and small buttons are easier to read and reach 24 px.
- Overview: radio callsigns stay on one line next to long station buttons; mission card patients and the patient summary line up with the progress bar; the mission search shows its name; the building list heading separates its buttons and widens the station search.
- Building window: a breadcrumb that repeats the title is hidden, the building navigation and fact buttons are separate, tabs use the segmented style and vehicle rows are compact, scaling custom vehicle graphics into 120 × 40.
- The window close button is readable (it was below 3:1).
- Source: the layout is split into parts in `src/layout/`, type-checked with `checkJs`, built on `main` after parts change, and shares buttons, disclosures and badges through `src/layout/02-ui.js`.

### 1.8.15

- Restyle the building, vehicle and task windows: tidier controls and fact rows, labelled school selects, and task progress beside a slim bar.
- Choose the interface language per game address in the View menu. Automatic follows the game's page language.
- Keep each vehicle on one row in the mission vehicle list, make table links readable, compact the reply form, keep the supply total with its bar, and give dispatch-rule names more room.
- Align radio messages in fixed columns with requests to speak first. Load the visible building vehicle lists when the buildings tab opens. Show building type filters as separate toggles with a non-colour state.
- Name progress bars, state pictures, equipment and top-bar icons for assistive technology, and make the chat's mention and whisper icons keyboard buttons.

### 1.8.14

- Group mission filters, speed and alliance actions above search and sorting. Show totals directly and unattended counts in the filter tooltips.
- Keep mission counts, vehicle arrival times, dispatch buttons and building names readable in tight spaces.
- Show active treatment and outstanding patient needs alongside the native patient toggle, with a hint when a medical commander is missing.
- Use up to three columns for vehicle requirements when space allows and wrap longer table headers.

### 1.8.13

- Show how many advanced mission filters are active out of the available options, including while the filter panel is closed.

### 1.8.12

- Mark expandable requirements and patient summaries with a chevron that changes direction when opened.
- Build overview requirement rows when opened and update visible cards only when their relevant game data changes.

### 1.8.11

- Use the same vehicle, personnel and resource sections for active and scheduled missions across editions. Show the start time when the native countdown can be read, and preserve the game's replies.
- Keep required and outstanding vehicle counts visible in narrow mission windows, with en-route and selected counts on demand. Show grouped patient facts before opening individual patient details.
- Recognize scheduled Dutch durations written in words and the DB-AV vehicle label.
- Preview eligible personnel from checked and en-route vehicles, using crew-size ranges when the game does not report a headcount.
- Sort the requirements within each mission section by name or outstanding quantity, or keep the game's order.
- Group open requirements on overview mission cards and show a compact live patient count.

### 1.8.10

- Summarize on-scene patients, active treatment and outstanding patient needs in a compact mission disclosure. Expanding it reveals grouped game details and the original patient controls.
- Mark the Chat and Radio tabs when new chat messages or radio requests arrive while their tabs are closed.
- Stack full-width vehicle, personnel and supply sections. Arrange simple requirements in compact columns, keep alternative vehicle types and personnel qualifications together, and integrate the native water and foam bars.
- Apply consistent cell padding and calculate remaining needs from units en route and checked vehicles. Add recognized Dutch vehicle types and German motorway patrol cars, hose carriers and helicopter buckets. Use a green border when the vehicle requirements are fully covered.
- Apply edition-specific vehicle substitutions. Count documented dual-role vehicles such as the German ELW 2 and HLF and the US Mobile Command Vehicle once per supported role, and keep ordinary alternatives as single requirements.

### 1.8.9

- Keep the game's mission window, iframe, and dispatch columns at their native dimensions. Keep the optional jumps to dispatch rules and vehicles.
- Use the live game text for vehicle names and quantities. Format simple requirements as an expandable list across editions, preserve unfamiliar text, and estimate remaining British fire engines using their own vehicle types.
- Preserve focus on native controls when resizing the overview or changing its layout mode.

### 1.8.8

- Give the vehicle list the full width below 1280 pixels of mission width. At wider sizes, constrain the dispatch-rules column and give the rest to vehicles. Let the mission lightbox use more of the desktop window and wrap long vehicle and station names.
- Move the native alliance mission and event creation buttons above the scrolling mission list, where they remain visible with the filters collapsed.
- Keep mission search and sorting beside each other above the optional filters. Show the number of active filters and make the filter disclosure keyboard accessible.
- Show the estimated remaining vehicle requirements in a stable order and label partial results. Keep compound requirements outside the table when their full vehicle label is unknown.
- Show remaining vehicle requirements in an expandable summary. Use a numeric count for complete previews and identify partial previews without a total.
- Group the View settings with a segmented sidebar-width control and clearer section boundaries.
- Published on the signed Pages channel (1.8.8) and in Tampermonkey package 1.8.11.

### 1.8.7

- Unify overview and mission palettes, neutral buttons, cards and form surfaces in Light and Dark mode, following the game’s effective theme (including Automatic).
- Keep mission filters compact with equal-width buttons, stable numeric counters and inline sorting.
- Keep an open mission window inside the desktop browser when resized. Show dispatch rules and vehicles side by side from 900 pixels of mission width, and add keyboard-accessible jumps to both sections.
- Cap the vehicle list at 480 pixels in both side-by-side and stacked mission layouts. Long vehicle and station names wrap, and the dispatch table uses tighter spacing.
- Emphasize the live start countdown in the scheduled mission header.
- Show which common vehicle requirements in the German edition are covered by responding or selected units and what is still open. Include units on scene for scheduled missions.
- Give the map filter, mission search and sort selector accessible names where needed. Expose active mission filters to assistive technology and mark excluded filters with a dashed edge.
- Make the optional live-game observer explain results and next steps in German or English, with a collapsible report for sharing. Add a player checklist and document real-game evidence or access limits for UI changes. This supplements the offline fixture work in [#2](https://github.com/JanSuerth/LSS-Redesign/issues/2).
- Distributed in Tampermonkey package 1.8.9. The signed Pages channel remains at 1.8.5.

### 1.8.6

- Synchronize display mode and sidebar width between open overview tabs on the same game address.
- Allow time for a queued installer update check before reporting a timeout.
- Add synthetic Chromium and Firefox behavior checks and an optional read-only live-game observer. See [testing](docs/testing.md) and [#2](https://github.com/JanSuerth/LSS-Redesign/issues/2).
- Distributed as the fallback in installer package 1.8.6. The signed Pages channel remains at 1.8.5.

### 1.8.5

- Align scheduled mission details and the status bar within the mission header.
- Add independent settings for mission cards, game buttons, header details, collapsible requirements, and mission columns.

### 1.8.4

- Place the countdown, duration, and reward by the mission title, with a collapsible requirements list below.
- Read scheduled mission labels from the relevant game edition.

### 1.8.3

- Summarize the countdown, duration, and reward below the mission header.
- Add collapsible requirements that follow the game theme and scroll with a fixed LSSM v4 header.

### 1.8.2

- Check layout updates from **View** and offer to reload the game when the update is ready.
- Show the source of the active layout.

### 1.8.1

- Improve the contrast of notices and vehicle details in dark mission windows.
- Put dispatch rules and the vehicle list side by side from 1,080 pixels.

### 1.8.0

- Serve signed, independent layout releases from GitHub Pages.
- Keep existing view preferences and changelog state in Tampermonkey.

### 1.7.4

- Notify players about available updates, with a direct install link.
- Add a manual update check in **View**.

### 1.7.3

- Improve the spacing of mission cards and filter and action buttons. Allow long mission names to wrap.
- Show layout and installer versions separately.

### 1.7.2

- Add separate view-menu rows for the layout and installer versions.

### 1.7.1

- Follow the game's scheme independently of the dark window headers.
- Apply theme changes without recalculating the map layout.

### 1.7.0

- Show the active layout version in **View**.

### 1.6.0

- Show the changelog once per game address after an update.
- Add **View → Changelog** for quick access to release notes.

### 1.5.0

- Store display mode, sidebar width, and mission window styling per game address.
- Improve buttons, vehicle list width, and dark mission card readability.

## Tampermonkey installer

### 1.9.0

- Settings bridge: stores the per-origin settings areas and options (`area.*`, `option.*`) with a boolean or a short word, so new layout options need no installer release (#132). The mission start reads the Redesign area, and the Layout area for the SimModus window.

### 1.8.14

- The installer stores the mission window choice (standard or SimModus) and the SimModus reply templates, each with a name and a text, per game address and passes them to the layout (#131).

### 1.8.13

- Load the layout on the dispatch rules page (/aaos). ([#110](https://github.com/JanSuerth/LSS-Redesign/issues/110))
- Load the layout on the alliance pages: start, news, members, forum, messages, training, staging areas, treasury and buildings. ([#111](https://github.com/JanSuerth/LSS-Redesign/issues/111))
- Load the layout on the settings page (/settings/index). ([#112](https://github.com/JanSuerth/LSS-Redesign/issues/112))

### 1.8.12

- Remove the layout version choice. The installer always loads the newest verified layout and clears a version pinned by an older installer. ([#82](https://github.com/JanSuerth/LSS-Redesign/issues/82))
- Tampermonkey package 1.8.15 bundles layout 1.9.0 and reports installer version 1.8.12. It is the first package with the First Responder bridge from installer 1.8.11.

### 1.8.11

- Allow the First Responder settings (vehicle types, dispatch mode, shortcut) through the settings bridge, with validation.

### 1.8.10

- Load the layout in building, vehicle and task windows without letting a failure there change the layout version used elsewhere.
- Name Tampermonkey menu commands in the chosen interface language and rename them in place when it changes.
- Tampermonkey package 1.8.14 bundles layout 1.8.15 and reports installer version 1.8.10.

### 1.8.9

- Let slow layout modules finish loading after the mission window appears. Retry verified layouts in Automatic on the next view without applying the cooldown for pinned versions.
- Tampermonkey package 1.8.13 bundles layout 1.8.11 and reports installer version 1.8.9.

### 1.8.8

- Show installer update notices once per game address. The game addresses still share the package version check.
- Package version: 1.8.11 (previously 1.8.10). Bundled layout: 1.8.8 (previously 1.8.7). Signed Pages layout: 1.8.8 (previously 1.8.5).

### 1.8.7

- Start preparing the selected layout while the mission page loads. Give the layout a brief head start before showing the mission when moving to the next dispatch.
- Package version: 1.8.9. The bundled layout is 1.8.7 and the signed Pages channel is 1.8.5.

### 1.8.6

- Show the LSS-Redesign name across Tampermonkey and supported browser languages while preserving the installer identity used by existing installations.
- Fetch the layout version list when the player opens View or the Tampermonkey recovery dialog.
- Package version: 1.8.8. The bundled layout is 1.8.6 and the signed Pages channel is 1.8.5.

### 1.8.5

- Accept a valid signed Pages channel release when it is older than the bundled layout, so manual update checks report the installed layout accurately.
- Keep the five-minute retry cooldown for a failed pinned module until the player reapplies a layout version.
- Package version: 1.8.7; bundled layout: 1.8.6.

### 1.8.4

- Queue one update request inside the rate limit so manual checks following background checks can complete.
- Relay sidebar-width changes to open overview tabs.
- Add an installer-owned layout-version dropdown and a Tampermonkey recovery command. Fixed selections are saved per game origin and survive installer updates. [#7](https://github.com/JanSuerth/LSS-Redesign/issues/7)
- Offer retained 1.8.4 and 1.8.5 modules through a catalog of individually signed manifests. Show the actual fallback version when a selection cannot load.
- Package version: 1.8.6; bundled layout: 1.8.6. Existing signed modules are unchanged.

### 1.8.3

- Save five individual display preferences per game address and relay changes to open mission windows.

### 1.8.2

- Match the 38 game addresses in the LSSM v4 installer, including Police editions.

### 1.8.1

- Shorten the background refresh interval and use a fresh request during manual checks.
- Add the project icon to Tampermonkey metadata.

### 1.8.0

- Verify signed Pages manifests and load content-addressed modules with SHA-256 integrity checking.
- Fall back to the bundled layout if the network request or module load fails.

### 1.7.2

- Let the UI check the public package anonymously for update notifications. Tampermonkey handles installation and verification.

### 1.7.1

- Use Tampermonkey's native update mechanism for layout updates, including in browsers that block runtime loading.
- Track the package's technical version separately from the visible installer version.

### 1.7.0

- Introduce a verified layout update channel with cached and bundled fallbacks.

### 1.5.0 and 1.6.0

- Pin the layout to a specific commit. Tampermonkey updates the userscript entry for each layout update.

### 1.4.1

- Publish the first GitHub installer for Tampermonkey.
