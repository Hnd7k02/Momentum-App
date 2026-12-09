# Handover — Momentum: a Gym app in the making; WP4 at STOP 2b

Current state, status and next work. Durable rules are in
[`CLAUDE.md`](CLAUDE.md); the reasoning behind individual choices is in
[`docs/decisions.md`](docs/decisions.md) (D1–D229; WP4 begins at D205). This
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
| WP4 | `claude/momentum-wp4`, fast-forwarded at every STOP (D213). Blocks 2a and 2b were built on a session branch of it. **The owner reviews after STOP 2b before block 3a begins.** |
| Preview | `Hnd7k02/Momentum-preview`, `main`, published by Pages at <https://hnd7k02.github.io/Momentum-preview/>: the build of block 2b, `VITE_MOMENTUM_PREVIEW=1`, `VITE_MOMENTUM_DB=momentum-gym-preview-2b`, the base `/Momentum-preview/`. Einstellungen → «Prüfdaten laden» puts the check profile on the device (D229). Block 2a published none. |
| Blocks done | 0 (inventory, contract, plan), 1a (shell, one design, edge to edge), 1b (take-down, data path, introduction), 2a (the core: K1, K2, K3, K4, a check profile), **2b (the interface to it: the body's colours, Home, the muscle detail, «Alle Muskelgruppen»)** |
| Next | **The owner's review of STOP 2b**, then **3a** — the workout's screen and the entry. Not before his word. |
| Database | `momentum-gym` (`storage/db.ts`); the preview's has a name of its own per block |
| `SCHEMA_VERSION` | **6** — the first version of the new database: eight stores, created in one step |
| `BACKUP_FORMAT_VERSION` | **4** — eight collections, every record checked; formats 1 to 3 are refused. Since 2a a set must carry its distribution (`shares`) and a snapshot the metric `meanTopSets`: a file of the preview before 2a is refused (D220). |
| Write window | `SESSION_WINDOW_DAYS` **1** — today and yesterday (K11 makes it seven, block 5) |
| Exercise-day metric | `GYM_METRIC`: `meanTopSets`, divisor 30, the best three working sets (K1, D219) |
| The trend's rule | `GYM_TREND`: three sessions a side, four at the least, the band ±2,0 % on the shown figure, fading from day 10, untrained after day 21 (K3, D221); an exercise rests after 21 counted days without a session (`EXERCISE_RESTS_AFTER_DAY`, D224 — the recommendation of STOP 2a, unanswered). Constants, not a snapshot. |
| Working tree | clean at the commit this file was committed in |

## The app as it stands after block 2b

```
src/
  app/         the shell: places and addresses (route.ts), the storage hook
               (useMomentum.ts), Back layers, stillness, the update notice,
               the preview flag
  components/  Card, Row, Button, Sheet (two heights, drafts), Toast, the
               stage header, icons, the flat body
  core/
    backup/    format 4: the file and its whole validation; checkProfile.ts
               — the check profile of K3 and K4, as a backup made for a day
    config/    constants; closure.ts — the write rule and the Monday rule;
               snapshot.ts — what a snapshot carries
    dates/     date keys and ISO weeks, anchored at midday
    gym/       catalogue (134 entries, each with its distribution), search,
               load, weight (kg | lb), distribution (K2), metric and
               performance (K1: set score, the day's value), trend and state
               (K3: the one rule), records, volume, week
    model/     the records of the eight stores
    pause/     the rules of a pause, and the days of one between two dates
    streaks/   the week streak (K4): held, full, the streak, full weeks
  features/
    onboarding/  the introduction, variant A
    home/        Home: the stage with four figures, the card of four, the
                 streak's marks, the dock
    places/      Pläne, Erfolge (empty), Einstellungen, «Alle
                 Muskelgruppen» (ten rows, an order)
    gym/         the workout, the picker, plans; the rows, the muscle
                 detail (useMuscleLayers: the sheet and the body in
                 close-up), the body's stage, the exercise detail, charts;
                 muscleState.ts — what the screens show of the core's states
    body/        the 3D viewer: the tones (tokens.ts, bodyVisuals.ts), the
                 shimmer, the stills and their window (stillWindow.ts,
                 regionBoxes.ts)
    measure/     the measuring display
    backup/      the backup, the old data's export, and in the preview
                 «Prüfdaten laden»
    pause/
  storage/
    db.ts            the one module that talks to the app's database
    legacyData.ts    the one module that reads the database before WP4
    configService.ts the snapshot log
    repositories/    settings, configSnapshots, gym (exercises, plans,
                     sessions, sets), weight, pauses
    services/        configuration (introduction, weekly target), writeRule,
                     trainingWeek (the streak, and with it the running
                     week), gym (the workout,
                     and loadGymOverview: the whole history, derived once),
                     trainingPlan, pause, backup
```

**What is stored**: settings (language, first day, weekly target, unit,
the warm-up hint, when the introduction was finished), snapshots, the
exercise records, plans, sessions, sets — each with the distribution it
was logged under — weight entries, pauses. **What is derived**, each time
(`loadGymOverview`, `loadWeekStreak`): a session's value, an exercise's
trend and record, a group's value, state and fading, «Leistungstrend»,
«Stärkster», the week against its target, the streak and the full weeks.
Milestones do not exist yet.

**What the screens do** (D225–D228): **Home** is the stage with the body
and four figures — «Leistungstrend», «Diese Woche» against the week's own
target, the streak with eight weeks as marks, «Stärkster» — the switch
Vorne, Seite, Hinten, and the card with the four groups that changed
most. **The body** draws the five states in the contract's colours: its
own colour for what says nothing, a green that grows from +2,1 % to +8 %
with a shimmer behind it, one light green for «hält» and «neu», one amber
for «fällt», each fading back from day 10. **A tap on a muscle or a row**
opens the group's detail: the body in close-up and a solid sheet with the
figure, the chip, the chart, the exercises and the work volume, in three
ranges. **«Alle Muskelgruppen»** is ten rows in an order of one's choice;
its detail brings a stage of its own. The exercise detail is WP3's with
the group's colour in its line. The workout, the picker and the plan
editor are WP3's — the form for an exercise of one's own takes one
primary group and two more at most; Erfolge is an empty state;
Einstellungen holds the weekly target, the unit, the pause planner, the
backup, the language, the measuring display, the credits and, in the
preview, the rehearsal of the introduction and «Prüfdaten laden».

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

- **One composition of the core.** `overviewOf()` is the only place that
  puts sessions, trends, states and records together; `loadGymOverview` is
  it over the stored rows, and the tests of the screens go through it
  (`features/gym/fixtures/overview.ts`). A second composition, in a screen
  or a test, would be a second rule.
- **A state has no time window.** `loadGymOverview` reads every set up to
  today. Do not give it a range to make a screen faster: the cost is
  measured (`gymCost.test.ts`), and a windowed read would be a different
  state.
- **The order of the sums is part of the result**: sessions by date,
  exercises by id by code unit, a day's set scores in descending order.
  The five golden files of the check profile hold the bits
  (`.github/fixtures/README.md` says how to write them anew, and when).
- **The check profile works on every weekday.** It is written in weeks
  back from the day it is made for; `checkProfile.test.ts` makes it for
  seven days in a row and holds the five states, the fading, the pause and
  the streak on each. A change to it keeps that.
- **A set's `shares` are written by `addSet` from the catalogue**, never
  from the stored exercise record, whose groups are an anchor (D220).
- **A material the body's hook makes keeps the model's name**
  (`slotMaterialName`): the loaded scene is cached, and every mount of a
  viewer resolves its regions again by material name. A renamed material
  sends the second viewer of a visit to the flat figure
  (`highlight.test.ts`).
- **The regions' boxes are made from the model** (`regionBoxes.ts`,
  `tools/body/region-boxes.mjs`, held by `regionBoxes.test.ts`): the still
  in close-up is placed by them before any 3D code has arrived. A new
  model means new boxes and new stills.
