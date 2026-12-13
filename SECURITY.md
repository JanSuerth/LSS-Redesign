# Reporting a security or privacy issue

Use **Security → Report a vulnerability** on GitHub if private reporting is available. If it is unavailable, open an issue titled **Request for a private security contact** with only a request for a private channel. Share the technical details once a maintainer provides that channel. [GitHub Security](https://github.com/JanSuerth/LSS-Redesign/security) · [Open an issue](https://github.com/JanSuerth/LSS-Redesign/issues/new/choose)

Include the installer version, module version, browser, and a minimal example using test data. Redact cookies, tokens, account IDs, mission IDs, real locations, and signing material. The [release guide](docs/releasing.md) covers the signed GitHub Release modules and verified offline cache.

## Signing boundary

The `release-signing` GitHub Actions environment limits signing to the `main` branch. Administrator bypass is disabled. A branch restriction alone does not require independent review. Changes to workflows on `main` and code that runs in the signing job are sensitive. Review them before merging. Only the signing step receives the private key. Keep it out of repository secrets, logs, artifacts and pull requests. The public verification key is pinned in `pages-public-key.json`. Changing it would require coordinating installer updates.

The `github-pages` environment publishes site files and has no role in signing. No GitHub deployment is created by the release workflow.

## v2 installer updates

The module signature authenticates the module, not the installer that verifies it. Tampermonkey downloads installer updates from the selected file on GitHub main. A compromised publisher could replace the verification key, permissions or code. Review changes to the installer, its host list and the publishing workflow. Do not rely on a permission prompt for every update. In a synthetic v1 to v2 upgrade, Tampermonkey 5.5.1 asked for confirmation. Users who prefer manual review can disable automatic updates for this script in Tampermonkey. Signed module checks continue independently.
