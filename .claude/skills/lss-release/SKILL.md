---
name: lss-release
description: Prepare or promote an LSS-Redesign v2 GitHub release following docs/releasing.md. Use only when the user asks for a release, version bump or publication.
---

# Prepare a release

`docs/releasing.md` is authoritative. Re-read it before every release; if it disagrees with this skill, follow the document and point out the difference.

## Nightly and Stable

1. Read the current release guide. Keep v1 frozen. Never hand-edit generated files, signatures or release versions. Keep the signing key in the main-only `release-signing` environment with `deployment: false`. The `github-pages` environment is for the website. Do not deploy Pages for a game update.
2. Check the release notes in `changes/`, review the diff, run `lss-verify` and record the real-game checklist or explicit fixture-only limitations.
3. Ask before merging, pushing tags, creating GitHub Releases or starting the workflow. Each publication needs approval. Never publish when the user requested preparation only.
4. On main, use Publish v2. Nightly creates a versioned prerelease. Stable requires the exact tested Nightly tag and promotes its verified artifacts. Follow [docs/releasing.md](../../../docs/releasing.md) for inputs and recovery.
5. Verify the public release, signatures, installer, in-game channel and offline startup. Report any unverified combinations.
