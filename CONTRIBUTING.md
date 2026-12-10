# Contributing to LSS-Redesign

Player reports, translations, documentation, and code are welcome. Use the language you are comfortable with. When feasible, add a short English summary so contributors from other game editions can follow.

## Find work

1. Search [open issues](https://github.com/JanSuerth/LSS-Redesign/issues).
2. For a larger change, add the use case and approach to the relevant issue so others can coordinate there.
3. Fork the repository, create a branch, and open a pull request against `main`. Link the issue, describe what changed, and include what you actually tested.

## Develop locally

Use Git with full history and Node.js 24 LTS. The default checks have no package dependencies.

```sh
node scripts/build-layout.mjs
node scripts/check.mjs
node scripts/build-dev.mjs
```

The layout source is split into parts in `src/layout/`. They are consecutive sections of one function, so a part on its own is not a complete script. `node scripts/build-layout.mjs` joins them into `src/kartenlayout.js`. You may leave that file out of a pull request: the checks join the parts themselves, and after the merge GitHub builds and commits it on `main`. That also works for edits made in the GitHub web editor. Never edit `src/kartenlayout.js` by hand.

Open `.local/lss-redesign.dev.user.js` in Tampermonkey or paste it into a new userscript. Enable it in a test profile or temporarily pause the production script in that profile to avoid applying both layouts. The development build has a separate Tampermonkey namespace and uses the working copy directly. Rebuild and reinstall the dev script after editing. [Architecture and test scenarios](docs/architecture.md)

For layout or installer changes, also run `npm ci`, `npm run typecheck` and the [browser behavior suite](docs/testing.md): `npx playwright install chromium`, then `npm test` (Chromium; set `PW_FIREFOX=1` to add Firefox). The type check uses JSDoc types in plain JavaScript; nothing is compiled, and the published file stays the source. It uses synthetic pages and blocks external requests.

For a UI change, keep the [hard rules](docs/RULES.md#hard-rules) and check the normal entry point, light and dark modes, and at least one narrow window. For mission-window changes, add a standalone and a same-origin frame check. Mention the game hostname and whether you tested with LSSM v4. Use synthetic data for screenshots and fixtures, or redact player names, mission IDs, locations, and account data.

## Translating

v2's texts live in one file per language in [locales/](locales/): [en.yml](locales/en.yml) is the English source, [de.yml](locales/de.yml) and [nl.yml](locales/nl.yml) follow it. You can edit them without any tools:

1. Open the file for your language on GitHub and click **Edit** (the pencil).
2. Change only the text after the colon. Keep every key (the word before the colon), the indentation and every `{placeholder}` such as `{name}` or `{count}` exactly as they are. Lists (lines starting with `-`) keep their number of items. Put a text in quotes if it starts with `{` or contains `: `.
3. Propose the change as a pull request. The check reports a missing or extra key, a changed placeholder or a YAML mistake with the file and line; `node scripts/check-locales.mjs` runs the same check locally.

A new language is a new file named after the game's language code (for example `fr.yml`) with the same keys as `en.yml`. A key that a file lacks shows the English text.

### v1 (bug fixes only)

- Keep the existing keys. Use the terminology shown in your game edition, including the distinction between layout and installer versions.
- The translation groups are in [the layout translations](src/layout/04-translations.js). Run `node scripts/build-layout.mjs` after editing a part. For a new View menu language, check the Tampermonkey menu labels and language selection in [the installer template](installer.user.js.in) too.
- For any language, you can also open a [translation issue](https://github.com/JanSuerth/LSS-Redesign/issues/new?template=translation.yml) with the locale, game hostname, and proposed wording. [German and Dutch user guides](docs/locales/) live alongside the English README.

## Review and release

Keep generated production artifacts for the [release process](docs/releasing.md). Do not choose a version number or edit changelog headings. Describe user-visible changes in a [release note](changes/README.md) in `changes/` instead; the release workflow assigns the version and writes the [changelog](CHANGELOG.md). Link follow-up decisions to the issue so future contributors can find the reasoning. See the [community guidelines](CODE_OF_CONDUCT.md) and [security reporting instructions](SECURITY.md).
