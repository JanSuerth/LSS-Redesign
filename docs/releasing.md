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

This v1 procedure retires at the first Stable v2 release. The v1 builder then refuses to overwrite the shared installer. Use [v2 channels](#v2-channels) for all subsequent installers.

When you change installer behavior, metadata, or the allowed settings bridge, add a note with `"component": "installer"` in `changes/`. To release the installer, run `node scripts/release.mjs installer` on a release branch from the current `main`. It bumps `installerVersion` in `installer.user.js.in` and writes the Installer changelog and README highlights. Choose a higher package version for Tampermonkey. Installer releases still go through a pull request, so only one may be open at a time.

Run `npm test` for both browser projects.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign SOURCE_COMMIT_SHA PACKAGE_VERSION
node scripts/check.mjs
```

Publish the generated `leitstellenspiel-kartenlayout.user.js` and `release.json` with the source commit reachable from `main`. If the source commit first appears in the release PR, use a merge commit to preserve its SHA. The pinned layout becomes the bundled fallback. Verify the public install URL and the GitHub Pages layout. If both components changed, publish their generated files in the same update.

An installer release can ship a newer bundled layout while leaving the signed Pages channel at its existing version. In that case, Automatic uses the newer bundle until Pages catches up; document the two published channel versions explicitly. Never invent or replace a signature. `build-pages.mjs` still refreshes `docs/layout-catalog.json` for installers up to 1.8.11, which offered older layouts; keep the retained modules it lists.

## Record the release

The layout workflow records the release itself. For an installer package, create a GitHub Release pointing at the publication commit, tagged with the package version, and link the related issues in the release notes.

## v2 channels

[Issue #155](https://github.com/JanSuerth/LSS-Redesign/issues/155) uses GitHub Releases. The v1 Pages pipeline continues to serve v1. A merge to main does not publish v2. After approval, run [Publish v2](../.github/workflows/publish-v2.yml) manually on main, select beta or stable and supply the playtest record above. Start a new run after a failure. The workflow assigns one version per run (`2.0.<run number>`), including gaps for failed runs. To roll back a bad module, revert its source on main and publish a higher version.

Before the first beta, confirm that the protected `pages-release` environment still permits only main, has the existing P-256 signing secret and permits release uploads. The rolling beta prerelease needs replaceable assets. The layout workflow marks v1 releases non-latest to reserve GitHub Latest for v2 stable. The beta tag advances by fast-forward to the build commit before the manifest is replaced. The install paths below exist only after publication.

| Installer | Permanent Tampermonkey install, update and download URL |
| --- | --- |
| LSS-Redesign (Beta) | `https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/lss-redesign-beta.user.js` |
| LSS-Redesign | `https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js` |

The workflow checks the generated installer, publishes the signed release, then pushes only the selected installer to main. If the push fails, the release may already be live. Check main before starting a fresh run. Verify that the raw installer matches the release asset byte for byte. Only the first Stable v2 publication replaces v1 at its existing address. Do not publish a v1 installer there afterwards.

Confirm the update of the existing Tampermonkey entry. Both channels keep the base name, namespace and icon. The localized Beta label identifies the installer even when Stable modules are selected. Import Beta once for versions 2.0.3 and 2.0.4 to enable installer updates. Beta releases continue to update the Beta installer after Stable launches. To change only the modules, use the in-game selector. To change the installer track, import the desired installer and confirm the replacement. Disable development builds before playing.

**Migration from standalone beta 2.0.2:** export the v2 backup in each edition first, disable the separate “LSS-Redesign v2” entry, then import the new installer URL once. Restore those backups in the updated script. The old beta's private storage cannot transfer automatically. Do not run both scripts together. v1 settings are not imported.

Use **LSSR → Redesign → Update channel** to switch channels for the whole installation. The channel in the installer is the initial default. A verified choice persists across reloads and editions, outside settings backups. Each channel has its own verified cache. The version floor applies to the installation channel, and previously verified versions prevent downgrades within each channel. If v2 Stable is unavailable, the player remains on Beta. Reload open pages after a successful change. Tampermonkey updates the installer from its own fixed URL when automatic updates are enabled. This updates the trust anchor independently of signed modules. A newer installer may require an online launch to obtain a module meeting its version floor.

The workflow builds `module.js` and the installer in `.local/v2-release/`, then signs `manifest.json` in a separate Node step. The P-256 signature covers UTF-8 JSON of `["lssr-v2",1,channel,version,sha256]` with the lowercase SHA-256 digest of the module. Never publish the output of the unsigned build step alone. The installer uses only fixed download URLs. It verifies the signature, channel, version floor and digest before execution, including offline. The first launch needs network access. Later launches start from verified cache and check for updates at most every five minutes during normal use. New code runs on the next page load. An existing page is never reloaded by the loader. A failed download leaves the cached release intact. After a failed cold start, another navigation can retry after 30 seconds. A cached module that throws during startup still allows the next scheduled update check. If a site policy blocks dynamic compilation, the game stays native on that page. The loader does not relax site policy.

After publication, install from the channel URL in an isolated profile. Verify the channel and version on the overview and in a mission frame (`data-lssr-channel` and `data-lssr-version` on the root), then repeat with release downloads blocked. The local equivalent uses temporary test keys with `npm test -- tests/v2-release.spec.js` and `npm run test:extension -- release.spec.js`. It does not exercise GitHub redirects or the production signing environment.
