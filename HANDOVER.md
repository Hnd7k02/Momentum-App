# Handover — Momentum: a Gym app in the making; WP4 at STOP 1b

Current state, status and next work. Durable rules are in
[`CLAUDE.md`](CLAUDE.md); the reasoning behind individual choices is in
[`docs/decisions.md`](docs/decisions.md) (D1–D217; WP4 begins at D205). This
file does not repeat either — it says where things stand.

**What is live is still the app of WP3** — Mind and Gym, one rank — on the
default branch. WP4 turns Momentum into a Gym app on its own branch and
reaches the default branch only at the owner's word. The handover of the
live app, as it stood when WP4 began, is kept whole in
[`docs/wp3/HANDOVER-vor-wp4.md`](docs/wp3/HANDOVER-vor-wp4.md): how the
rating, the Boss, Mind, Laufen and Food worked, stage by stage. None of
that code is on the WP4 branch any more.

## Repository state

| | |
|---|---|
| Default branch | `claude/momentum-pwa-spec-j82dhm` at `f42823f` (D204) — **live**, the only branch Pages deploys from. Untouched by WP4. |
| WP4 | `claude/momentum-wp4`, fast-forwarded at every STOP (D213). Block 1b was built on `claude/momentum-wp4-block-1b`. |
| Preview | `Hnd7k02/Momentum-preview`, `main`, published by Pages at <https://hnd7k02.github.io/Momentum-preview/>. A build with `VITE_MOMENTUM_PREVIEW=1`, `VITE_MOMENTUM_DB=momentum-gym-preview-1b` and the base `/Momentum-preview/`. **Block 1b could not push there** (no write access in that run): see `docs/wp4/stop-berichte/stop-1b.md`. |
| Blocks done | 0 (inventory, contract, plan), 1a (shell, one design, edge to edge), **1b (take-down, data path, introduction)** |
| Next | **2a** — the core: K1, K2, K3, K4, a check profile. No new interface. |
| Database | `momentum-gym` (`storage/db.ts`); the preview's has a name of its own per block |
| `SCHEMA_VERSION` | **6** — the first version of the new database: eight stores, created in one step |
| `BACKUP_FORMAT_VERSION` | **4** — eight collections, every record checked; formats 1 to 3 are refused |
| Write window | `SESSION_WINDOW_DAYS` **1** — today and yesterday (K11 makes it seven, block 5) |
| Exercise-day metric | `GYM_METRIC`: the best working set, divisor 30, median (D150, D175) — K1 replaces it in block 2a |
| Working tree | clean at the commit this file was committed in |

## The app as it stands after block 1b

```
src/
  app/         the shell: places and addresses (route.ts), the storage hook
               (useMomentum.ts), Back layers, stillness, the update notice,
               the preview flag
  components/  Card, Row, Button, Sheet (two heights, drafts), Toast, the
               stage header, icons, the flat body
  core/
    backup/    format 4: the file and its whole validation
    config/    constants; closure.ts — the write rule and the Monday rule;
               snapshot.ts — what a snapshot carries
    dates/     date keys and ISO weeks, anchored at midday
    gym/       catalogue (134 entries), search, load, weight (kg | lb),
               metric, performance (the pipeline), volume, muscles, week
    model/     the records of the eight stores
    pause/     the rules of a pause
    streaks/   the week streak of WP3, the starting point for K4
  features/
    onboarding/  the introduction, variant A
    home/        Home: stage, figures, the card, the dock
    places/      Pläne, Erfolge (empty), Einstellungen, Muskelgruppen
    gym/         the workout, the picker, plans, the rows, the sheet, the
                 exercise detail, charts, muscleState.ts
    body/        the 3D viewer
    measure/     the measuring display
    backup/, pause/
  storage/
    db.ts            the one module that talks to the app's database
    legacyData.ts    the one module that reads the database before WP4
    configService.ts the snapshot log
    repositories/    settings, configSnapshots, gym (exercises, plans,
                     sessions, sets), weight, pauses
    services/        configuration (introduction, weekly target), writeRule,
                     trainingWeek, gym, trainingPlan, pause, backup
```

**What is stored**: settings (language, first day, weekly target, unit,
the warm-up hint, when the introduction was finished), snapshots, the
exercise records, plans, sessions, sets, weight entries, pauses. **What is
derived**, each time: an exercise-day's value, a group's change and state,
the trend, the week against its target. Streak, records and milestones do
not exist yet.

