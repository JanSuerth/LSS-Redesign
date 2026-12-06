# Publishing releases

The layout version is in `src/layout/01-core.js` and, after `node scripts/build-layout.mjs`, in the published `src/kartenlayout.js`. The installer version is in `installer.user.js.in`. Tampermonkey checks the generated package's `@version` to determine whether the installer can update. [Release history](../CHANGELOG.md)

## Before publishing

For UI changes, complete the [player checklist](spieltest.md) on the candidate version in the real game when access is available, and link the record in the release issue or PR. Record browser, game edition, layout/installer versions and LSSM status. If real-game access is unavailable, state that explicitly, link the relevant automated fixture/browser results, and name every untested combination. Resolve observed failures in controls, live countdowns or obscured content before publishing. See [testing](testing.md) for automated checks.

## Publish a layout update

1. Bump `releaseVersion` in `src/layout/01-core.js`, update the in-game notes in `src/layout/05-release-notes.js` and the Layout changelog, then run `node scripts/build-layout.mjs`. If the release pull request leaves the joined file out, the publish workflow builds and commits it on `main` before signing. Release and installer builds refuse a commit whose `src/kartenlayout.js` does not match its parts, so build the installer from that commit or a later one.
2. Merge the source change into `main`. When `releaseVersion` differs from `docs/layout-release.json`, the [Publish signed Pages layout](../.github/workflows/publish-layout.yml) workflow signs the module in the `main`-only `pages-release` environment using the `LSS_REDESIGN_SIGNING_KEY` secret, commits `docs/layouts/`, `docs/layout-release.json`, and `docs/layout-catalog.json`, runs `scripts/check.mjs`, and deploys GitHub Pages. Merges without a version bump are skipped. The pull-request checks have already run `npm test`.

For a manual release from a maintainer machine (keeping the signing key outside the checkout):

```sh
LSS_REDESIGN_SIGNING_KEY_FILE=/path/to/private-key.pem \
  node scripts/build-pages.mjs SOURCE_COMMIT_SHA
node scripts/check.mjs
```

Commit the updated catalog, `docs/layout-release.json`, and the new immutable module in `docs/layouts/` together and push to `main`. Keep existing immutable modules available. GitHub Actions deploys `docs/` via [Deploy GitHub Pages](../.github/workflows/pages.yml). Verify the Pages manifest and its module at the public URLs and confirm the layout version in the game's View menu.

CI pull-request checks verify releases with the public key only and cannot access `pages-release`.

## Publish an installer update

When you change installer behavior, metadata, or the allowed settings bridge, bump its version and update the Installer changelog. Choose a higher package version for Tampermonkey.

Run `node scripts/build-catalog.mjs` first to refresh the verified catalog embedded in the installer. The build also embeds `src/version-picker.js`; recovery must remain independent of the selected layout. Run `npm test` for both browser projects, including the actual retained-version scenarios.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign SOURCE_COMMIT_SHA PACKAGE_VERSION
node scripts/check.mjs
```

Publish the generated `leitstellenspiel-kartenlayout.user.js` and `release.json` with the source commit reachable from `main`. If the source commit first appears in the release PR, use a merge commit to preserve its SHA. The pinned layout becomes the bundled fallback. Verify the public install URL and the GitHub Pages layout. If both components changed, publish their generated files in the same update.

An installer release can ship a newer bundled layout while leaving the signed Pages channel at its existing version. In that case, Automatic uses the newer bundle until Pages catches up; document the two published channel versions explicitly. Never invent or replace a signature. For version selection changes, verify the embedded catalog, a pinned older version, fallback, and returning to Automatic. [Catalog protocol](version-selection.md)

## Record the release

Add the highlights for each component to the README and the full changes to the changelog. Create a GitHub Release pointing at the publication commit. Use the higher package version for the tag when publishing an installer package. For a layout-only release, use a `layout-v<version>` tag. Link the related issues in the release notes.
