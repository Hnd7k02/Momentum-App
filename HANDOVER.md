> **V10** · Aktuelle Übergabe in [docs/v10](docs/v10/README.md). Die Abschnitte ab V9 dokumentieren frühere Versionen. Für V10 gelten D280 bis D287. Die abgenommene Version mit den beiden Abschlusskorrekturen liegt auf `main`.

> **V9 · 22.12.2026** · Der frühere Stand steht in [docs/v9](docs/v9/README.md), die Regeln in [CLAUDE.md](CLAUDE.md), die Gründe in [D256 bis D279](docs/decisions.md). Schema 8, Backup 6 mit Import ab 4.
> **V5 bis V8** · [Auftrag V5](docs/v5/README.md) und [V8](docs/v8/README.md), D255. Die folgende Übergabe vom Dezember bleibt als Historie erhalten; wo sie der V9 widerspricht, gilt die V9. Kein Deployment oder Merge ohne Darios Wort.

# Handover — V9, 22 December 2026

| | |
|---|---|
| Branch | `claude/funny-johnson-p2gnqe`, pushed. **Nothing is merged and nothing is deployed**: the default branch and `Hnd7k02/Momentum-preview` are untouched |
| Began from | `8ca0561`, the build behind <https://hnd7k02.github.io/Momentum-preview/v8-plaene/>, which the owner uses. Its database is `momentum-gym-v8-plaene`; no build of V9 opens it |
| Preview | Two private pages on claude.ai, the owner's alone: the app (`base=./`, `VITE_MOMENTUM_PREVIEW=1`, `VITE_MOMENTUM_DB=momentum-gym-v9`, then `tools/preview-page.mjs`, D258) and a page that sets before and after side by side. In a browser's eyes they are embedded, so Safari forgets their data when it is closed, and camera, online search and saving a backup do not work there: for looking, not for training |
| Data | Schema 8 and backup format 6 are those of V8. A backup of the build in use was written there and read here: 286 rows in thirteen stores and 31 days of Food the same |
| What changed | [`docs/v9/README.md`](docs/v9/README.md), one row a part; why, in D256 to D279; what was found and what became of it, in [`docs/v9/NOTIZEN.md`](docs/v9/NOTIZEN.md) |
| Checks | `npm run test`, `tsc -b`, and every suite of `scripts/verify/`. What only a phone can say: [`docs/v9/02-iphone.md`](docs/v9/02-iphone.md) |

**Waits for the owner.** Whether V9 goes to an address of its own on Pages, and
then live; the weights of the everyday portions, which are estimates and want one
reading (`core/food/measures.ts`); whether the introduction should mention Food;
an adductor machine in the catalogue; whether a workout that an older build left without a set should go on
counting as a training day.

**Waits for an iPhone.** Everything beneath the keyboard, the ruler for weight and
height under a thumb, frame rate and warmth of the new body, the online search and
the scanner. No WebKit ran here: every browser check is Chromium's.

What follows is the handover of WP4 from December, kept as history.

---

# Handover — Momentum: the Gym app at its release candidate; WP4 at STOP 6, 10 December 2026

Current state, status and next work. Durable rules are in
[`CLAUDE.md`](CLAUDE.md); the reasoning behind individual choices is in
[`docs/decisions.md`](docs/decisions.md) (D1–D253; WP4 begins at D205). This
file does not repeat either — it says where things stand.

**What is live is still the app of WP3** — Mind and Gym, one rank — on the
default branch. WP4 turns Momentum into a Gym app on its own branch and
reaches the default branch only at the owner's word. **All six blocks are
built; the candidate waits for the owner's check on his iPhone and for his
order** (`docs/release-candidates.md`, "WP4 RC"). The handover of the
live app, as it stood when WP4 began, is kept whole in
[`docs/wp3/HANDOVER-vor-wp4.md`](docs/wp3/HANDOVER-vor-wp4.md): how the
rating, the Boss, Mind, Laufen and Food worked, stage by stage. None of
that code is on the WP4 branch any more.

## Repository state

