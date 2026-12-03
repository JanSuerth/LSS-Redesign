# Publishing releases

The layout version is in `src/kartenlayout.js`. The installer version is in `installer.user.js.in`. Tampermonkey checks the generated package's `@version` to determine whether the installer can update. [Release history](../CHANGELOG.md)

## Publish a layout update

1. Bump `releaseVersion` in the layout source and update the in-game notes and the Layout changelog.
2. Commit the source revision. Build a signed module from that exact commit.

```sh
LSS_REDESIGN_SIGNING_KEY_FILE=/path/to/private-key.pem \
  node scripts/build-pages.mjs SOURCE_COMMIT_SHA
```

3. Run `node scripts/check.mjs`. Commit the updated `docs/layout-release.json` and the new module in `docs/layouts/` together. Keep existing immutable modules available.
4. Publish via `main` and verify the Pages manifest and its module at the public URLs. Confirm the layout version in the game's View menu.

Use the private signing key on a maintainer's machine and keep it outside the checkout. CI verifies releases with the public key only. GitHub Pages serves the files in `docs/` from `main`.

## Publish an installer update

When you change installer behavior, metadata, or the allowed settings bridge, bump its version and update the Installer changelog. Choose a higher package version for Tampermonkey.

```sh
node scripts/build-installer.mjs JanSuerth/LSS-Redesign SOURCE_COMMIT_SHA PACKAGE_VERSION
node scripts/check.mjs
```

Publish the generated `leitstellenspiel-kartenlayout.user.js` and `release.json` with the source commit reachable from `main`. The pinned layout becomes the bundled fallback. Verify the public install URL and the GitHub Pages layout. If both components changed, publish their generated files in the same update.

## Record the release

Add the highlights for each component to the README and the full changes to the changelog. Create a GitHub Release pointing at the publication commit. Use the higher package version for the tag when publishing an installer package. For a layout-only release, use a `layout-v<version>` tag. Link the related issues in the release notes.
