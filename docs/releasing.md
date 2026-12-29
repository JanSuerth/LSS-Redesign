# Publishing LSS-Redesign v2

[Issue #155](https://github.com/JanSuerth/LSS-Redesign/issues/155) tracks the release channels. v1 is frozen. Keep the existing Pages assets available to older installations. Never publish another v1 package or layout. GitHub Pages serves the landing page and icon independently of game updates.

## Website and signing

- [GitHub Pages](https://jansuerth.github.io/LSS-Redesign/) hosts the project website. The `github-pages` environment records website deployments. Only changes to the landing page or icon trigger an automatic deployment.
- GitHub Releases delivers Stable and Nightly modules. The **Publish v2** job uses the `release-signing` environment restricted to the `main` branch with administrator bypass disabled. A merge alone never publishes a game update. The publish job uses `deployment: false`, so signing creates no deployment record.
- Tampermonkey checks the installer at its existing raw GitHub URL. Module updates do not depend on the website.

## Before publishing

For UI changes, complete the [player checklist](spieltest.md) on the candidate version in the real game when access is available, and link the record in the release issue or PR. Record browser, game edition, layout/installer versions and LSSM status. If real-game access is unavailable, state that explicitly, link the relevant automated fixture/browser results, and name every untested combination. Resolve observed failures in controls, live countdowns or obscured content before publishing. See [testing](testing.md) for automated checks.

## GitHub Releases

The Nightly build uses the same player-facing lines for the signed module and the release notes. The overview remembers the sorted notes by content, so a promotion or a change in ordering does not reopen the changelog. Edits to the GitHub release after publication do not change the offline copy.

Use [Publish v2](../.github/workflows/publish-v2.yml) on main with explicit approval for each publication. Include the playtest record above. Nightly is a channel name. There is no scheduled release. Merging a pull request does not publish a game update.

1. Add player-facing changes in [changes/](../changes/README.md). Run the source checks, Chromium and Tampermonkey tests and review the change.
2. Select **nightly** and leave the candidate blank. The workflow assigns `2.0.N` using the run number, creates a new prerelease tagged `v2.0.N-nightly` and leaves Latest alone. The generated GitHub release notes include all changed notes since the previous Stable source tag. The one-time migration completed with [v2.0.6](https://github.com/JanSuerth/LSS-Redesign/releases/tag/v2.0.6). Always supply the Nightly tag for Stable.
3. Test that exact Nightly. Record its tag. Fixes go into a new Nightly.
4. To promote, select **stable** and enter the exact Nightly tag. The workflow checks the published prerelease, its source commit on main, version, both signatures and the downloaded artifacts. It signs the same module for Stable, publishes `v2.0.N` as Latest at that commit, and pushes a new installer branch only if its code or metadata changed. Module-only releases keep the installer version and bytes unchanged. Later changes on main are excluded. Both tags remain accessible.
5. If the installer changed, use **Open installer PR** in the run summary to open a pull request as a maintainer. The workflow only creates the branch. Verify that only the two installer paths changed and both match the latest Stable asset byte for byte. Close superseded installer PRs. Wait for the required checks and squash merge before the next release.
6. Check the GitHub release assets, public install URL, channel selection and offline reload. Confirm the old Beta 2.0.5 update URL serves identical bytes. If Latest is already v2 and the installer push failed, do not repeat the migration. Download `lss-redesign-v2.user.js` from that exact Stable tag. Reproduce the installer from its tagged source and the previously published installer, then compare bytes. On current main, copy the verified asset to both `leitstellenspiel-kartenlayout.user.js` and `lss-redesign-beta.user.js` and to `.local/v2-release/lss-redesign-v2.user.js`. Run `node scripts/check.mts --v2-installer`, review the diff, and submit only the two installer paths through a new pull request. Never move or overwrite a published tag. Roll back changes in a new Nightly with a higher version.

## v2 channels

[Install LSS-Redesign](https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js) once. Tampermonkey updates the installer separately. Its version sets the minimum accepted module version. Stable reads GitHub Latest. Nightly also checks the 30 most recent GitHub releases for the highest published `v2.0.N-nightly` prerelease. It only constructs download URLs from validated numeric versions. When versions tie, Stable wins. The Nightly preference stays selected. A saved Beta preference maps to Nightly. Each channel has its own verified cache. Downgrades within a channel are rejected. Settings are shared across channels. v1 preferences are not imported.

Only the signing step receives `LSS_REDESIGN_SIGNING_KEY` from `release-signing`. Before changing this environment, check its branch policy and [signing boundary](../SECURITY.md#signing-boundary). The signing step uses Node built-ins. The P-256 module signature covers the UTF-8 JSON array `["lssr-v2",1,channel,version,sha256]`. A separate Nightly signature binds the version, commit and SHA-256 digests of the module, candidate installer (`installer.txt`) and release notes. The installer passes the authenticated channel to the same module bytes at runtime. Never publish an unsigned build.

The first launch needs network access. Later launches verify cached code and normally check for updates every five minutes. The Nightly release list is cached for one hour to limit shared GitHub API usage. Explicit checks bypass this cache. If GitHub cannot be reached, verified cached releases remain selectable. A failed manual check reports the channel as unavailable. Disable automatic module checks in **LSSR → Language & updates** to keep using verified cached code. Explicit checks, channel changes and repair of a missing or invalid cache can still make requests. Tampermonkey manages installer updates separately. A verified download takes effect on the next page load.

After publication, install from the shared URL in an isolated profile. Verify the channel and version on the overview and in a mission frame, then repeat with release downloads blocked. The local equivalent uses temporary test keys with `npm test -- tests/v2-release.spec.ts tests/v2-promotion.spec.ts tests/v2-channel.spec.ts` and `npm run test:extension -- release.spec.ts`. It does not exercise GitHub redirects or the production signing environment.