| | |
|---|---|
| Default branch | `claude/momentum-pwa-spec-j82dhm` at `f42823f` (D204) — **live**, the only branch Pages deploys from. Untouched by WP4. |
| WP4 | `claude/momentum-wp4`, fast-forwarded at every STOP (D213). Blocks 2a and 2b were accepted by the owner on 9 December 2026 (D230), block 3a on the same day (D235). Blocks 3b, 4 and 5 were built in the night run of 9 to 10 December; the owner answered its review on 10 December (D243) and ordered block 6; during block 6 he reported two findings from his iPhone, built as D250 and D251. **Block 6 was built on the session branch `claude/momentum-wp4-nachtlauf-qd4jnb` and stands at STOP 6**; `claude/momentum-wp4` was fast-forwarded to it. **Nothing is merged.** |
| Preview | `Hnd7k02/Momentum-preview`, `main`, published by Pages at <https://hnd7k02.github.io/Momentum-preview/>: **the release candidate**, `VITE_MOMENTUM_PREVIEW=1`, `VITE_MOMENTUM_DB=momentum-gym-preview-rc2` (D250: a day can hold two workouts — a new database, no migration), the base `/Momentum-preview/`. Einstellungen → «Prüfdaten laden» puts the check profile on the device (D229) — packed into this build and into no live one (D248). A device that held an earlier preview starts with the introduction again: the database is new, the older ones stay on the device and are not opened. No service worker. |
| Blocks done | 0 (inventory, contract, plan), 1a (shell, one design, edge to edge), 1b (take-down, data path, introduction), 2a (the core: K1, K2, K3, K4, a check profile), 2b (the interface to it), 3a (the workout's screen and the entry: K6 as far as one tap, K7, K8), 3b (the record live, the question before a set far above the rest, the closing, the exercise detail — D238), 4 (Pläne, a plan as a place, the chooser, the search, an exercise of one's own, sorting and swiping — K9, D239), 5 (milestones, Erfolge, the pause as a switch, seven days back, the settings — K5, K10, K11, D240), **6 (what the owner's answers asked for — D244 to D247 —, the check data out of the live build — D248 —, every screen measured at three widths in two languages, the candidate's own suite, the parked suites of WP3 gone, one workflow for everything; and the owner's two findings from his iPhone — a second workout a day, D250, and a row that starts empty with last time grey in it, D251)** |
| Next | **The owner's check on his iPhone** (`docs/device-tests.md`), his answers to the questions of `docs/wp4/stop-berichte/stop-6.md`, and — only at his order — the go-live (`docs/release-candidates.md`, "What happens at the go-live"). |
| Database | `momentum-gym` (`storage/db.ts`); the preview's has a name of its own per block |
| `SCHEMA_VERSION` | **6** — the first version of the new database: eight stores, created in one step |
| `BACKUP_FORMAT_VERSION` | **4** — eight collections, every record checked; formats 1 to 3 are refused. Since 2a a set must carry its distribution (`shares`) and a snapshot the metric `meanTopSets`; **since 3a a loaded set must say which unit it was typed in and a set held for time its seconds** (D231, D232): a file of the preview before 3a is refused. |
| Write window | `SESSION_WINDOW_DAYS` **7** — today and the seven days before it (K11, D240), from the first snapshot of the database |
| Exercise-day metric | `GYM_METRIC`: `meanTopSets`, divisor 30, the best three working sets (K1, D219) |
| The trend's rule | `GYM_TREND`: three sessions a side, four at the least, the band ±2,0 % on the shown figure, fading from day 10, untrained after day 21 (K3, D221); an exercise rests after 21 counted days without a session (`EXERCISE_RESTS_AFTER_DAY`, D224 — the owner's answer, D230). Constants, not a snapshot. |
| Working tree | clean at the commit this file was committed in |

## The app as it stands at the release candidate

