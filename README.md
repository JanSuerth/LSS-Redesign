<img align="left" src="docs/icon.png" width="64" height="64" alt="LSS-Redesign icon">

# LSS-Redesign

A customizable Tampermonkey userscript for Leitstellenspiel, MissionChief, Meldkamerspel, and other regional editions.

[English](README.md) · [Deutsch](docs/locales/de/README.md) · [Nederlands](docs/locales/nl/README.md)

## Install and update

Install [Tampermonkey](https://www.tampermonkey.net/), open [LSS-Redesign](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js), confirm the installation or update and reload the game. The first launch needs access to GitHub. v2 starts with fresh settings and does not import v1 preferences.

Open **LSSR** in the game header. **Layout** controls the map and panels. **Mission list & chat** covers mission rows, status markers and chat notifications. Use **Mission window** for mission layouts and **Features** for tools such as First Responder. **Skins** changes the appearance. **Backup** saves or restores your settings.

**Stable** is the default. To test previews, select **Nightly** under **LSSR → Language & updates → Update channel** and reload. The choice applies to all editions. When there is no newer Nightly, Stable runs and your Nightly preference is saved.

**Already on Beta?** Tampermonkey can update 2.0.5 through its original URL. For 2.0.3 or 2.0.4, open the installation link above once. For 2.0.2, first export a backup in each edition and disable the separate **LSS-Redesign v2** script. Install LSS-Redesign, then restore each backup.

## Features

Open **LSSR** to customize the map, mission list and mission windows. Save your own layouts and back up your settings for each edition.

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

Open **LSSR → Changelog** to read the current release notes offline. New notes open once on the overview. Browse [all releases on GitHub](https://github.com/JanSuerth/LSS-Redesign/releases).

<details>
<summary>Earlier v1 releases</summary>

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

</details>

## Privacy

The layout uses the game's existing interface and stores display preferences in Tampermonkey. The installer and signed module come from GitHub. Module requests omit game cookies and the game page's full address as a referrer.
