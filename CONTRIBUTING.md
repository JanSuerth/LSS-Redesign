# Contributing to LSS-Redesign

Player reports, translations, documentation, and code are welcome. Use the language you are comfortable with. When feasible, add a short English summary so contributors from other game editions can follow.

## Find work

1. Search [open issues](https://github.com/JanSuerth/LSS-Redesign/issues).
2. For a larger change, add the use case and approach to the relevant issue so others can coordinate there.
3. Fork the repository, create a branch, and open a pull request against `main`. Link the issue, describe what changed, and include what you actually tested.

## Track work

For questions, use [Q&A](https://github.com/JanSuerth/LSS-Redesign/discussions/categories/q-a). Discuss early proposals in [Ideas](https://github.com/JanSuerth/LSS-Redesign/discussions/categories/ideas) and share player feedback in [General](https://github.com/JanSuerth/LSS-Redesign/discussions/categories/general). Keep actionable reports and decisions in issues. Follow [SECURITY.md](SECURITY.md) for private reports.

Maintainers use the native issue status as the source of truth. Contributors without write access can leave a short comment to claim work or request a status update.

1. **Backlog** — Search first. Open an issue for untracked work. Check for duplicates, choose the native Bug, Feature or Task type and an area label, choose a milestone for a shared goal and remove `status: needs triage`. Use `status: needs reproduction` for missing evidence.
2. **Todo** — Mark agreed work ready. Add separately deliverable tasks as native sub-issues. Use **Blocked by** for actual prerequisites. Mark blocked work with `status: blocked` so it appears in the Blocked view. Remove the blocker when resolved.
3. **In progress** — Assign the person doing the work and set this status at the start. Assignment alone can leave it at Todo. If work pauses, record the next step and return unclaimed, ready work to Todo.
4. **In review** — Link a ready PR with `Closes #123` only for full resolution. Use `Refs #123` for partial work, explain what remains and keep the parent in progress. Check the linked issue after changing draft or review state.
5. **Done** — Verify that merging into the default branch closed the resolved issue. Check remaining children before closing an epic. Use the appropriate closing reason for duplicates and declined work.

Maintainers use the [LSS-Redesign project](https://github.com/users/JanSuerth/projects/1) to plan work. Check that each issue appears once. Set Priority (P0 urgent through P3 optional), Size (XS through XL) and Area during triage. Review cycle time and backlog growth in Insights when enough history exists.

Quick filters for maintainers include [unassigned](https://github.com/JanSuerth/LSS-Redesign/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee), [blocked](https://github.com/JanSuerth/LSS-Redesign/issues?q=is%3Aissue+is%3Aopen+%28is%3Ablocked+OR+label%3A%22status%3A+blocked%22%29) and [active](https://github.com/JanSuerth/LSS-Redesign/issues?q=is%3Aissue+is%3Aopen+status%3A%22In+progress%22).

## Develop locally

Use Git with full history and Node.js 24 LTS. Start at [src/v2/main.ts](src/v2/main.ts) and put each module in its own folder under [src/v2/modules/](src/v2/modules/). The v1 sources and published artifacts are frozen.

```sh
npm ci
node scripts/check.mts
npm run typecheck
node scripts/build-v2.mts
```

The v2 runtime, Node tools and Playwright tests use TypeScript. `npm run typecheck` also runs the existing check of the frozen v1 JavaScript. See the [v2 runtime notes](docs/architecture.md#v2-runtime) for source imports and the build.

Open `.local/lss-redesign-v2.dev.user.js` in Tampermonkey or paste it into a new userscript. Enable it in a test profile or temporarily pause the production script in that profile to avoid applying both layouts. The development build has a separate Tampermonkey namespace and uses the working copy directly. Rebuild and reinstall the dev script after editing. [Architecture and test scenarios](docs/architecture.md)

Run `npx playwright install chromium` and then `npm test` for the [browser behavior suite](docs/testing.md). It uses synthetic pages and blocks external requests. Set `PW_FIREFOX=1` to add Firefox. For injection timing or frame changes, also run `npm run test:extension` in real Tampermonkey. For installer changes, include the [release checks](docs/releasing.md#v2-channels).

For a UI change, keep the [hard rules](docs/RULES.md#hard-rules) and check the normal entry point, light and dark modes, and at least one narrow window. For mission-window changes, add a standalone and a same-origin frame check. Mention the game hostname and whether you tested with LSSM v4. Use synthetic data for screenshots and fixtures, or redact player names, mission IDs, locations, and account data.

## Translating

v2's texts live in one file per language in [locales/](locales/): [en.yml](locales/en.yml) is the English source, [de.yml](locales/de.yml) and [nl.yml](locales/nl.yml) follow it. You can edit them without any tools:

1. Open the file for your language on GitHub and click **Edit** (the pencil).
2. Change only the text after the colon. Keep every key (the word before the colon), the indentation and every `{placeholder}` such as `{name}` or `{count}` exactly as they are. Lists (lines starting with `-`) keep their number of items. Put a text in quotes if it starts with `{` or contains `: `.
3. Propose the change as a pull request. The check reports a missing or extra key, a changed placeholder or a YAML mistake with the file and line; `node scripts/check-locales.mts` runs the same check locally.

A new language is a new file named after the game's language code (for example `fr.yml`) with the same keys as `en.yml`. A key that a file lacks shows the English text.

For any language, you can also open a [translation issue](https://github.com/JanSuerth/LSS-Redesign/issues/new?template=translation.yml) with the locale, game hostname, and proposed wording. [German and Dutch user guides](docs/locales/) live alongside the English README.

## Review and release

GitHub Releases delivers Stable and Nightly modules. Tampermonkey updates the [installer](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) separately. GitHub Pages publishes only the website and retains old assets for existing v1 installations. The `release-signing` environment is restricted to `main` and uses `deployment: false` for signing. See [docs/releasing.md](docs/releasing.md) for the approval and publishing steps.

Leave generated production artifacts to the release workflow. Do not choose a version number or edit changelog headings. Describe user-visible changes in a [release note](changes/README.md) in `changes/` instead; the release workflow assigns the version. Link follow-up decisions to the issue so future contributors can find the reasoning. See the [community guidelines](CODE_OF_CONDUCT.md) and [security reporting instructions](SECURITY.md).