```
src/
  app/         the shell: places and addresses (route.ts), the storage hook
               (useMomentum.ts), Back layers, stillness, the update notice,
               the preview flag
  components/  Card, Row, Button, Sheet (two heights, drafts), Toast, the
               stage header, icons, the flat body
  core/
    backup/    format 4: the file and its whole validation; checkProfile.ts
               — the check profile: K3 and K4, plans, a bodyweight history,
               milestones, as a backup made for a day
    config/    constants; closure.ts — the write rule and the Monday rule;
               snapshot.ts — what a snapshot carries
    dates/     date keys and ISO weeks, anchored at midday
    gym/       catalogue (140 entries, each with its distribution; six held
               for time), search, load (four types), weight (kg | lb, the
               unit of a set), distribution (K2), metric and
               performance (K1: set score, the day's value), trend and state
               (K3: the one rule), records, marks (a record and a note in
               the row it fell in), plausibility (the question before a set
               far above the rest), milestones (K5: 46 marks, derived),
               volume, week
    model/     the records of the eight stores
    pause/     the pause as a switch: where it begins and ends, and the
               days of one between two dates
    streaks/   the week streak (K4): held, full, the streak, full weeks
  features/
    onboarding/  the introduction, variant A
    home/        Home: the stage with four figures, the card of four, the
                 streak's marks, the dock
    places/      Pläne (cards), Erfolge (the weeks, the milestones, the
                 latest records), Einstellungen with their sheets —
                 «Letzte 7 Tage», the bodyweight, deleting the data —,
                 «Alle Muskelgruppen» (ten rows, an order)
    plans/       a plan as a place: PlanScreen, stored change by change
    workout/     the workout: WorkoutScreen — the layer, its stage and its
                 queue of writes; SetRows — a set that is done, the one
                 that is open, the record's row; nextSet.ts — what grey
                 numbers a row shows and what its typed fields write;
                 BodyWindow — the
                 still through the main group's window, lit by a picture;
                 WorkoutDone — the closing; ExerciseList — «Als Nächstes»
    gym/         the search (ExercisePicker), the chooser of a plan, the
                 launcher that mounts the workout; milestoneText;
                 the rows, the muscle detail (useMuscleLayers: the sheet and
                 the body in close-up), the body's stage, the exercise
                 detail, charts; setText.ts — a set in words, load first;
                 muscleState.ts — what the screens show of the core's states
    body/        the 3D viewer: the tones (tokens.ts, bodyVisuals.ts), the
                 shimmer, the stills and their window (stillWindow.ts,
                 regionBoxes.ts)
    measure/     the measuring display
    backup/      the backup and its words, the old data's export, and —
                 behind previewOnly.ts, in a preview build only —
                 «Prüfdaten laden»
    pause/       the pause's switch in the settings
  storage/
    db.ts            the one module that talks to the app's database
    legacyData.ts    the one module that reads the database before WP4
    configService.ts the snapshot log
    repositories/    settings, configSnapshots, gym (exercises, plans,
                     sessions, sets), weight, pauses
    services/        configuration (introduction, weekly target), writeRule,
                     trainingWeek (the streak, and with it the running
                     week), gym (the workout, loadLastDays, the bodyweight,
                     and loadGymOverview: the whole history, derived once),
                     achievements (milestones and the latest records),
                     workoutSummary, trainingPlan, pause, backup
```