**What the screens do** has not changed since 1a, except that everything
they read comes from the new database: Home shows the body and the four
rows by the rules of WP3 (`muscleState.ts`: 30 days, the band −2 % to
+1 %); Muskelgruppen is the screen of WP3 under a stage header; the
workout, the picker and the plan editor are WP3's; Erfolge is an empty
state; Einstellungen holds the weekly target, the unit, the pause planner,
the backup, the language, the measuring display, the credits and, in the
preview, the rehearsal of the introduction.

### What block 1b removed, in numbers

| | before (STOP 1a) | after | |
|---|---|---|---|
| source files under `src/` (without tests) | 231 | 148 | −83 |
| lines in them | 48 391 | 26 988 | −44 % |
| test files | 149 | 76 | |
| lines of tests and their fixtures | 36 421 | 13 777 | |
| unit tests | 2499 | 1192 | |
| translation keys per language | 765 + 44 new | 378 | 431 removed |
| stores | 19 | 8 | |
| browser suites that run | 3 of 44 | 6 of 6 | 17 gone, 31 scripts parked in `scripts/verify/wp3/` |
| files under `.github/fixtures/` | 61, 6.4 MB | 4, 0.3 MB (three of data and a README) | |
| the app's own script | — | 416 kB (`index-*.js`), beside the viewer's 878 kB | |

The list by name is in D215 and in `docs/wp4/stop-berichte/stop-1b.md`.

## Invariants future changes must preserve

Beyond `CLAUDE.md`, the things a later block could break without a test
turning red at once:

- **`momentum` is never opened with a version, created, written or
  deleted** — not by the app, not by a test, not by a suite. `databaseName()`
  refuses the name; `legacyData.ts` is the one reader. `update-in-place.mjs`
  compares the old database byte for byte around the update.
- **The legacy export is the old build's file, byte for byte**: the
  envelope's key order, the nineteen collections in the old order, `byId`
  with `localeCompare` as the old build sorted, two-space JSON and a final
  line break. A "tidier" file is a different file.
- **A day before the first snapshot has no configuration.** Do not give
  the readers a fallback to "the earliest snapshot" again: a write there
  would date the app's start before its introduction.
- **The weekly target lives in two places on purpose**: the settings hold
  today's value, the snapshots what each week was lived under. A screen
  that judges a past week reads `weekTargetOn`, never the settings.
- **A backup is checked against itself.** A new stored field means a new
  line in `core/backup/format.ts` in the same change, and a missing
  collection stays a broken file.
- **Two exports of one profile are the same bytes**: records are ordered by
  id by code unit, and every record's keys stand in the order its writer
  gives them. Do not sort with `localeCompare` in the new format.
- **The introduction writes once, at its end.** A rehearsal in the preview
  is the same component with an `onFinish` that stores nothing.
- **The service worker precaches past the HTTP cache** (`cache: 'reload'`,
  D217). Without it a worker installed within ten minutes of the page's
  last fetch of the shell serves the previous build's `index.html` for good.
- **Loads do not write** (`changes.test.ts`, `loadsDoNotWrite`): on a
  device that is set up, no loader of Home, Muskelgruppen, the sheet,
  Pläne, Einstellungen or the workout writes — not even on its first round.

## Open product decisions — do not invent these

The open points O1 to O11 and the questions of STOP 0 are answered (D205);
what each block needs of them is in `docs/wp4/plan.md`, §4. Open now:

- **The questions of STOP 1b** (`docs/wp4/stop-berichte/stop-1b.md`, §5).
- **What the pause planner says and does until block 5.** A pause is
  stored and nothing reads it (D215). Its readers come in 2a (K3, K4), its
  switch in 5 (K10).
- **«Training fortsetzen» after «Fertig»**: decided in block 3a (D213).
- **A plan's own address**: block 4 (D213).

## Risks and known debt

- **Nothing of WP4 has been seen on an iPhone by the session.** The safe
  areas, the white clock of `black-translucent`, WebKit's rendering of the
  glass and of the star's glow, the system font SF (the suites draw Inter)
  and the frame rate are the owner's checks; the lists are in the STOP
  reports of 1a and 1b. The owner's iPhone is a **15 Pro on iOS 26.3.1**;
  his measurements of the body on it (17 November 2026: 161 ms to the first
  picture with both files in memory, 12 draw calls, 50 488 triangles, pixel
  ratio 2 of 3, about 63 frames a second) are in
  `docs/wp3/HANDOVER-vor-wp4.md` and are the baseline for block 2b.
