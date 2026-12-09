# Architecture and checks

LSS-Redesign arranges the game's existing interface. The player still uses the game's controls for dispatching, chatting, and other game actions. The game supplies its theme and the text and numbers in scheduled mission details.

## Entry points

| File | Role |
|---|---|
| [src/layout/](../src/layout/) | Overview, mission-window styles, preference controls, translations, and in-game release notes, in parts of one function joined in file-name order |
| [src/kartenlayout.js](../src/kartenlayout.js) | The joined layout. The publish workflow builds and commits it on `main` after parts change; locally `node scripts/build-layout.mjs`. The installer fallback, the Pages signature and the pinned-layout check read this file from Git, so it keeps its path |
| [installer.user.js.in](../installer.user.js.in) | Tampermonkey metadata, scoped settings bridge, update discovery, and bundled fallback |
| [src/pages-runtime.js](../src/pages-runtime.js) | The browser-side bridge for the signed Pages layout |
| [docs/layout-catalog.json](layout-catalog.json) | Generated catalog of individually signed retained releases, read only by installers up to 1.8.11 |
| [scripts/](../scripts/) | Local development build, checks, and release builders |

The overview runs on the game home page when the native map exists. Mission styling runs on the mission detail path and in same-origin mission frames. Building, vehicle and task windows (`/buildings/:id`, `/vehicles/:id`, `/tasks/index`, standalone or in same-origin frames) stay native. With game button styling on, their buttons, status labels and the game's badges use the shared palette, small buttons reach 24 px and controls show the shared focus ring. Task progress shows its count beside a slim bar. These windows have no menu commands or update checks, and their settings bridge is read-only. Preferences use the game origin as their storage prefix. The installer only exposes explicitly allowed settings and operations to the Pages module; settings areas and options share one rule (see [Settings areas](#settings-areas)).

## v2 next to v1