**What is stored**: settings (language, first day, weekly target, unit,
the warm-up hint, when the introduction was finished, when the data was
last saved — D246), snapshots, the exercise records, plans, sessions — a
free one with the order of its day (D245) —, sets — each with the distribution it
was logged under, how it was loaded, and the unit its load was typed in or
the seconds it was held for — weight entries, pauses. **What is derived**, each time
(`loadGymOverview`, `loadWeekStreak`): a session's value, an exercise's
trend and record, a group's value, state and fading, «Leistungstrend»,
«Stärkster», the week against its target, the streak and the full weeks,
a record and a note in a workout's row (`marks.ts`), the closing's
figures, when a plan was last started, and the milestones
(`milestonesOf`) — take a set away and its mark is open again.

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
the group's colour in its line. **The workout** (D233) lies over the
screen it was started from: one exercise on a small stage with its
distribution and a window on its main group; rows that start empty with
last time grey in them, and store only what was typed (D251); kg | lb in
the exercise's card; a
weight, an added weight or an assistance, or seconds; the other exercises
under «Als Nächstes» and «Davor»; a set that beats the record says so
in its row, one far above the rest is asked about, and «Beenden» ends on
a screen that says what was done — the milestones reached among it
(D238, D240). A row typed in full is stored when it is left, by a click
that took no focus too; one left half-typed says what is missing and
holds the click (D251); and the card of a bodyweight exercise says
the weight and opens the bodyweight's sheet for the workout's own day —
the one place a weight is entered (D237, D241). **Pläne** is a list of cards and a plan a place of its own
that stores every change at once; «Training starten» asks which workout
where there is a plan, and asks again once the day's workout is ended —
a day can hold more than one, its ended ones stand under «Heute», and
the day still counts once (D250); the search is one tall sheet with two filters,
several choices and the form for an exercise of one's own (D239).
**Erfolge** shows the weeks in a row, the last twelve weeks, «Als
Nächstes», the milestones as tiles and the latest records.
**Einstellungen** hold the weekly target, the pause as a switch, the
unit, «Letzte 7 Tage» — every workout of a day as a row, and another to
begin —, the bodyweight with its history, the backup, the
language, the measuring display, the credits, «Daten dieser App löschen»
and, in the preview, the rehearsal of the introduction and «Prüfdaten
laden» (D240).

## Open product decisions — do not invent these

The open points O1 to O11 and the questions of STOP 0 are answered (D205);
what each block needs of them is in `docs/wp4/plan.md`, §4. Open now:

- **The seven questions of STOP 1b** (`docs/wp4/stop-berichte/stop-1b.md`,
  §5) — unanswered. Until they are, nothing is changed that one of them
  concerns: the introduction, its ground, its type, the live app's
  service worker. (The one about the pause planner's words has lost its
  object: the planner is gone, D240.)
- The questions of STOP 2a and 2b are **answered** (D230): every
  recommendation, and the switch Vorne, Seite, Hinten stays as it is.
- The eight questions of STOP 3a are **answered** (D235): every
  recommendation, and the workout's window is a picture that lights up,
  never a second living body.
- The questions of STOP 3b, STOP 4 and STOP 5 and of the own review —
  the 52 of `review-nacht-2026-12-10.md` — are **answered** (D243): every
  recommendation. The check stays: one tap per set, and a set nobody
  confirmed or typed is never stored. What they asked to be built is
  built (D244 to D247; the table is in `stop-6.md`); questions 8, 14, 18
  and 49 wait for what the iPhone shows.
- **The mend of the service worker (D217) does not go into the live app
  until the owner orders it** (D243; question 5 of STOP 1b). It is in the
  candidate's own worker.
- **The questions of STOP 6** (`stop-6.md`, with a recommendation each):
  the row «Heute» in the chooser, «Letzte 7 Tage» offering another
  workout on a day that has one, and «last time» as the latest earlier
  workout (D250); whether an empty added weight should have to be typed
  (D251); short or long imperatives («Wähl» or «Wähle»); whether an exercise's
  rest counts the days of a pause (D249); the three exercise names that
  keep «Eigengewicht» (D247); whether every push should run the forty
  minutes of `body-reach`; and what the iPhone shows.
- **The go-live** — the merge to the default branch — is the owner's
  order and nobody else's.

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
- **The weakest rise and «hält» are close on the body** (ΔE 3.7 on the
  chest, D225): both are light greens by O11, and the shimmer is what sets
  a rise apart. The owner keeps it so (D230).
- **A free workout's order is two writes** (D245): the sets, then the
  order of the page on the session (`exerciseOrder`). A page killed
  between them leaves the order it had; every reader ignores a named
  exercise without a set, and the next write of the day puts it right.
- **The drag and the swipe of a row were only ever run in the session's
  browser**, by touch events it makes itself: how they feel under a
  finger, against the page's own scroll and against the edge swipe of
  iOS, is the owner's check (`stop-4.md`).
- **Nothing of blocks 3b to 6 has been seen on an iPhone**: the
  record's pulse, the question's sheet over the keyboard, the closing,
  the drag of a row, the search's keyboard, Erfolge's stage under the
  clock, the switch, the day chips under a thumb, the arrows above the
  keyboard under a standing layer (D244). The list is
  `docs/device-tests.md`, the ten most important first.