- **The update to the Gym app cannot be rehearsed on the iPhone before the
  go-live**: the preview has no service worker. In the session's browser
  `update-in-place.mjs` rehearses it from the live state `f42823f`.
- **The way back within ten minutes.** The live build's worker precaches
  through the HTTP cache. If the default branch were set back to it within
  ten minutes of a client's install of the Gym app, that client could keep
  the Gym app's shell under the old worker. The mend (D217) is in the new
  worker only; the old one cannot be changed any more. After ten minutes
  the way back works (`update-in-place.mjs`, part E).
- **An installed app that is removed from the Home Screen loses its data**,
  the old database included. Whoever wants the old data keeps it first:
  «Daten der früheren Version sichern».
- **`indexedDB.databases()`** is what finds the old database. A browser
  without it (Safari before 14, Firefox before 126) is offered no row; the
  data stays where it is.
- **The pipeline in `core/gym/performance.ts` still carries the metric of
  D84** (`reps × load`, read where a day has no snapshot). No day of the
  new database is read by it; it leaves with K1 in block 2a, with its
  tests.
- **Home's «Diese Woche» counts against today's target**, not the target
  of the week's Monday (plan, block 2b). After a change of the target in
  the middle of a week the two differ until the next Monday.
- **The pause planner has no effect yet** and the settings show it. See
  above.
- **Keys named for things that are gone**: `gymHub.muscles.*` (the gap
  texts of Muskelgruppen), `error.day.title` (the workout that could not
  be loaded), `gym.session*`. They are read; block 2b and 3a rewrite their
  screens and their words.
- **`scripts/verify/wp3/` cannot run** and is not meant to: thirty scripts
  and the harness of WP3, kept as the source of the suites the later
  blocks rebuild. `scripts/verify/README.md` says which block takes which.
- **From the tidy-up of WP3, still open at the owner** (D202, D203): the
  tag `live-before-wp3` on `e30becd` (a session cannot push a tag); his
  two wishes for the measuring display (D184); deleting
  `Hnd7k02/Momentum-preview` once he no longer needs it — WP4 needs it
  until its go-live.

## Verification status

At STOP 1b, on `claude/momentum-wp4-block-1b`:

| | |
|---|---|
| `tsc -b` | exits 0 |
| `npm run test` | exits 0 — see the STOP report for the count of that run |
| `npm run verify` | six suites: `onboarding`, `exercise-search`, `update-in-place`, `wp4-shell`, `body-reach`, `body`. The result of the run without a selection is in the STOP report. |
| `verify-wp4.yml` | on every push to `claude/momentum-wp4`: typecheck, tests, the three builds, five suites (without `body-reach`, which takes two hours; `workflow_dispatch` with `suites: all` runs it) |
| On a device | nothing of 1a or 1b yet; the owner's lists are in the STOP reports |

## Next work

**Block 2a** (`docs/wp4/plan.md`): the core, with tests and no interface.

1. **K1** — an exercise-day is the mean of its working sets, the best
   three at most; the record of an exercise over all time. With the
   database of its own K1 is not an era but the first metric of the live
   database; the snapshot names it (`gymMetric.id`), and the preview opens
   `momentum-gym-preview-2a`. The D84 path leaves the pipeline.
2. **K2** — the share of each group per exercise in the catalogue (134
   entries, sum 100, threshold 20), and on every set as a fact. Backup
   format: a new field on a set is a new line in the validation.
3. **K3** — trend, the value of a group, the five states, the fading
   between day 10 and 21, the pause that freezes: in the core, at one
   place, read by body, row and sheet.
4. **K4** — held, full, the streak, full weeks, the week of a pause; a
   week's target from its Monday (`weekTargetOn` is there).
5. A check profile as code, its golden files, and the measurement of what
   loading and deriving may cost.

It needs the owner's answers to O2, O4, O9 and question 17 (D205 has
them), and his answers to STOP 1b.

**For block 2b**, which finishes Home's switch Vorne, Seite, Hinten: the
pressed mark follows the body's angle (`onAzimuthChange` in
`BodyViewer.tsx`, unchanged since WP3), so after a tap on «Hinten» it
jumps back to «Vorne» while the body turns and arrives on «Hinten» only at
the end. Found at STOP 1b by a check that read the button mid-turn
(`wp4-shell.mjs`, the two-tap table); the check now waits for the turn to
arrive. Decide there whether a tapped view stays pressed during its turn.

**Not in WP4** (note here, do not build): a female 3D model, social,
nutrition, a coach, a rest timer, companion figures, haptics.
