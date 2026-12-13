# Release notes for the next release

A pull request never chooses a version number. Describe a player-visible change in a new file here instead, named after the branch or issue, for example `changes/85-first-responder.json`. The file names differ between branches, so the notes never conflict. The [release workflow](../docs/releasing.md) assigns the version and includes changed changelog lines since the last Stable tag in the GitHub release. The files remain in Git.

```json
{
  "component": "layout",
  "bump": "minor",
  "changelog": ["Mission window: First Responder buttons in the dispatch bar (#85). …"],
  "readme": ["Mission window: First Responder buttons that select and dispatch the first matching vehicle."],
  "notes": {
    "de": ["Neu: First Responder im Einsatzfenster. …"],
    "en": ["New: First Responder in the mission window. …"],
    "nl": ["Nieuw: First Responder in het inzetvenster. …"]
  }
}
```

| Field | Meaning |
|---|---|
| `component` | `layout` or `installer`. A change to both needs one file per component. |
| `bump` | Optional, `patch` by default. `minor` for a new feature, `major` for a break. Retained for compatibility. v2 uses the Nightly run number. |
| `changelog` | Lines for GitHub release notes, in full detail. Link the issue. |
| `readme` | Short highlights for the README. |
| `notes` | Optional, layout only. The in-game notes in German, English and Dutch. Leave them out for changes players do not notice; the notes then do not reappear after the update. |

Each entry is a single line of text. `node scripts/check.mjs` validates the files.
