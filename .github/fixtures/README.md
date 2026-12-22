# Fixtures

Three files from the app **before WP4** — the app that tracked Mind and
Gym and rated them in one rank — and, below them, the golden files of the
Gym app's check profile. The Gym app takes none of that data over
(D214), so each of the three is here to prove a refusal or a preservation,
not an import. Do not edit them: their value is that nothing in them was written to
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

## The check profile of the Gym app (`wp4-profile/`, WP4 block 2a)

These five files are different in kind: they are **what the app derives**,
not what a device stored. The profile itself is code —
`checkProfileFile(today)` in `src/core/backup/checkProfile.ts`, a backup
written in weeks back from the day it is made for: thirteen exercises over
ten weeks, all six states of a muscle group, one group overdue on its way
to red and one all the way there, a pause that holds the first one back, an
uneven group, a weekly target raised from three to four and a streak of
held and full weeks.

| File | What it is |
|---|---|
| `wp4-profile/made-2026-12-09-read-2026-12-09.json` | the profile made for 9 December 2026, read on that day: the ten states with their figures and fading, «Leistungstrend» and «Stärkster», every exercise's trend with the days it compares, the records, the weeks of the streak |
| `…-read-2026-12-10.json`, `…-16`, `…-23`, `…-31` | the same data read 1, 7, 14 and 22 days later, with no workout added: a rise fades, one group after another is overdue, the figures stand until then, the streak ends |

`src/storage/services/checkProfile.test.ts` imports the profile through
the backup, reads it through the loaders the screens use and compares the
result with these files, bit for bit (`canonicalJson`). A change of a
figure here is a change of the rule (D219 to D222) and needs a decision;
after one, write them anew and read the diff:

```
UPDATE_GOLDEN=1 npx vitest run --project berlin src/storage/services/checkProfile.test.ts
```

The preview's «Prüfdaten» of block 2b are this profile, made for the day
it is loaded on.
