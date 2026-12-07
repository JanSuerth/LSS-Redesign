# Publishing releases

The layout version is in `src/layout/01-core.js` and, after `node scripts/build-layout.mjs`, in the published `src/kartenlayout.js`. The installer version is in `installer.user.js.in`. Tampermonkey checks the generated package's `@version` to determine whether the installer can update. [Release history](../CHANGELOG.md)

## Before publishing

For UI changes, complete the [player checklist](spieltest.md) on the candidate version in the real game when access is available, and link the record in the release issue or PR. Record browser, game edition, layout/installer versions and LSSM status. If real-game access is unavailable, state that explicitly, link the relevant automated fixture/browser results, and name every untested combination. Resolve observed failures in controls, live countdowns or obscured content before publishing. See [testing](testing.md) for automated checks.

## Versions are assigned at release time

Pull requests never choose a version. Each one that changes something players notice adds a note in [changes/](../changes/README.md): the changelog lines, the README highlights, the bump level and, for the layout, the in-game notes in German, English and Dutch. The CI check `node scripts/release.mjs guard` fails a pull request that edits `releaseVersion`, a Layout changelog or README heading, or an in-game release entry by hand. That way, two branches can never claim the same version.

## Publish a layout update

1. Merge the pull requests with their notes into `main`. Merges are built but not published.
2. Start [Release and publish layout](../.github/workflows/publish-layout.yml) on `main`: in Actions, choose **Run workflow**, or run `gh workflow run publish-layout.yml -f release=auto -f playtest=<checklist link or "none, reason">`. `auto` uses the largest `bump` in the notes; `patch`, `minor` or `major` can raise it.
3. The workflow runs `node scripts/release.mjs layout`. It takes the next version after the signed one, writes `releaseVersion`, the in-game notes, the Layout changelog and the README highlights, deletes the collected notes, runs `scripts/check.mjs` and pushes `Release layout <version>` to `main`. It then signs the module in the `main`-only `pages-release` environment using the `LSS_REDESIGN_SIGNING_KEY` secret, commits `docs/layouts/`, `docs/layout-release.json` and `docs/layout-catalog.json`, deploys GitHub Pages, and creates the GitHub Release `layout-v<version>` on the publication commit with the changelog and the real-game check.

Runs are queued one at a time. If `main` moved during a run, the push fails without side effects; start it again. The pull-request checks have already run `npm test`. With `release=none`, the workflow only signs a `releaseVersion` that is in the source but not yet on Pages.

For a manual signing from a maintainer machine (keeping the signing key outside the checkout):

```sh
LSS_REDESIGN_SIGNING_KEY_FILE=/path/to/private-key.pem \
  node scripts/build-pages.mjs SOURCE_COMMIT_SHA
node scripts/check.mjs
```

Commit the updated catalog, `docs/layout-release.json`, and the new immutable module in `docs/layouts/` together and push to `main`. Keep existing immutable modules available. GitHub Actions deploys `docs/` via [Deploy GitHub Pages](../.github/workflows/pages.yml). Verify the Pages manifest and its module at the public URLs and confirm the layout version in the game's View menu.

CI pull-request checks verify releases with the public key only and cannot access `pages-release`.

## Publish an installer update

When you change installer behavior, metadata, or the allowed settings bridge, add a note with `"component": "installer"` in `changes/`. To release the installer, run `node scripts/release.mjs installer` on a release branch from the current `main`. It bumps `installerVersion` in `installer.user.js.in` and writes the Installer changelog and README highlights. Choose a higher package version for Tampermonkey. Installer releases still go through a pull request, so only one may be open at a time.

Run `node scripts/build-catalog.mjs` first to refresh the verified catalog embedded in the installer. The build also embeds `src/version-picker.js`; recovery must remain independent of the selected layout. Run `npm test` for both browser projects, including the actual retained-version scenarios.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign SOURCE_COMMIT_SHA PACKAGE_VERSION
node scripts/check.mjs
```

Publish the generated `leitstellenspiel-kartenlayout.user.js` and `release.json` with the source commit reachable from `main`. If the source commit first appears in the release PR, use a merge commit to preserve its SHA. The pinned layout becomes the bundled fallback. Verify the public install URL and the GitHub Pages layout. If both components changed, publish their generated files in the same update.

An installer release can ship a newer bundled layout while leaving the signed Pages channel at its existing version. In that case, Automatic uses the newer bundle until Pages catches up; document the two published channel versions explicitly. Never invent or replace a signature. For version selection changes, verify the embedded catalog, a pinned older version, fallback, and returning to Automatic. [Catalog protocol](version-selection.md)

## Record the release

The layout workflow records the release itself. For an installer package, create a GitHub Release pointing at the publication commit, tagged with the package version, and link the related issues in the release notes.
