<img align="left" src="docs/icon.png" width="64" height="64" alt="LSS-Redesign icon">

# LSS-Redesign

A customizable Tampermonkey userscript for Leitstellenspiel, MissionChief, Meldkamerspel, and other regional editions.

[English](README.md) · [Deutsch](docs/locales/de/README.md) · [Nederlands](docs/locales/nl/README.md)

## Install

Install [Tampermonkey](https://www.tampermonkey.net/). Choose one installer, confirm the installation in Tampermonkey and reload the game.

- [Stable](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) currently installs v1. With automatic updates enabled, Tampermonkey will offer the first stable v2 here. Confirm the update if prompted.
- [Beta](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/lss-redesign-beta.user.js) replaces v1 with the v2 preview. Tampermonkey shows **LSS-Redesign (Beta)**. If the link is unavailable during publication, use the userscript on the [beta release page](https://github.com/JanSuerth/LSS-Redesign/releases/tag/beta).

v2 starts with new settings and does not import v1 preferences. The first launch needs a connection to GitHub. If the download fails, the game opens without the redesign.

Tampermonkey follows the installer URL for automatic updates. In v2, **LSSR → Redesign → Update channel** selects the signed modules for all game editions on the next page load. The installer URL stays the same. Until v2 Stable is available, Beta stays active.

**Already on Beta?** For 2.0.3 or 2.0.4, import the permanent Beta link once to enable installer updates. For 2.0.2, first export a backup in each edition and disable **LSS-Redesign v2**. Import the new installer, then restore each backup.

## Features (v1)

**View → Settings** has three areas that you turn on separately. Each area has its own switches.

| Area | What it covers | Switches |
|---|---|---|
| **Redesign** | Colours, surfaces and effects of the game's elements | Mission list cards, game buttons, mission windows |
| **Layout** | Changes that move, group or collapse elements | **Map layout with sidebar** (missions, buildings, chat and radio next to the map, from 992 pixels wide), collapsible needs and patients in the mission list, **mission window view** (standard or SimModus), mission header details, collapsible vehicle requirements |
| **Features** | Extra functions that you start yourself | First Responder; in the SimModus window, the vehicle suggestion and reply templates |

**Restyle mission windows** organizes scheduled mission details and vehicle requirements. Dispatch rules and the vehicle list sit side by side from 900 pixels of mission width. The Tampermonkey menu keeps three shortcuts: **Map layout** turns every area on, **Restyle only** keeps the redesign without the layout, and **Original view** turns every area off. The script follows the game's Light, Dark, or Automatic setting. Settings are saved per game address.

The installer covers 38 game addresses across 24 regional editions, including 14 Police variants. See the [installer's match list](installer.user.js.in) for the current domains. The View menu supports English, German, and Dutch based on browser preference. Scheduled mission details retain the game's own labels.

## Updates (v1)

- **Layout.** Signed releases come from GitHub Pages. Use **View → Check for updates**, then **Reload the game with the new layout** when prompted.
- **Installer.** Tampermonkey updates the installer separately. Use the same install link to update it manually. **View** shows both version numbers and the layout source.


## Get involved

| For | Start here |
|---|---|
| Bugs, ideas, and translations | [Open an issue](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose). Reports in any language are welcome. |
| Priorities and work in progress | [Open issues](https://github.com/JanSuerth/LSS-Redesign/issues) |
| Code and documentation | [Contributing guide](CONTRIBUTING.md) · [Architecture](docs/architecture.md) |
| Coding agents | [AGENTS.md](AGENTS.md) |
| Security or privacy | [Security reporting](SECURITY.md) |

Use issues for context and decisions and pull requests for changes. A short English summary helps readers from different game editions follow a thread when feasible.

## Changelog

### Layout 1.16.0

- SimModus mission window: mission type, average credits, chances, expansions and follow-ups.
- SimModus mission window: mission counts on the previous and next buttons.

### Layout 1.15.1

- Sim mode mission window: dispatch buttons stay at the right edge.

### Layout 1.15.0

- Mission list: the SimModus layout has tabs for the mission types, a search row, filter chips and a footer.

### Layout 1.14.0

- Mission list: choose its layout and design apart, including a SimModus design.
- Mission list: a SimModus layout with one row per mission, grouped by state.

### Layout 1.13.0

- SimModus: the game's dispatch message shows briefly under the top bar.
- Mission window: three layouts (Standard, Custom, Sim mode), each in each design.
- Mission window: choose the design (Standard, Custom or Sim mode) apart from the window arrangement.
- SimModus mission window: a one-row AAO bar that keeps its place while the game loads availability.
- SimModus: the dispatch buttons keep their place at the right edge.
- SimModus: complete the vehicle suggestion after loading more vehicles.

### Installer 1.9.0

- The installer stores the Redesign, Layout and Features areas.

### Layout 1.12.0

- Settings: Redesign, Layout and Features are separate areas, each with its own switches.

### Installer 1.8.14

- Installer: stores the mission window choice and the SimModus reply templates.

### Layout 1.11.0

- Mission window: choose the standard window or the SimModus window with tabs, vehicle suggestion and reply templates in the view menu.

### Layout 1.10.1

- First Responder dispatches one vehicle per press, even when pressed repeatedly.
- First Responder also picks vehicles hidden by the vehicle list's category tab or search.

### Layout 1.10.0

- Back up and restore your settings per game edition with an export and import file.

### Layout 1.9.2

- First Responder settings list every owned vehicle type.
- The View tab uses the full sidebar width.
- The sidebar tab for the layout's own settings is the LSSR mark.

### Installer 1.8.13

- The layout also runs on the dispatch rules page.
- The layout also runs on the alliance pages.
- The layout also runs on the settings page.

### Layout 1.9.1

- The dispatch rules page gets larger, evenly spaced rule buttons that stay readable in dark mode.
- Alliance pages get a compact sub-navigation and larger table links.
- The settings page gets larger checkbox rows and a floating save button.
- Mission list: denser cards with the needs toggle beside the progress bar.
- Clearer unread dots on the Chat and Radio tabs.
- Mission window: a calmer, one-line title.

### Installer 1.8.12

- The installer always loads the newest verified layout; the layout version choice is gone.

### Layout 1.9.0

- Police hostnames get the full requirements preview; readable chat links in mentions and dark mode.
- Mission window: consistent dark mode surfaces.
- View is a tab of its own with Settings, What's new and About.
- Mission window: Clear selection beside the picked-vehicle chips.

### Layout 1.8.21 and installer 1.8.11

- Mission window: First Responder buttons that select the first matching vehicle and dispatch it, optionally sharing the mission with the alliance.

### Layout 1.8.20

- Mission window: faster vehicle list while travel times change.

### Layout 1.8.19

- Mission window: only the lists scroll on wide screens, collapsible dispatch rules and a coloured needs box, and the distance buttons behind a gear.

### Layout 1.8.18

- Mission window: one-line rows for vehicles en route and at the mission, and a situation line with arrivals and radio requests.

### Layout 1.8.17

- Mission vehicle list: status tiles, short arrival times, picked vehicles as chips in the dispatch bar, and "still needed" next to the dispatch buttons.
- Vehicle window: one row of actions and separate arrow buttons.

### Layout 1.8.16

- Mission window: full-width vehicle needs without duplicates, a strip with what is still needed while choosing, and jump buttons.
- Overview: radio names on one line, aligned patient rows and a labelled mission search.
- Building window: quiet tabs, separate buttons, compact vehicle rows that fit custom graphics, and a readable close button.

### Layout 1.8.15

- Restyle the building, vehicle and task windows.
- Choose the interface language per game address; Automatic follows the game.
- Keep mission vehicles on one row, make table links readable and align radio messages in columns.
- Name controls, icons and progress bars for screen readers and keyboard use.

### Layout 1.8.14

- Group mission filters, speed and alliance actions above search and sorting. Show totals directly and unattended counts in the filter tooltips.
- Keep mission counts, vehicle arrival times, dispatch buttons and building names readable in tight spaces.
- Show active treatment and outstanding patient needs alongside the native patient toggle, with a hint when a medical commander is missing.
- Use up to three columns for vehicle requirements when space allows and wrap longer table headers.

### Layout 1.8.12

- Add clear expand and collapse indicators to requirements and patient summaries.
- Build overview requirement rows on demand and refresh cards only when relevant data changes.

### Layout 1.8.11

- Preview eligible personnel from checked and en-route vehicles, with crew-size ranges where needed.
- Sort requirements by name or outstanding quantity and see grouped requirements and patient counts in the mission list.
- Use consistent requirements sections in own, shared and scheduled mission windows.

### Layout 1.8.10

- Summarize on-scene patients, active treatment, and outstanding patient needs in a compact mission bar.
- Mark the Chat and Radio tabs when new messages or radio requests arrive.
- Separate vehicle, personnel, and supply requirements. Preview remaining vehicle needs using units en route, checked vehicles, and documented edition-specific substitutions.

### Tampermonkey installer 1.8.9 (package 1.8.13)

- Bundles layout 1.8.11 and gives slow signed layouts more time to load during mission navigation.

### Tampermonkey installer 1.8.8 (package 1.8.11)

- Shows an available installer update once per game address.
- Starts preparing the selected layout during mission navigation to reduce the flash of unstyled content.

Read the [full layout and installer history](CHANGELOG.md) or browse [GitHub Releases](https://github.com/JanSuerth/LSS-Redesign/releases).

## Privacy

The layout uses the game's existing interface and stores display preferences in Tampermonkey. The installer and signed module come from GitHub. Module requests omit game cookies and the game page's full address as a referrer.