- **`muscles.mjs` holds a table**: the states and figures the check
  profile shows. A change to the profile or to the rule changes the golden
  files, `checkProfile.test.ts` and that table together.

## Open product decisions — do not invent these

The open points O1 to O11 and the questions of STOP 0 are answered (D205);
what each block needs of them is in `docs/wp4/plan.md`, §4. Open now:

- **The seven questions of STOP 1b** (`docs/wp4/stop-berichte/stop-1b.md`,
  §5) — unanswered. Until they are, nothing is changed that one of them
  concerns: the introduction, its ground, its type, the pause planner, the
  live app's service worker.
- **The questions of STOP 2a and 2b** — one numbered list in
  `docs/wp4/stop-berichte/stop-2b.md`, with a recommendation each and,
  for those of 2a, every place of block 2b that hangs on the answer:
  whether an exercise that is no longer trained goes on counting for its
  group (built: it rests, D224); what «n Einheiten» counts; the caption
  for a trend of two against two; the sample of the distributions; the
  rule as constants; whether the switch's mark stays on a tapped view
  during its turn; and what block 2b itself had to choose.
- **What the pause planner says until block 5.** A pause now freezes a
  muscle's fading and keeps a week out of the streak (D221, D222); the
  planner's own words are unchanged and still part of a question of STOP
  1b. Its switch comes in block 5 (K10).
- **«Training fortsetzen» after «Fertig»**: decided in block 3a (D213).
- **A plan's own address**: block 4 (D213).

## Risks and known debt

- **Nothing of WP4 has been seen on an iPhone by the session.** The safe
  areas, the white clock of `black-translucent`, WebKit's rendering of the
  glass and of the star's glow, the system font SF (the suites draw Inter)
  and the frame rate are the owner's checks; the lists are in the STOP
  reports. **For block 2b: the body's colours, the shimmer and the frame
  rate** — the session's browser draws in software and can only say that
  the shimmer is one draw call more (D225). The owner's iPhone is a **15 Pro on iOS 26.3.1**;
  his measurements of the body on it (17 November 2026: 161 ms to the first
  picture with both files in memory, 12 draw calls, 50 488 triangles, pixel
  ratio 2 of 3, about 63 frames a second) are in
  `docs/wp3/HANDOVER-vor-wp4.md` and are the baseline for his check of
  block 2b.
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
- **The introduction computes "held from" itself** (`OnboardingFlow.tsx`,
  `Math.ceil(target ÷ 2)`), beside `heldFrom()` in `core/streaks`. The same
  seven values, held by a test on the core's side; the introduction is
  frozen until the answers to STOP 1b, then it reads the core's.
