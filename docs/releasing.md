# Publishing LSS-Redesign v2

[Issue #155](https://github.com/JanSuerth/LSS-Redesign/issues/155) tracks the release channels. v1 is frozen. Keep the existing Pages assets available to older installations. Never publish another v1 package or layout. GitHub Pages serves the landing page and icon independently of game updates.

## Before publishing

For UI changes, complete the [player checklist](spieltest.md) on the candidate version in the real game when access is available, and link the record in the release issue or PR. Record browser, game edition, layout/installer versions and LSSM status. If real-game access is unavailable, state that explicitly, link the relevant automated fixture/browser results, and name every untested combination. Resolve observed failures in controls, live countdowns or obscured content before publishing. See [testing](testing.md) for automated checks.

## GitHub Releases

1. Add a player-facing note under `changes/`. Run the source, Chromium and Tampermonkey checks and review the change. A merge to main does not publish it.
2. With explicit approval, run [Publish v2](../.github/workflows/publish-v2.yml) on main. Select Stable for the initial migration. Subsequent previews use Beta. Record the playtest above. The protected `pages-release` environment supplies the signing key without creating a deployment record.
3. Beta updates the rolling GitHub prerelease tagged `beta`. Stable publishes a versioned release marked Latest and updates the shared installer. Check the exact main commit before dispatch. The workflow currently builds from main for both channels. Start a fresh run after failure and inspect the release assets first if the final push failed.
4. Verify the signed assets and installer after publication. Confirm the old Beta 2.0.5 URL serves identical installer bytes and redirects future updates through the canonical metadata. To roll back, revert and publish a higher version.

## v2 channels

[Install LSS-Redesign](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) once. Tampermonkey updates the installer separately. Its version sets the minimum accepted module version. Stable reads GitHub Latest. Beta checks both Latest and the beta prerelease, retaining its preference when Stable is newer. A manual switch to Stable can select an older Stable release. Downgrades within each channel are rejected. Settings are shared across channels. v1 preferences are not imported.

The workflow builds `module.js` and, for Stable, the installer in `.local/v2-release/`, then signs `manifest.json` in a separate Node step. The P-256 signature covers UTF-8 JSON of `["lssr-v2",1,channel,version,sha256]` with the lowercase SHA-256 digest of the module. Never publish the output of the unsigned build step alone. The installer uses only fixed download URLs. It verifies the signature, channel, version floor and digest before execution, including offline. The first launch needs network access. Later launches start from verified cache and check for updates at most every five minutes during normal use. New code runs on the next page load. An existing page is never reloaded by the loader. A failed download leaves the cached release intact. After a failed cold start, another navigation can retry after 30 seconds. A cached module that throws during startup still allows the next scheduled update check. If a site policy blocks dynamic compilation, the game stays native on that page. The loader does not relax site policy.

After publication, install from the shared URL in an isolated profile. Verify the channel and version on the overview and in a mission frame (`data-lssr-channel` and `data-lssr-version` on the root), then repeat with release downloads blocked. The local equivalent uses temporary test keys with `npm test -- tests/v2-release.spec.js` and `npm run test:extension -- release.spec.js`. It does not exercise GitHub redirects or the production signing environment.