v2 is built next to v1, not by converting the parts in `src/layout/` (#164, #165). v1 only gets bug fixes. [src/v2/main.js](../src/v2/main.js) is the entry point. It classifies the page ([core/page.js](../src/v2/core/page.js)), marks it with `data-lssr-v2` on the root element, and starts every module that runs on that page ([core/modules.js](../src/v2/core/modules.js)). A module is a folder in [src/v2/modules/](../src/v2/modules/) that exports `{ id, pages, options, start }` and is listed once in [modules/index.js](../src/v2/modules/index.js). Its `options` are the manifest from which the settings view and the export will be built. A failing module does not stop the others.

`node scripts/build-v2.mjs` bundles v2 with esbuild into `.local/lss-redesign-v2.dev.user.js`; `--check` only bundles and runs in CI after `npm ci` (`scripts/check.mjs` stays free of dependencies, because the publish workflow runs it without them). There is no v2 release build in Git yet (#155). `npm run typecheck` checks `src/v2/` as ES modules. `npm run extension:open -- --v2 …` and [tests/extension/v2.spec.js](../tests/extension/v2.spec.js) install the v2 build in place of v1: both development builds share one userscript name and namespace, so installing one replaces the other and only one version runs at a time. They also share one GM storage, so v2 keys use their own prefix and never read v1 keys. The overview counts only with the game map present, so the signed-out start page is not the overview.

## Settings areas

Players turn three areas on separately in the settings section of the view. Each preference belongs to exactly one area:

| Area | Covers | Options today |
|---|---|---|
| **Redesign** (`area.redesign`) | Colours, surfaces and effects of the game's own elements | Mission list design (`option.missionListDesign`: standard, custom or sim, with the card switch under Custom), game buttons, mission window design (`option.missionDesign`: standard, custom or sim) |
| **Layout** (`area.layout`) | Changes that move, regroup or collapse elements | Map layout with sidebar (`option.mapLayout`), collapsible mission list sections (`option.missionCardSections`), mission list layout (`option.missionList`: standard, custom or sim, with the SimModus grouping and row density), mission window layout (`option.missionWindow`: standard, custom or sim) with the Custom layout's header details and collapsible vehicle requirements |
| **Features** (`area.features`) | Added functions, each started by a deliberate player action | First Responder (`option.firstResponder`), SimModus vehicle suggestion (`option.vehicleSuggestion`) and reply templates (`option.replyTemplates`) |

The registry `settingOptions` in [the core part](../src/layout/01-core.js) lists every option with its area, storage key and an optional `requires` list: other options it builds on, such as the mission header details on the restyled mission window, or a choice with the value it needs, such as the SimModus tools on `{ id: 'missionWindow', value: 'sim' }`. An option with `choices` is a choice between views, shown as a select; its first value is the default. Code asks `optionOn(id)` for a switch: true when the area is on, the option's own switch is on and every requirement is met. For a choice it asks `optionValue(id)`, which falls back to the default while the area is off. The settings view builds one group per area from the registry, disables an option while its area is off and names a missing requirement. Our own elements use the token class `lssw-ui`, so the sidebar and First Responder keep their colours while the Redesign area, and with it `lssw-tone`, is off.

To add an option, add an entry to `settingOptions` with a new `option.<name>` key, its label under `strings.options` in German, English and Dutch, and read `optionOn('<name>')` where it applies, with `optionWatchKeys('<name>')` for live updates. Settings files pick the entry up automatically. The installer stores any per-origin `area.*` or `option.*` key whose value is a boolean or a short lowercase word, so a new option needs no installer release. A new kind of value does.

### Mission window layouts and designs

The mission window has two independent choices. Its **layout** (`option.missionWindow`, under Layout) arranges the content: **Standard** is the game's own arrangement, **Custom** LSS-Redesign's (`body.lssw-mission`: collapsible sections, panes, key details in the header, travel times), **SimModus** the SimModus window (`body.lssw-sim`). Its **design** (`option.missionDesign`, under Redesign) colours it: **Standard** is the game's own look, **Custom** LSS-Redesign's palette, **SimModus** the SimDispatcher look. Every layout takes every design, because a design is only a set of skin tokens (`--sm-*`, including `--sm-font`) on `body[data-lssw-design="<id>"]`, and every layout reads colours only from them: the SimModus window directly, the Custom layout and our own elements through the shared `--lssw-*` tokens the designs hand down, and the game's own arrangement through a skin stylesheet (`body.lssw-mission-skin`) that recolours the game's panels, tables, fields, buttons, labels, tabs and alerts without moving anything. The game's own layout in the game's own design keeps the game's arrangement and look. Features are separate from both: First Responder, for example, still adds its buttons there while the Features area and its switch are on.

The mission list has the same two choices (issue #146). Its **layout** (`option.missionList`, under Layout) is **Standard**, the game's arrangement, or **Custom** (`body.lssw-list-custom`: the framed head grid, the search row, the alliance actions menu and the collapsible needs). Its **design** (`option.missionListDesign`, under Redesign) is **Standard**, the game's look, **Custom** (`body.lssw-list-look`, with the mission card switch) or **SimModus** (`body[data-lssw-list-design="sim"]`, the [SimModus list part](../src/layout/07-mission-list-sim.js)), which reads the mission window's skin tokens through `missionSkinTokens`. Until chosen both are Custom, as before. The **SimModus layout** (`body.lssw-list-sim`, the [SimModus list layout](../src/layout/07-mission-list-layout.js)) shows each mission as one SimDispatcher row (state cell with the game's mission icon, markers, name and address, patients, time, the window link, a progress line) and, with `option.missionListGroups`, groups the rows under a heading per state; `option.missionListDensity` drops the address line. It only arranges the game's nodes with CSS (`display: contents` on the lists and `order` by `data-mission-state-filter`), so the game's sorting, filters and counters keep working, and takes its colours from the chosen design's skin tokens, so it works in every design. The missing requirements open below a row on hover or focus and close with Escape.

The [designs part](../src/layout/21-mission-designs.js) lists the skin tokens. To add a design, add its id to `missionDesigns`, its name under `strings.choices.missionDesign` in every language, and one token block there. To add a layout, add its id to `missionWindows`, its name under `strings.choices.missionWindow`, mount it in `syncStyle` of the [mission window part](../src/layout/11-mission-window.js), and take colours only from the skin tokens; no design changes.

Until a player chooses, both follow what the window showed before: the SimModus window keeps SimModus, otherwise the older restyle switch (`einsatzfensterOptik`) brings the Custom layout and design. The installer's mission start reads `einsatzfensterModus` and `einsatzfensterOptik`, so `storeMissionWindow` keeps them in step with the layout (`sim`, and the switch for Custom), and settings files carry `einsatzfensterModus` as well. Installers without option keys keep the two older windows and the restyle switch.

Areas without a stored choice follow the older view mode (`ansichtsmodus`): `layout` turns every area and the map layout on, `appearance` every area without the map layout, `off` every area off. A change in the settings stores all areas and the map layout together, plus the matching view mode for older readers such as the installer's mission start. The Tampermonkey menu keeps the three modes as presets. Layouts started by an installer without `optionSettings` show the view modes instead of area switches, with a note to update the installer.

Our own interface uses German, English, or Dutch: the sidebar tabs, the view menu, the changelog, and the Tampermonkey menu. It uses the player's choice for the game origin (`oberflaechenSprache`). Under Automatic, it uses the game's page language, then the browser language, then English. Text added inside the game's lists and windows always follows the game's language. That way it matches the surrounding text and the names of the game's controls. Layouts started by an installer without `languageSetting` hide the choice and use Automatic.

Players can export the preferences of the current game edition to a JSON file and import it again in the settings section of the view ([settings-transfer part](../src/layout/17-settings-transfer.js)). A file names its `format`, `schema` and `edition`. Police hostnames count as their main edition, so a file moves between them, but never between editions, because vehicle type IDs differ. Schema 2 adds the areas; its migration derives them from the view mode of a schema 1 file. Import accepts every schema up to the current one. Migrations bring older files forward, then each value passes the same check the settings controls apply, and nothing is written before the player confirms. Unknown, retired and invalid entries are skipped and the current value stays. When a preference changes meaning, raise `schema` and add a migration. Never remove an old one: [tests/fixtures/settings-v1.json](../tests/fixtures/settings-v1.json) must keep importing unchanged. Bridge-only or internal keys such as update caches and the seen changelog version are not exported.

On startup, a compatible installer can load the last valid signed Pages release. It verifies the manifest using the public key in the installer and loads the content-addressed module with Subresource Integrity. If that path is unavailable, the installer runs its bundled layout. The [release guide](releasing.md) explains the independent version numbers.

On mission pages, the installer starts verification during parsing and can preload the verified module before the mission DOM is ready. When mission styling is enabled, it briefly holds back the unstyled view until the selected layout starts, with a 650 ms limit. The bundled layout can still take over if the module fails.

The installer always follows the newest verified release and never loads one older than its bundled layout. Installers up to 1.8.11 let players pin an older layout per game address; from 1.8.12 the installer clears that choice and its cache on the next overview load.

## Before opening a pull request

Run `node scripts/check.mjs` to check JavaScript syntax, that `src/kartenlayout.js` matches its parts, release integrity, and the pinned fallback against Git history. Build a no-network development userscript with `node scripts/build-dev.mjs`.

Run `npm test` after installing the browser test dependencies described in [Testing behavior](testing.md). The suite exercises the source directly and the signed Pages bridge with an ephemeral test key. Fixtures model native DOM and behavior; they do not prove compatibility with current game markup or the actual LSSM extension. `npm run test:extension` runs the development build in real Tampermonkey.

| Changed area | Check in a browser |
|---|---|
| Game overview | Map resizing, sidebar tabs, native controls, and switching between appearance modes |
| Mission window | Standalone and framed views, native countdown, expanded requirements, and narrow widths |
| Building, vehicle and task windows | Standalone and in the lightbox, buttons, labels, badges and task progress in both themes, game button styling off, and the original view |
| Native theme | Light, Dark, and Automatic with the OS scheme switched |
| Preferences | Reopen the view, reload it, and verify isolation on a second game hostname |
| LSSM v4 compatibility | Check the affected feature with LSSM v4 active, including the fixed mission header if relevant |

Use synthetic data when recording evidence. A screenshot or a DOM fixture with no player data can help a contributor reproduce a layout issue without account access. Note the host, browser, and versions next to the evidence.
