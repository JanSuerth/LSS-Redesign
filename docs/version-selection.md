# Layout versions and recovery

Installer 1.8.4 (package 1.8.6) adds **View → Layout version**. Choose **Automatic – latest version** or an older published version, then **Apply and reload**. This reloads only the page where you apply the selection. Existing overview tabs and mission windows keep their running layout until their next load; they are never forcibly reloaded.

The selection is saved per game origin, so the main game and a Police edition can use different versions. A fixed selection survives reloads and installer updates. Returning to Automatic follows the newest compatible verified Pages release, or the bundled layout when Pages is unavailable or older than the bundled version. Automatic does not downgrade the bundled layout.

The initial catalog offers 1.8.4 and 1.8.5. Older files remain available for historical integrity but are not selectable. Newer settings absent from an old layout remain stored for when you return to a newer version. Older versions can lack features or stop matching future game markup; check the affected native controls and LSSM behavior manually.

## Recovery

The picker belongs to the installer, not the chosen layout. **Tampermonkey → LSS-Redesign · Layout version** opens it even if the old layout has no usable View menu. Choose Automatic and apply. This command is also registered in supported mission windows; frame command availability depends on the userscript manager.

The picker reports **Saved selection** separately from **Active** and its source. If a selected module fails to load or verify, the installer uses its bundled layout and shows a warning. The saved selection remains intact. Applying the same selection clears its five-minute failure cooldown; choosing Automatic exits the pin. In Automatic, each new view can retry the latest verified module after a transient failure. The mission window becomes visible while the module is still loading. A missing online catalog does not remove verified embedded/cached choices or a verified saved selection. Use **Refresh version list** to retry discovery.

Installer update checks remain active when pinned. Layout update notifications do not replace the chosen version or repeatedly ask you to reload into the latest layout. No arbitrary version URLs or unsigned scripts can be entered.

## Verification model

`docs/layout-catalog.json` has schema 1 and a `releases` array of the existing schema-1 manifests: `schema`, `version`, `sha256`, `signature`. Each entry's ECDSA P-256 signature covers `JSON.stringify([1, version, sha256])`. The list envelope and ordering are not separately signed; only verified entries can become choices. This reuses the original signatures rather than requiring old modules to be rebuilt. The module URL is derived from the verified version/hash on the fixed Pages host, and loading also requires SHA-256 Subresource Integrity.

The installer supports schema-1 modules from 1.8.4 onwards. Compatibility is enforced by that installer policy and tested against the retained modules, not by unsigned remote metadata. A future incompatible bridge needs a new signed protocol/schema and installer support. Catalog omission is not revocation: a valid saved pin remains loadable offline. Withdrawing a release for a security reason requires an installer policy update or a separately designed signed revocation mechanism.

The global latest-release cache is separate from the per-origin selected manifest. The ordinary page bridge cannot write the selection key; only the installer picker accepts selections after verification. A copied, forged, too-old or invalid signed manifest cannot bypass verification. The bundled catalog in the installer provides known choices without a successful catalog fetch.

## Release maintenance

Run `node scripts/build-catalog.mjs` with full Git history. It recovers historical signed manifests, verifies signatures and module hashes, rejects conflicting same-version modules, and writes the supported catalog deterministically. It needs only the public key. `build-pages.mjs` runs it after signing a new release. Commit the catalog with the manifest/module and preserve all immutable modules.

Build an installer after updating the catalog to refresh its embedded offline choices. The template includes `src/version-picker.js` at build time. An installer-only release may bundle a newer layout source while retaining the existing signed Pages manifest; the bundled version then wins in Automatic until a newer signed release is available. The package version must increase so Tampermonkey offers the installer update. See [releasing](releasing.md).

The browser suite uses the actual retained 1.8.4/1.8.5 modules and test-only signatures. It covers downgrade/reload, mission frames, origin isolation, return to Automatic, missing/tampered catalogs, invalid pins, SRI fallback, recovery without View, and installer updates while pinned. Real game markup, actual Tampermonkey storage/menus and the real LSSM extension still require the [manual acceptance checks](testing.md). Design and implementation: [#7](https://github.com/JanSuerth/LSS-Redesign/issues/7).
