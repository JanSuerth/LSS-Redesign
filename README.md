<img align="left" src="docs/icon.png" width="64" height="64" alt="LSS-Redesign icon">

# LSS-Redesign

A customizable Tampermonkey userscript for Leitstellenspiel, MissionChief, Meldkamerspel, and other regional editions.

[English](README.md) · [Deutsch](docs/locales/de/README.md) · [Nederlands](docs/locales/nl/README.md)

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Open the [LSS-Redesign installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) and confirm.
3. Reload the game overview and open **View** for settings and version information.

## Features

| Setting | What it does |
|---|---|
| **Map layout** | Puts missions, buildings, chat, and radio in a sidebar next to the map. Available from 992 pixels wide. |
| **Restyle only** | Applies the visual changes to the game's arrangement. |
| **Original view** | Restores the game's view. |
| **Restyle mission windows** | Organizes scheduled mission details and vehicle requirements. Dispatch rules and the vehicle list sit side by side from 900 pixels of mission width. |

The script follows the game's Light, Dark, or Automatic setting. **View** lets you toggle mission cards, game buttons, mission header details, collapsible requirements, and mission columns individually. Settings are saved per game address.

The installer covers 38 game addresses across 24 regional editions, including 14 Police variants. See the [installer's match list](installer.user.js.in) for the current domains. The View menu supports English, German, and Dutch based on browser preference. Scheduled mission details retain the game's own labels.

## Updates

- **Layout.** Signed releases come from GitHub Pages. Use **View → Check for updates**, then **Reload the game with the new layout** when prompted.
- **Installer.** Tampermonkey updates the installer separately. Use the same install link to update it manually. **View** shows both version numbers and the layout source.

**Choose an older layout:** open **View → Layout version**, select a version, and choose **Apply and reload**. **Automatic – latest version** is the default. A fixed version stays selected for that game address across reloads and installer updates. Initially, the retained 1.8.4 and 1.8.5 layouts are available. The dropdown shows both the saved selection and the version actually running. If the View menu is unavailable, use **Tampermonkey → LSS-Redesign · Layout version** to return to Automatic. [Version selection and recovery](docs/version-selection.md)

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
