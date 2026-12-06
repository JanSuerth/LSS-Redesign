---
name: lss-release
description: Prepare an LSS-Redesign layout or installer release by following docs/releasing.md - version bumps, changelogs, catalog and installer builds, checks and the release record. Use only when the user asks for a release, version bump or publication.
---

# Prepare a release

`docs/releasing.md` is authoritative. Re-read it before every release; if it disagrees with this skill, follow the document and point out the difference.

## Decide what is released

- **Layout:** `releaseVersion` in `src/layout/01-core.js`, the in-game notes in `src/layout/05-release-notes.js` and the Layout changelog; then `node scripts/build-layout.mjs`.
- **Installer:** the version in `installer.user.js.in` and the Installer changelog. Choose a higher package `@version` so Tampermonkey offers the update.
- **Both:** publish their generated files in the same update.

Generated artifacts (`*.user.js` in the root, `release.json`, `docs/layouts/`, `docs/layout-release.json`, `docs/layout-catalog.json`) are never edited by hand.

## Steps

1. Confirm the UI gate: a linked real-game checklist (`docs/spieltest.md`), or an explicit "no real-game access" record with fixture results and untested combinations.
2. Bump versions and update changelogs and the in-game notes.
3. **Layout:** the merge to `main` runs the signing workflow. Never create, guess or replace a signature, and never read or print signing keys. Manual signing is for the maintainer only, with the key file outside the checkout.
4. **Installer:** `node scripts/build-catalog.mjs`, then `node scripts/build-installer.mjs JanSuerth/LSS-Redesign <SOURCE_COMMIT_SHA> <PACKAGE_VERSION>`.
5. Run the `lss-verify` skill, including both browser projects and the retained-version scenarios.
6. Record the release: README highlights, CHANGELOG, a GitHub Release tagged with the package version or `layout-v<version>`, and linked issues.
7. After publishing, verify the public install URL, the Pages manifest and module, and the version shown in the game's View menu (the player checks the game).

Ask before pushing tags, creating GitHub Releases or merging to `main`.