- **The weakest rise and «hält» are close on the body** (ΔE 3.7 on the
  chest, D225): both are light greens by O11, and the shimmer is what sets
  a rise apart. Reported at STOP 2; the owner looks at it on his iPhone.
- **The exercise detail has the form of WP3**, and the plan names no block
  that gives it a new one (a question at STOP 2).
- **Weights are printed with a point in German** («62.5 kg») while a change
  has a comma («+4,2 %») and the mockups show a comma. The workout's
  number format is block 3a's.
- **Keys named for things that are gone**: `gymHub.muscles.*` (the gap
  texts of Muskelgruppen), `error.day.title` (the workout that could not
  be loaded), `gym.session*`, `gym.progress.*`, `gym.strip.*`. They are
  read; block 3a rewrites the workout's screens and their words.
- **`scripts/verify/wp3/` cannot run** and is not meant to: thirty scripts
  and the harness of WP3, kept as the source of the suites the later
  blocks rebuild. `scripts/verify/README.md` says which block takes which.
- **From the tidy-up of WP3, still open at the owner** (D202, D203): the
  tag `live-before-wp3` on `e30becd` (a session cannot push a tag); his
  two wishes for the measuring display (D184); deleting
  `Hnd7k02/Momentum-preview` once he no longer needs it — WP4 needs it
  until its go-live.

## Verification status

At STOP 2b, on the session branch of `claude/momentum-wp4`:

| | |
|---|---|
| `tsc -b` | exits 0 |
| `npm run test` | exits 0 — 85 files, 1263 tests; see the STOP report |
| `npm run verify` | eight suites: `onboarding`, `exercise-search`, `update-in-place`, `wp4-shell`, `body-reach`, `body`, `body-colours`, `muscles`. The result of the run without a selection is in the STOP report. |
| `verify-wp4.yml` | on every push to `claude/momentum-wp4`: typecheck, tests, the three builds, seven suites (without `body-reach`, forty minutes of taps in the cloud session; `workflow_dispatch` with `suites: all` runs it) |
| On a device | the owner's first look at the preview of 1b (9 December) led to D218; the lists of 1a, 1b and 2b are in the STOP reports. **Nothing of block 2b has been seen on an iPhone yet**: the colours on the body, the shimmer and the frame rate are his checks at STOP 2. |

## Next work

**The owner's review of STOP 2b comes first.** Block 3a does not begin
before his word. His answers to the questions of
`docs/wp4/stop-berichte/stop-2b.md` may change what stands:

- **Question 2** (a resting exercise) changes figures: with
  `GYM_TREND.EXERCISE_RESTS_AFTER_DAY = null` the check profile's back
  stands at +0,5 %, its biceps at +5,3 % and «Leistungstrend» at +2,3 %.
  The golden files, `checkProfile.test.ts` and the table in
  `scripts/verify/muscles.mjs` follow the switch; the word «ruht» and its
  style in the muscle sheet go.
- **Question 6** (the switch Vorne, Seite, Hinten): the pressed mark
  follows the body's angle (`onAzimuthChange` in `BodyViewer.tsx`,
  unchanged since WP3), so after a tap on «Hinten» it jumps back to
  «Vorne» while the body turns. Recommended and **not built**: a tapped
  view stays pressed during its turn, a finger's turn goes on following
  the angle. `wp4-shell.mjs` waits for the turn to arrive before it reads
  the mark.
- **Questions 7 and 8** (how close the weakest rise and «hält» are, the
  shimmer's strength and reach) are numbers in `BODY_MIX` and two tokens;
  a change to the body's colours means new stills
  (`tools/render-body-preview.mjs`) and new expectations in
  `body-colours.mjs`, which reads its mixes from one table at its head.

**Then block 3a** (`docs/wp4/plan.md`): the workout's screen and the entry.

1. The screen after `final-training`: a small stage with the distribution
   bar and the body's window on the trained groups, with its still — the
   close-up's still of block 2b (`stillWindow.ts`, `regionBoxes.ts`) is
   the pattern for a body that stands before it is drawn. The workout lies
   over Home without taking Home down, Back closes it like a layer (D185),
   and the body beneath stays held.
2. Values filled in ahead, one tap confirms; the write queue, the drafts
   and the undo stay beneath. A set is written after question 20 — and a
   weight with a comma in German, as a change has.
3. **K8**, the three kinds of exercise; **K7**, kg and lb on the set.
4. A running workout stays open; «Training fortsetzen» after «Fertig» is
   decided there (D213).
5. The parked suites of WP3 whose screens get their form
   (`scripts/verify/README.md`).

**Not in WP4** (note here, do not build): a female 3D model, social,
nutrition, a coach, a rest timer, companion figures, haptics.
