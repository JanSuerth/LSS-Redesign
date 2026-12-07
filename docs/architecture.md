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

The overview runs on the game home page when the native map exists. Mission styling runs on the mission detail path and in same-origin mission frames. Building, vehicle and task windows (`/buildings/:id`, `/vehicles/:id`, `/tasks/index`, standalone or in same-origin frames) stay native. With game button styling on, their buttons, status labels and the game's badges use the shared palette, small buttons reach 24 px and controls show the shared focus ring. Task progress shows its count beside a slim bar. These windows have no menu commands or update checks, and their settings bridge is read-only. Preferences use the game origin as their storage prefix. The installer only exposes explicitly allowed settings and operations to the Pages module.

Our own interface uses German, English, or Dutch: the sidebar tabs, the view menu, the changelog, and the Tampermonkey menu. It uses the player's choice for the game origin (`oberflaechenSprache`). Under Automatic, it uses the game's page language, then the browser language, then English. Text added inside the game's lists and windows always follows the game's language. That way it matches the surrounding text and the names of the game's controls. Layouts started by an installer without `languageSetting` hide the choice and use Automatic.

Players can export the preferences of the current game edition to a JSON file and import it again in the settings section of the view ([settings-transfer part](../src/layout/17-settings-transfer.js)). A file names its `format`, `schema` and `edition`. Police hostnames count as their main edition, so a file moves between them, but never between editions, because vehicle type IDs differ. Import accepts every schema up to the current one. Migrations bring older files forward, then each value passes the same check the settings controls apply, and nothing is written before the player confirms. Unknown, retired and invalid entries are skipped and the current value stays. When a preference changes meaning, raise `schema` and add a migration. Never remove an old one: [tests/fixtures/settings-v1.json](../tests/fixtures/settings-v1.json) must keep importing unchanged. Bridge-only or internal keys such as update caches and the seen changelog version are not exported.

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
