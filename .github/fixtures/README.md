# Fixtures

Three files, all from the app **before WP4** — the app that tracked Mind and
Gym and rated them in one rank. The Gym app takes none of that data over
(D214), so each of them is here to prove a refusal or a preservation, not an
import. Do not edit them: their value is that nothing in them was written to
make a test pass.

| File | What it is | What reads it |
|---|---|---|
| `rc2-export.json` | a **real** backup of the first release (format 1, schema 1), exported on a device and supplied by the owner (D46): one day, 9 questions, 9 answers, 1 sport session | `backupCompat.test.ts`: refused as a backup of the earlier version, and nothing changes |
| `rc2-synthetic.json` | a generated profile in the same format with a long history (191 answers, 46 sessions) | `backupCompat.test.ts`; `scripts/verify/update-in-place.mjs`: refused through «Backup importieren» |
| `wp3-update/live-profile.json` | a **full device of the app as it was live before WP4** (format 3, schema 5): every one of its nineteen stores, 22 Gym sessions with 286 sets, 15 runs, 104 answers, 52 Food days | `legacyData.test.ts`: an old database filled with it is exported byte for byte as the old build's own file, and left unchanged; `backupCompat.test.ts`: refused; `update-in-place.mjs`: the device the live build holds when the Gym app takes its address |

What lay here until WP4 block 1b and went with its readers: the frozen
outputs of the rating engine (`stage2/`), the activation fixture of Food's
retirement (`stage4/`), the import files and reports of the exercise-day
metric of Stage 5b (`stage5b/`), the golden replay files of WP3
(`wp3-golden/`, 38 files) and the outputs around the update to WP3
(`wp3-update/`, four files). They are in the history at `2ea4390`.

A check profile of the Gym app — the five states, the fading, a pause, a
streak — and its golden files come with block 2a (`docs/wp4/plan.md`).