- **A milestone's load is kilograms for a user of pounds too** (O1): the
  tile says «100 kg». The owner keeps it so (question 35, D243).
- **A pause may begin before the app was set up** when «Letzte Woche» is
  chosen in the first two weeks: those weeks have no target and nothing
  reads the days, so it changes nothing — but the line says the date.
- **A preview of before D250 refuses a file with two workouts on one
  day** — as malformed, since the format stayed 4 (D250). Only the
  preview of the morning of 10 December (`momentum-gym-preview-rc`) is
  such a build.
- **A backup of the preview of 2b is refused by 3a**: its sets do not say
  which unit they were typed in (D232). Only preview data exists.
- **Keys named for things that are gone**: `gymHub.muscles.*` (the gap
  texts of Muskelgruppen), `error.day.title` (the workout that could not
  be loaded), `gym.progress.*`, `gym.strip.*`. They are read. Block 3a
  took out the 21 keys of the old workout nobody read any more.
- **A pause switched on from last week can move a group's figure**
  (D249): days of a pause do not count towards an exercise resting, so
  one that rested can speak again. Decided so in D224; the rules said
  otherwise until block 6.
- **In a preview build «Prüfdaten laden» stands a moment after the
  settings** — its file arrives by itself (D248). A live build has no
  such file.
- **`screens.mjs` reads German left in English from the catalogues**: a
  German word that is also English, or one typed into the data («Beine»,
  the check profile's plan), is not a finding. A sentence somebody
  writes outside the catalogues is found only by its umlaut or by a word
  the German catalogue has.
- **From the tidy-up of WP3, still open at the owner** (D202, D203): the
  tag `live-before-wp3` on `e30becd` (a session cannot push a tag); his
  two wishes for the measuring display (D184); deleting
  `Hnd7k02/Momentum-preview` once he no longer needs it — WP4 needs it
  until its go-live.

## Verification status

At STOP 6, on the candidate's commit (`docs/release-candidates.md`). What
each run printed is in `stop-6.md`, section 4.

| | |
|---|---|
| `tsc -b` | exits 0 |
| `npm run test` | exits 0 — 106 files, 1665 tests |
| `npm run verify` | exits 0 — sixteen suites, none left out: `onboarding`, `exercise-search`, `update-in-place`, `wp4-shell`, `workout`, `plans`, `settings`, `achievements`, `two-workouts`, `body-reach`, `body`, `body-return`, `body-colours`, `muscles`, `release`, `screens`; 3211 checks in Chromium, `body-reach` some 44 minutes of them (11 December, on the candidate `d448488`) |
| `verify-wp4.yml` | on every push to `claude/momentum-wp4`: typecheck, tests, the three builds and `npm run verify` without a selection — `body-reach` included; a run took 2 h 42 min on the candidate (green, run 48668759047), and a push waits for the run before it. `workflow_dispatch` takes a selection. |
| On a device | the owner's first look at the preview of 1b (9 December) led to D218; his look at 3a to D236 and D237; his look after the night run to D242. **Nothing of block 6 has been seen on an iPhone yet.** |

## Next work

**The owner's.** His check of the candidate on the iPhone
(`docs/device-tests.md`), his answers to `stop-6.md`, and then his order —
or none. A session does not merge, does not push to the default branch,
opens no pull request and goes live with nothing.

**At the go-live**, when it is ordered: `docs/release-candidates.md`,
"What happens at the go-live" — the fast-forward of the default branch,
the update on a device, the empty database `momentum-gym`, the old one
untouched and kept as a file. And after it, on the phone: part F of
`docs/device-tests.md`.

**Whatever the iPhone shows goes first.** A finding there is mended on
the session branch with a check that would have found it, the preview is
published again, and `claude/momentum-wp4` is fast-forwarded — as D236,
D237 and D242 were.

**Not in WP4** (note here, do not build): a female 3D model, social,
nutrition, a coach, a rest timer, companion figures, haptics.
