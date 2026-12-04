<img align="left" src="docs/icon.png" width="64" height="64" alt="LSS-Redesign icon">

# LSS-Redesign

A customizable Tampermonkey userscript for Leitstellenspiel, MissionChief, Meldkamerspel, and other regional editions.

[English](README.md) · [Deutsch](docs/locales/de/README.md) · [Nederlands](docs/locales/nl/README.md)

[![Repository checks](https://github.com/JanSuerth/LSS-Redesign/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/JanSuerth/LSS-Redesign/actions/workflows/check.yml)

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
| **Restyle mission windows** | Organizes scheduled mission details and vehicle requirements. Dispatch rules and the vehicle list sit side by side from 1,080 pixels wide. |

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
| Priorities and work in progress | [Roadmap](ROADMAP.md) · [Current milestone](https://github.com/JanSuerth/LSS-Redesign/milestone/1) |
| Code and documentation | [Contributing guide](CONTRIBUTING.md) · [Architecture](docs/architecture.md) |
| Coding agents | [AGENTS.md](AGENTS.md) |
| Security or privacy | [Security reporting](SECURITY.md) |

Use issues for context and decisions and pull requests for changes. A short English summary helps readers from different game editions follow a thread when feasible.

## Changelog

### Layout 1.8.6

- Display mode and sidebar width synchronize between open overviews on the same game address.
- The bundled layout includes the latest fixes; the signed Pages channel remains at 1.8.5 until its next release.

### Tampermonkey installer 1.8.6 (package 1.8.8)

- Existing installations show **LSS-Redesign** after updating in Tampermonkey and keep their preferences.
- The version list loads when you open View or the Tampermonkey recovery dialog.
- Select a verified older layout or return to automatic updates from View or Tampermonkey.

Read the [full layout and installer history](CHANGELOG.md) or browse [GitHub Releases](https://github.com/JanSuerth/LSS-Redesign/releases).

## Privacy

The layout uses the game's existing interface and stores display preferences in Tampermonkey. The installer and signed module come from GitHub. Module requests omit game cookies and the game page's full address as a referrer.
