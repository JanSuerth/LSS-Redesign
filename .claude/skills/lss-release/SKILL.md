---
name: lss-release
description: Prepare an LSS-Redesign layout or installer release by following docs/releasing.md - release notes in changes/, the release workflow, installer builds, checks and the release record. Use only when the user asks for a release, version bump or publication.
---

# Prepare a release

`docs/releasing.md` is authoritative. Re-read it before every release; if it disagrees with this skill, follow the document and point out the difference.

## Versions are never chosen in a pull request

Feature and fix branches add a note in `changes/` (format in `changes/README.md`) and leave `releaseVersion`, `installerVersion`, the changelog headings, the README highlights and the in-game release entries alone. CI enforces this for the layout. `node scripts/release.mjs` assigns the version at release time.

Generated artifacts (`*.user.js` in the root, `release.json`, `docs/layouts/`, `docs/layout-release.json`, `docs/layout-catalog.json`) are never edited by hand.

## Layout

1. Confirm the UI gate: a linked real-game checklist (`docs/spieltest.md`), or an explicit "no real-game access" record with fixture results and untested combinations.
2. Check that `main` has the notes to release: `node scripts/release.mjs check`.
3. Ask the user before starting the workflow, then run `gh workflow run publish-layout.yml -f release=auto -f playtest="<link or 'none, reason'>"` on `main`. The workflow assigns the version, commits the release, signs, deploys and creates the `layout-v<version>` GitHub Release. Never create, guess or replace a signature, and never read or print signing keys.
4. If the run fails because `main` moved, start it again.

## Installer

1. On a branch from the current `main`, run `node scripts/release.mjs installer`, then `node scripts/build-catalog.mjs` and `node scripts/build-installer.mjs JanSuerth/LSS-Redesign <SOURCE_COMMIT_SHA> <PACKAGE_VERSION>` with a higher package version.
2. Run the `lss-verify` skill, including both browser projects and the retained-version scenarios.
3. Open the pull request. Only one installer release may be open at a time. After the merge, create the GitHub Release tagged with the package version and link the issues.

## After publishing

Verify the public install URL, the Pages manifest and module, and the version shown in the game's View menu (the player checks the game).

Ask before starting the release workflow, pushing tags, creating GitHub Releases or merging to `main`.
