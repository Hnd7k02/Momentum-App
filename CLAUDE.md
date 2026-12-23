> **V10** · D280 bis D287 haben bei Widersprüchen Vorrang. Die Übergabe, Rechenbeispiele und Prüfungen stehen in [docs/v10](docs/v10/README.md). Die früheren Regeln bis D279 gehören zu [V9](docs/v9/README.md).
> **V5 bis V8** · Food und die Hall of Fame kamen mit V5 ([Auftrag](docs/v5/README.md), D255), Trend, Kalorien und Pläne mit [V8](docs/v8/README.md). Schema 8, Backup 6 mit Import ab 4. Kein Deployment oder Merge ohne Darios Wort.

# Momentum — operating rules

A mobile-first PWA for strength training and, since V5, for what one eats:
**Gym and Food, two areas of one app** (D255, D256), the Gym first. German
(de-CH) first, English second, **local-only**: no backend, no account, no
cloud sync, no telemetry. Everything lives in IndexedDB on the device — with
two named exceptions that are no data, both a switch in the browser's local
storage: the body's measuring display (D181) and Food's automatic online
search (`foodSearchPreference.ts`). The one thing that ever leaves the device
is a search word or a barcode, to Open Food Facts, at a tap — or by itself
where a search finds nothing, once the user has switched that on.

These are the rules that stay true across phases. Current state, status and
next work are in [`HANDOVER.md`](HANDOVER.md); the reasoning behind individual
choices is in [`docs/decisions.md`](docs/decisions.md).

## The architectural rule everything else follows

**Store what happened. Derive everything else, every time.**

Sets, sessions, plans, weight entries, pauses and configuration snapshots are
stored. A muscle's state, a trend, a streak, a record and a milestone are
*derived* from them on every load. Nothing derived is ever written to
storage.

Two consequences that are not negotiable:

- A stored derived value and a derived one would eventually disagree, and
  then neither could be trusted. If you find yourself caching a state or a
  streak, you are introducing that bug — measure first.
  `gymCost.test.ts` measures what loading and deriving cost for three
  years of four workouts a week: a state is today's reading of the whole
  history (D221), so every screen that shows one reads every set there is,
  and at about fifteen thousand sets that derivation costs some thirty
  milliseconds (D223, D274).
- Correcting a past entry inside the write window simply produces a
  different answer on the next load. There is no recalculation step to
  write.

## Configuration is historical

Every change of the configuration appends an `AppConfigSnapshot` effective
from that day. A past day is read against the snapshot in force **on that
day**, and a week against the snapshot in force on its Monday — never
against today's settings. This is what makes a change forward-only without
any special handling:

- raising the weekly target does not rewrite last month, and applies from
  the next week (D127)
- changing how far back a workout may be written does not reopen a day
  lived under a shorter window (D132)
- changing what an exercise-day is worth does not revalue a day read
  before the change (D150)

A snapshot carries the weekly target, the write window
(`sessionWindowDays`) and the exercise-day metric (`gymMetric`) — D214. A
field that is **absent** from a snapshot marks an era: never backfill it
into an older snapshot — the absence *is* the information. The first
snapshot is written when the introduction is finished; **a day before it
has no configuration**, and nothing can be written for it.

Where a fact is cheaper to record than to snapshot, record it on the row: a
gym set stores the distribution over the muscle groups it was logged under
(`shares`, D220), how it was loaded, the unit its load was typed in
(`weightUnit`, D232) or the seconds it was held for (`seconds`, D231), and
whether the user marked it as a warm-up (D151); a free session stores the
order its exercises stood in on the day (`exerciseOrder`, D245). Same
principle, smaller extension — and the absence of such a field on a row is
itself an era, never something to backfill from today's catalogue.

A fact that is already dated and stored is **read back, not copied**: a
bodyweight set's load reads the most recent weight entry on or before its own
date, so a measurement taken next month can never enter a session already
logged.

## Absence is not failure

The single most common way to get this app wrong is to treat "no data" as a
zero. Three states are kept apart everywhere:

| | Meaning |
|---|---|
| no data | never trained, or not trained yet |
| insufficient baseline | trained, but nothing to compare against |
| a real result | including a genuinely bad one |

A muscle group nobody has trained, a week before the app was set up, an
exercise on a single day — none of these are zeros, and none may enter a
mean or a denominator.

## The data of the app before WP4

Until WP4 Momentum tracked Mind and Gym, with Laufen inside Gym, and rated
both in one rank. All of that kept its data in a database called `momentum`.
**The Gym app starts fresh in a database of its own, `momentum-gym`, and
never changes the old one** (D214, `docs/wp4/datenweg.md`):

- No build opens `momentum` with a version, so it is never upgraded; none
  creates it on a device that never had it. `storage/db.ts` refuses the
  name, and falls back to `momentum-gym` for any name that is not this
  app's.
- `storage/legacyData.ts` is the only code that touches the old database:
  it asks the browser which databases exist, and reads the old one — once,
  when the user asks, without a version — to write **the file the old
  build wrote** (format 3, schema 5). It copies rows and interprets none.
  The row «Daten der früheren Version sichern» stands only on a device
  that holds the old database. The live app looks for `momentum`, the
  preview for `momentum-preview`, never one for the other's.
- A backup of the old app (formats 1 to 3) is refused whole, with one
  sentence, and changes nothing. Nothing of the old app is taken over —
  no workout, no plan, no exercise — and nothing in the code prepares for
  it.
- Nothing deletes the old database, ever.

Do not bring a model, a type or a reader of Mind, Laufen, the old Food, the
rank or the Boss back into `src/` to "support" the old file: the exporter
needs the nineteen store names and nothing else. (The Food of today is new
since V5 and shares nothing with it.)

## Product rules that are settled

- **Momentum is Gym and Food, and rates neither** (WP4, D215; V5, D255): no
  Mind, no Laufen, no rank, no Boss, no XP, no rating. What the app shows
  about training is a muscle's state, a trend, a week against its target, a
  streak, an exercise's record and the milestones collected (D240) — all
  derived from the sets. What it shows about food is what was entered, against
  goals the user set. Do not bring a score that weighs things against each
  other back in.
- **The user is measured against their own history, never against anyone
  else.** No population norms, no absolute-strength scaling, no calibration
  against other people — not as a modifier and not as a starting estimate.
  **One documented exception** (D150): the 30 in the strength score,
  `load × (1 + reps ÷ 30)`. It converts the user's own sets into one
  another and compares them with nobody; it is one constant carried in the
  snapshot, never a table, and nothing of its kind follows it without a
  decision. One did: the hundred seconds a hold is compared beside (D278).
- **The app opens on Home, and there is no tab bar** (WP4 block 1a, D210).
  Home is the stage with the body, the card «Muskelgruppen» with «Alle 10»,
  and a floating dock — «Pläne», «Training starten» (or «fortsetzen»),
  «PR» (D285) — solid, so that nothing shines through its words
  (D260); the settings stand at the top right. **«Gym» and «Food» are the
  title of the screen and the switch between the two** (D256): a tap, a swipe
  along the words or across either main page (D280), the keyboard. The places Pläne, PR,
  Einstellungen and Muskelgruppen each have an address (`app/route.ts`; the
  PR address is still `#/achievements`), and so has a plan (D239), so
  Back walks them step by step; the app opens on Home
  after every reload, and an address that names no place — an old `#/today`
  or `#/areas/gym` included — leads to Home. Every function is at most two
  taps from Home (contract §15). «Training starten» is tappable before
  the body's code or model has arrived. Until its settings are set up the
  app shows the introduction and nothing else.
- **A tap on a muscle or on a row opens the group's detail, and the
  selection is the open detail** (D185, D228, contract §9): one group is
  chosen while its sheet stands and none once it has gone. A row is a
  button that opens a dialog, not a toggle. **The detail is the body in
  close-up with a solid sheet above it** — on Home the body is Home's own;
  «Alle Muskelgruppen» has no body, and there the detail brings its stage
  with it (`useMuscleLayers`, `ownStage`). The exercises of a group are in
  its sheet, and an exercise's detail is opened from there and lies **on
  top of** the screen and the sheet — a body beneath is never taken down.
  Back walks step by step, exercise, sheet, screen, by the button and by
  the browser alike, and the address changes for none of it.
- **The sheet shows the row's number and computes none** (D186): its state
  and figure are the `ShownMuscle` the row and the body read, its line is
  `groupLine()`, an exercise's change is its trend (`exerciseChanges`,
  `features/gym/muscleSheet.ts`). The body says what it draws for each
  group, read back from its colours (`drawnTone`, `data-drawn`), and
  `scripts/verify/muscles.mjs` compares body, rows, detail and Home for all
  ten groups on the check profile (D229).
- **One exercise has one change** (D176, D259, D274, D278): its trend
  (`core/gym/trend.ts`), read twice and said once. Close up, the best of its
  last two sessions — and of all of the last seven days as soon as twice as
  many stand before them — against the second best of those before, four at
  least. Over weeks, the last three against the three before, each without its
  weakest third; that only ever says a rise, and none in a week that falls. So
  green comes the same evening or step by step, and red only after a whole
  week. **Like is compared with like** (`beside`, D278), over as many sets as
  both days have and at the later day's bodyweight, and read twice: over the heavy
  sets, from four fifths of the day's heaviest load, and over all of the best
  three. The calmer reading counts, but where the weight on the bar went the same
  way the heavy sets speak alone; a heavier set with less than three quarters of
  the repetitions says nothing against a lighter one, and on its evening nothing
  for it; the seconds of a hold stand beside a hundred. A rise is said from the second
  session, everything else from the fourth. More on the bar than in each of the four sessions before counts as
  a step even where a few repetitions are missing — over the heaviest sets, as
  many as both days have (D276); after more than 21 days
  without it, and weaker, an exercise begins again as «neu». Each exercise
  has four series — done fresh, after one to four sets, after five and more,
  mixed — and the latest session's series speaks. It is
  the comparison its groups' figures are the weighted mean of. It stands in
  the exercise's row in the sheet and at the head of the exercise detail,
  with its state and under the same words. No other percentage of an
  exercise is printed: "Zuletzt" and "Rekord" are two sets, each with its
  day, and the detail's line ends without a figure. Do not print a second change for an exercise
  without a name that says what it compares, and never one that differs
  between the sheet and the detail. **Its line is that change session by
  session** (the owner's correction at STOP 7C, D187): each point is the
  trend with that session as the last (`exerciseLine`), as a group's line
  is its value day by day — so it ends on the figure, and an end point in
  a rise's colour never lies under the zero line.
- **Work volume is shown and never scored** (D152, D186): Σ reps ×
  effective load over the working sets, per group and week
  (`core/gym/volume.ts`), spread over an exercise's groups by the
  distribution the day was logged under — and a group takes nothing of an
  exercise it holds less than a fifth of (D220); a set held for time moves
  no load and adds none (D231). It enters no state, no
  streak and no state's colour — its bars are the muscle's own colour, the
  last one included (D226) — and
  nothing that makes a state or tints the body may read it: not
  `core/config`, `core/streaks`, `core/pause`, what scores in `core/gym`
  (the metric, the trend, the state, the records), `muscleState.ts` or the
  body (`volumeUnscored.test.ts`). The sets reach the screen through
  `loadGymOverview`, which stores nothing.
- **The weekly target is the one quota, and a week takes it from its
  Monday** (D127, D214). The target is a number from 1 to 7, chosen in the
  introduction and changed in the settings; the settings hold the value in
  force today and every change appends a snapshot. A week reads its target
  from the snapshot in force on its Monday (`weekTargetOn`,
  `core/config/closure.ts`), so a change applies from the next week; the
  week the app was set up in takes the first snapshot; a week before that
  has no target, which is no data and never a miss. Home's «Diese Woche»
  counts the running week against that week's own target
  (`loadWeekStreak().thisWeek`, D227): a target lowered today completes
  nothing.
- **A week is held from half its target, and the streak counts held
  weeks** (K4, D222; `core/streaks`). Held: at least half the target,
  rounded up; full: the target. The streak is the weeks in a row that are
  at least held; the running week never breaks it; full weeks are a second
  count that a break does not reset. **A day counts once, however many
  workouts it holds** (D250), and a sentence that counts a week counts
  training days. A week with a day of pause is neither
  a break nor a gain unless it was held or full all the same, and the week
  the app was set up in is never a break. Derived on every load
  (`loadWeekStreak`): a workout entered later for a past day gives another
  answer next time, and nothing of a streak is stored.
- **A workout counts from its first saved set** (D128). Opening a workout,
  free or planned, writes nothing; the session is created with the first set
  — a free one as a bare session, a planned one with its snapshot — and a
  picked exercise is a pending row, never a stored 0×0 set. Sessions stored
  before this stay history. A session the user empties is deleted, and an
  undo or the next set brings it back with the same id; only a new set
  reopens a finished workout (D137). **A day can hold more than one
  workout** (D250, the owner's order from his iPhone; it replaces "a day
  has one workout" of D128, D137, D233, D239): a running one — a set and
  no `finishedAt` — is continued, and once it is ended a start begins a
  workout of its own, with a session of its own. **A set and the workout it
  begins are one write** (D275), and so are the last set and the workout
  that goes with it, and both undos (`addSet` with `begins`, `takeAway`,
  `bringBack`): the app closed in between leaves both or neither, never a
  workout without a set.
- **The workout is a layer over the screen it was started from, and shows
  one exercise** (K6, D233, contract §10; `features/workout/`). Home, the
  list and PR stay mounted beneath it — a body there is held, never
  taken down — and Back closes it like any layer, keeping what was typed
  for the next opening of that workout — by its session, or before its
  first set by its day and the choice it was opened with (D250), and
  under its session once its first set has made one — and after every
  write it did not wait for, as that write left the page; an emptied
  workout comes back as itself with its next set (D137). The
  screen's own back button
  keeps nothing; both leave the workout running. On its stage stand the
  exercise's name, its distribution — every share, the small ones too, in
  white, never in the muscles' colours (D266) — and a window on its main
  group. **The other exercises stand by their state, not by their place**
  (`exerciseState.ts`): «Als Nächstes» whatever still has an open row, a
  skipped one too, and «Erledigt» the rest; a tap makes one the exercise on
  the stage, and the bar leads on («Weiter: Latzug», «Training beenden»).
  «Übung tauschen» changes this workout and never the plan; an exercise that
  has a set keeps it.
- **Upcoming exercises show names and dots** (D281). To remove the current exercise, open «Übung tauschen» and tap «Entfernen». Undo remains available (D287).
- **A row starts empty, and last time stands grey in it** (D251, the
  owner's order from his iPhone; it replaces D233's "one tap confirms";
  `features/workout/nextSet.ts`). Last time's working set at the place of
  the one that comes now — where there is none, the set before it in
  this workout, otherwise nothing — is the fields' **placeholder**, in
  the exercise's unit, and the hint under the row says what the grey
  numbers are — or the pills beneath it do. **A field is never filled by
  itself: only what is typed or tapped is stored** — and a weight typed to the letter as its grey
  number says is the load of the set it came from, to the gram (D130,
  D251): re-parsing rounded pounds would move it. A tap on the check confirms the visible
  suggestions, keeping what was typed. Leaving a row never accepts grey
  numbers. A missing value without a suggestion stays missing (D281).
  **The open row comes into sight as it opens,
  clear of the bar**, and the focus is never moved for it: a row that loses
  it is stored (D237).
  A row needs what it needed before: weight and repetitions; for a
  bodyweight exercise the repetitions — an empty added weight is nothing
  added (K8); an assistance is typed, never assumed; a hold its seconds.
  **«Last time» is the latest earlier workout that holds the exercise**
  — by its day, then by the order of the day's workouts — never a later
  one (D250). A row stands open by itself until this workout has as many
  working sets as last time, three where there was no last time; then
  «Satz» asks for one more. **No field is marked**: a tap into one puts
  the caret after the number, on focus and again when the tap ends —
  nothing calls `select()`.
- **A pill fills the open row and stores nothing** (D266, `pills.ts`):
  «Wie zuletzt» or «Wie Satz 2», «+1 Wdh.», «+2,5 kg» — the load of last
  time to the gram, without a keypad; «Wie zuletzt» never touches a number
  typed by hand. **A row whose last change was a pill waits for its check**:
  the first tap that leads away is held once and says so, the next goes
  through with the values still in the row — and so does a typed row that Back
  kept (D279). It is the one exception to the
  rule below, because a pill is tapped before a set as often as after it.
- **A set confirms itself when it was typed** (D237, D251, D266). Every field
  the open row needs is filled, the last of them by hand, and the row is left — «Fertig» on the
  keyboard, a finger anywhere else: the set is stored as if its check
  had been tapped. From the weight to the reps of
  the same row is not leaving, nor is a finger on the row's check or on
  the unit of the row (`data-of-row`), nor a workout closed by Back with
  the focus still in the field. A row with nothing typed — or typed and
  emptied again — waits and says nothing; **one left half-typed says
  what is missing, writes nothing, and the tap that left it goes no
  further — once** (D251), as for the question below: the next tap
  outside it with nothing typed since goes through, and what was typed
  stays in the row; typing again holds the next one again. Left and tapped is one set:
  the write is asked for the row's place and adds nothing where the
  exercise holds another number of sets by then (`confirmRow`, D131). The
  row is left inside the event wherever the browser or the finger says
  what took the focus (`components/pressOrigin.ts`), so its write stands
  in the queue before the tap's own. **A click outside the row leaves
  it too, while the focus is in one of its fields or went from there to
  the row's own unit** (D241, `heldByOwn`) — a screen reader's double
  tap takes no focus, and a tap on the unit took it out of the field
  long before — on its way down, before it reaches what was tapped; a
  press alone never does, and a row nobody touched is never left. Where leaving raises the question (K6) the click goes
  no further, and for as long as a question stands no click outside a
  sheet does. What was typed for a row is forgotten once the row is a
  set. The check
  of a done row takes the set away, with «Rückgängig» — but not within a second
  and a half of the row having stored itself: «Fertig» and then the check is one
  set (D279). **An element around the row names nothing**: Safari hands a tapped
  button's focus to the workout, and the row asks the finger instead. **A write
  the browser gives up is said, and nothing closes over it.**
- **A record is said in the row it fell in, and nothing of it is stored**
  (K1, D238; `core/gym/marks.ts`). A set carries «Rekord» when it beats
  the record that stood before the day and every set of the day before
  it — in its own workout and in an earlier one of the day (D250) —
  never on an exercise's first day (A7) — with what it is more in
  what was typed: «+2,5 kg» where the load is more, «+1» for more
  repetitions at the same load, and no step where neither holds
  (`stepBetween`). A set that
  only beats last time's set at its place carries what it was more as a
  green mark and no frame (question 34, D266, D269). Both are derived when
  the workout is read; no screen compares a set by a rule of its own. A
  record's row pulses once over `--duration-reveal`, and after either the
  muscle in the window turns green — a picture.
- **A set far above the rest is asked about before it is stored** (K6,
  O3, D238; `core/gym/plausibility.ts`, `GYM_PLAUSIBILITY`): more than
  one and a half times the highest load the exercise has seen, 200 kg and
  more where it has none — and on its whole first day, whose sets are a
  ramp and no history — a hold of twice the longest. «Korrigieren» is
  the main button and stores nothing; «… stimmt» stores the set as typed.
  A done set corrected to such a load is asked about the same way.
- **The workout ends on a screen that says what was done** (D238,
  contract §10; `features/workout/WorkoutDone.tsx`): after «Beenden» with
  something stored, inside the workout's layer. **«Heute gegen letztes
  Mal»** (D269, `againstLast` in `core/gym/marks.ts`) is one row an
  exercise with one mark: a record, the step, «gleich», «weniger», «erstes
  Mal» — better is what the trend calls better (D259), and only better has
  a colour. **The body on its stage shows this workout, never the trend**
  (D273): green is a group one of its exercises went better in, everything
  else trained is plain and nothing is red; how the groups stand is said
  beside it, under «Trend». The stage counts what was better beside duration
  and sets — a nought is left out (D275); beneath stand the week against its
  own target, with a sentence that promises only what the week still has
  days for, and «Als Plan speichern» after a free
  workout. «Fertig» closes it; Back leads into the workout again, and the
  next set opens that one again (D137). Everything on it is read when it
  is shown (`loadWorkoutSummary`, `loadWeekStreak`): the duration is the
  time between the sets saved on the workout's own day, a pause of more
  than an hour left out (`core/gym/duration.ts`, D241) — a set added days
  later stretches nothing — and `finishedAt` is still read by nothing
  derived.
- **There is no limit on the number of plans** (O7, D238).
- **A milestone is a mark that is collected, derived from the sets and
  stored nowhere** (K5, O1, D240; `core/gym/milestones.ts`). 46 marks in
  twelve rows, the owner's list: loads in kilograms whatever unit a set
  was typed in, repetitions in one set without a machine's help, three
  rows relative to the bodyweight in force on the day of the set, the
  streak and the full weeks. Each row counts the one built-in exercise it
  names; a warm-up counts for a load — moved is moved. Take the set away
  and the mark is open again. **A streak's mark stays once reached** — a
  break does not take it back — and is derived all the same. It is no
  rank and no score: nothing weighs one mark against another. **No screen
  shows them since V5** (D255): the derivation and its tests stay
  (`achievementsService.ts`).
- **PR shows the heaviest singles** (D285, replacing D264). The portal
  shows name, weight, date and improvement. Swipe or use the collection.
  No drawn implements. Keep plate arithmetic and the existing one-rep
  rules in `core/gym/singles.ts`. A separate attempt never affects the week.
- **The bodyweight has a history, and it is neutral** (addendum §4,
  D240; `BodyweightSheet.tsx`): the weight in force, what changed since
  the last entry, a line over all entries — never a state's colour and
  never the accent: less is not progress by itself. **Its figure rests in
  grey on the last weight and stores nothing until it is moved, typed or explicitly repeated from yesterday**
  (D265); a weight more than 10 % off is asked about once, a second weight on
  one day corrects the entry, an entry of the last seven days can be opened,
  corrected and removed with an undo, and it enters no
  state and no figure. **It is the one place a weight is entered**
  (D235, D241) — Food's goals open the same sheet: the card of a bodyweight
  exercise in the workout says
  the value and opens this sheet — for the workout's own day, which the
  sheet names where it is not today — and holds no field of its own.
- **What the user says about himself is kept, and only with a goal** (D265;
  `settings.body`, `core/model/body.ts`): the aim, the birth year, the
  height, the sex the formula knows, everyday life, sport, goal weight and deadline (D284) — optional as a
  whole and in every field, never filled in for him. No weight and no result
  is in it: need and target are derived (`core/food/profile.ts`), and a goal
  never changes by itself.
- **When the data was last saved is a recorded fact, and the file says it
  too** (question 37, D246): `settings.lastBackupAt` is the moment of the
  latest backup, the file's own `exportedAt` — written into the file's
  settings by `exportBackup` and recorded on the device once the file was
  handed to the browser (`saveBackupFile`, `recordBackup`), so the device
  and the file hold the same rows. It only moves forward, it is absent
  until the first backup — «Noch nicht gesichert», never a date — and
  whether the browser kept the file the app cannot know: the row says
  «Zuletzt gesichert am …» and promises no more.
- **«Daten dieser App löschen» takes two steps and offers the backup
  first** (question 14, D240; `deleteAllData`). One transaction empties
  every store of this app's database and leaves the record of a device
  before its introduction, in the language it had — the introduction has
  no place to choose one. Nothing else is touched: not the database of
  the app before WP4, not the switch of the measuring display. What was
  typed before — the drafts in memory — is forgotten with it, as after an
  import (`forgetDrafts`, D241): the app is not loaded again.
- **A plan is a place, and its screen stores every change at once** (K9,
  D239, contract §15; `features/plans/PlanScreen.tsx`). «Pläne» is a list
  of cards; a plan has an address (`#/plans/<id>`, `#/plans/new` for one
  in the making), so Back walks plan, Pläne, Home, and an address that
  names no plan leads to Pläne. There is no «Sichern»: a new plan is
  stored the moment it has a name and a first exercise — until then it is
  a draft in memory — and its address is rewritten in place. **A name
  typed is stored when the screen goes, too** (D241): Back unmounts the
  field without a blur, and whether a plan in the making is still a draft
  is known only once every write has had its turn — never keep a draft of
  a plan that exists. A stored
  plan may be emptied; it cannot be started and the chooser does not
  offer it. Deleting a plan happens at once, with «Rückgängig», which
  puts the same row back (`restoreTrainingPlan`). When a plan was last
  started is read from the sessions (`planLastStarted`), never stored.
- **«Training starten» asks which workout where there is a plan** (D239;
  `PlanChooserSheet`, `useTrainingLauncher`): the plans, **the one whose turn
  it is at the top with «Als Nächstes dran»** (D261, `duePlanId`: read from
  the workouts of the last three weeks, stored nowhere and never started by
  itself), then the one started last, and «Freies Training» beneath them. «Training fortsetzen» asks nothing. **A workout of the day that
  runs is continued by every start** — the dock, a plan's card, the plan
  screen, «Freies Training», «Letzte 7 Tage» — and a start that chose
  something else says so; **once the day's workout is ended, «Training
  starten» asks again, and the choice begins a workout of its own**
  (D250): no start continues an ended workout.
  Today's ended workouts stand beneath, under «Heute», each a row that
  opens it — two taps from Home to correct one; without a plan the
  chooser opens only where today has an ended workout, and otherwise a
  free workout starts at once. The dock's word and the launcher read one
  function (`runningSessionOn`), and so does every other start.
- **The search is one sheet, in a plan and in the workout** (K9, D239;
  `features/gym/ExercisePicker.tsx`): tall, at a fixed height, never
  dragged, the focus in its field; a filter by primary group and one by
  how an exercise is loaded; «Zuletzt genutzt» read from the sets
  (`recentExerciseIds`); several rows ticked and added in the order they
  were ticked. An exercise of one's own is made there, and the form draws
  the distribution its choice gives (D220) — nobody types a percentage;
  «Zurück zur Suche» leads back to the list with the ticks still set
  (D241). **It understands what is said in a gym** (D271,
  `core/gym/search.ts`): another form, two words written as one, the other
  names an exercise has (`EXERCISE_WORDS` — the same exercise, never one that
  is alike), a typing error. What is only close stands under «Ähnliche
  Übungen», and an exercise that is not here is never taken for its
  neighbour. What people type is `searchWords.ts`: a change keeps it green.
  With a phone's keyboard open the sheet ends above it (`OnKeyboard`), and
  its filters give their room to the hits.
- **A row is sorted by its handle and swiped away, and both have a second
  way** (K9, D239, contract §13; `components/rowGestures.ts`,
  `.sort-row`). A drag begins on the six dots and nowhere else; a swipe
  removes, with «Rückgängig». The second way is a tap on the handle — a
  sheet with «Nach oben», «Nach unten», «Entfernen» (`RowMenuSheet`) —
  and the arrow keys on it. A press on the handle is a drag only after
  ten pixels: a thumb's tap rolls, and must still open the sheet (D241).
  Do not add a gesture without one.
- **The order of a workout belongs to the workout, and is stored with
  it** (K9, D239, D245). `orderSessionExercises` reorders a planned session's
  own snapshot and never the plan. **A free session says its order in a
  field of its own** (`exerciseOrder`, question 16): the exercises that
  have a set, in the page's order — written by the workout's write queue
  after every write, never a line for a picked row (D128), read by
  `loadSession` for the workout, its closing and «Als Plan speichern»,
  and by nothing that scores. A free session still has no snapshot; a
  session with one never carries the field, and its absence on an older
  free session is an era — the order of the first sets — never
  backfilled.
- **Seven days back** (K11, D240; the rule is D132 and D133). A session,
  a set or a weight entry reaches today and the seven days before it,
  nothing older, nothing ahead, and no day before the app was set up. A
  day's window is read from its own snapshot (`sessionWindowDays`), never
  from today's constant — seven from the first snapshot of this database
  (a new database for the preview, and from the first day in the live
  app). The rule lives in `core/config/closure.ts` and is asked of
  storage in `services/writeRule.ts`; never re-implement it in a screen.
  A session keeps its day.
- **A past day is reached through «Letzte 7 Tage», in the settings**
  (K11, question 18, D240; `LastDaysSheet.tsx`, `loadLastDays`): for
  logging later *and* for correcting — never «Training nachtragen», and
  no list of past workouts. The sheet shows the seven days **before**
  today, yesterday chosen; a day with a workout carries a dot and says in
  its name how many it has; **each of its workouts opens as a row**, in
  the order they began — a time named only where it is of the workout's
  own day — and beneath them — or alone, on a day without one — the
  plans and «Freies Training» begin another, or continue the one of the
  day that runs, and the words over them say which (D250); a day before
  the setup says so and offers nothing. The Sixpack-Workout of a past day is
  rated there too, under the same write rule (D272). **The workout of another day names its day** above its
  progress — and so does one left open over midnight, which stays on its
  day in the same session.
- **`finishedAt` is a fact nothing derived reads** (D129): a timestamp
  after «Beenden», `null` while a workout is running. It decides only what
  the dock offers (D233) and what its tap does: «Training fortsetzen»
  while a workout of today with a set is not finished, «Training
  starten» otherwise — which, after «Beenden», asks again and begins
  another workout of the day (D250).
- **A set knows the unit its load was typed in; the setting is for what
  has no set** (K7, D232; D130 for the storage). Sets stay grams and
  weight entries kilograms; kg and lb exist only in `core/gym/weight.ts` and
  on screen. A set carries `weightUnit`, read by nothing that scores; **the
  unit of an exercise is the unit of its latest set** (`unitOfSets`),
  stored nowhere else, and the setting is the unit of an exercise without
  a set, of the bodyweight and of the work volume. In the workout a set is
  shown in its own unit — the number typed is the number shown, pounds
  with up to two decimals; the muscle sheet and the exercise detail print
  every set in the unit **it** was typed in too, with the load it was
  scored with (D238, `GymOverview.setUnits` — for the screen's words
  only). Write a weight only when its value changed —
  re-parsing rounded pounds moves stored grams — and never read an emptied
  field as zero.
- **An undo puts back what was removed** (D131): the same rows, the same
  line in the same place, within the edit window — never a re-add. A
  workout action decides from what is stored when its turn in the write
  queue comes, never from the render it was tapped on: the tap's own blur
  may just have saved something. **A tap is keyed by what it acts on**
  (D233): a second tap on the same row is dropped, a tap on something else
  waits its turn — never one flag for the whole screen.
- **An exercise-day is worth the mean of its best three working sets**
  (K1, D219): a set scores `effective load × (1 + reps ÷ 30)` — **a set
  held for time scores its seconds** (K8, D231) — and the
  day's value is the mean of the scores of the sets not marked as a
  warm-up — of the best three where there are more. A day on which an
  exercise has a working set is a **session** of it («Einheit»).
  `gymMetricOf()` (`core/gym/metric.ts`) is the one reader of a snapshot's
  `gymMetric` (`meanTopSets`, the divisor, the number of sets); no surface
  chooses a metric or computes a version of its own. **An exercise-day is
  one day however many workouts it holds** — the sets of all of them
  together, for the metric, the trend and the record (D250). The order of
  the sums is fixed — by date, exercise id, the order of the day's
  workouts (`performedAt`, `createdAt`, id) and set order, the scores of
  a day in descending order — so the same sets give the same bits on
  every device.
  A warm-up is a fact on the set (`warmUp: true` or absent), set by hand,
  never detected and never backfilled: it opens the session and counts for
  the week like any set, and never for the metric. The set's number is the
  mark's control; a hint under the sets says so until a set has been
  marked once, and that it has is a recorded fact
  (`settings.warmUpMarkUsed`), not a thing derived from the sets (D175).
- **The record of an exercise is its best set of all time** (K1, D219;
  `core/gym/records.ts`): the highest set score over every session, the
  earlier of two days that reached it. It is reported only from the second
  session of an exercise — the first sets the mark (A7). Derived, never
  stored: delete the set and the record is the one before it.
- **An exercise has a distribution, and belongs to a group from a fifth of
  it** (K2, D220). A catalogue entry's `shares` are whole percents that
  sum to 100; an exercise of the user's has one primary group and at most
  two more, and its distribution follows from the choice: 100, 70/30 or
  60/20/20 (`core/gym/distribution.ts`) — nobody types a percentage. From
  a share of 20 an exercise counts for a group: for its state, its trend,
  when it was last trained, the exercises listed under it and its work
  volume. Below that it gives the group nothing. Which groups an exercise
  belongs to is the distribution of its latest session.
- **An identity a comparison is grouped by must depend only on the record's
  own facts.** A set carries its own distribution, so adding, editing,
  deleting or re-mapping anything else cannot change what an existing set
  counts for. Anything that groups by looking at neighbouring records
  reinterprets history the moment one arrives.
- **The pause is a switch, and what is stored is the stretch of days**
  (K10, O10, D240; D116 before it; `core/pause`, `pauseService.ts`). On:
  a pause from today, without an end and without an upper limit; on the
  day it is switched on its beginning can be moved to the Monday of last
  week and back, and on no later day. Off: it ends with yesterday, and
  one that began today leaves nothing; on again the same day takes the
  same pause up. One row, its first day and — once it is over — its last.
  Logging is never blocked by one, and a workout ends none. **Three
  things read a pause, all in the core**: no day of one counts towards a
  muscle fading or going untrained (K3, D221), none towards an exercise
  resting (D224, `restsOn`), and a week with a day of one is neither a
  break of the streak nor a gain (K4, D222). Home says that one runs and
  since when, and ends it with «Rückgängig». Do not describe an effect it
  does not have: a pause changes no exercise's trend, no record and no
  volume. **It can move a group's figure in one way** (D249): days of a
  pause between an exercise's last session and its group's last training
  day keep that exercise from resting, so a pause switched on from last
  week can bring a resting exercise back into its group's mean. Do not
  bring the planner back — two dates, 28 days, pauses ahead.
- **A built-in exercise is written down, never inferred** (D87, D93,
  D171, D188, D220): its groups, its primary ones, its distribution, its
  load type, its equipment and its movement stand on its catalogue entry,
  and none of them is read from a name. The 49 entries before block 7D keep their ids, roles, load
  types and names for good — but for the plank, held for time since K8 by
  the owner's answer (D231); an id, once released, is never reused. The
  catalogue has 140 entries since block 4 (D239): the muscle-up and five
  holds — side plank, hollow hold, L-sit, wall sit, dead hang — came with
  it, and `catalogue.test.ts` pins them beside the ones before. **A
  built-in is loaded, and distributed, as its entry says**
  (`catalogueLoadType`, `catalogueDistribution`): the copy a device stored
  keeps its name and is never what says how the exercise is loaded. The
  search (`core/gym/search.ts`) reads the entry and the words of one place;
  it finds a group by its primary role only, and nothing that rates reads the
  movement or the equipment.
- Colour is never the only carrier of meaning.

## Food

What is stored are entries with a copy of the food as it was, own foods and
meals, goals with the day they begin on, and confirmed days. Sums, shares,
averages and what is left are derived (`core/food/`).

- **A value that is missing is unknown and never a nought**, in a sum, a
  share, a chart and an average: «≥» before a sum, «7 von 10 Zutaten» beneath
  it, «–» where nothing is known (`sum`, `useFigures`). A generic value is
  never handed to a brand's product in silence.
- **The values come from three places, and each is named**: the Swiss
  database, which ships with the app, a brand's label at Open Food Facts —
  asked only on a tap or by the switch the user set, with the search word or the
  barcode and nothing else —, and what the user typed.
- **The day** (D262): the ring is its energy against the goal, split by the
  energy of the three macros; a meal says what was eaten; an empty one offers
  the latest of the last seven days with one tap and an undo.
- **The search says what it did** (D267, `find` in `core/food/catalogue.ts`):
  its first row is what the plus enters. What is only close, a corrected word
  and a dish taken apart say so, and a brand that is not there finds nothing
  that would pass for it. **Nothing is claimed in silence** (D277): four letters
  left over are said, a neighbour stands under «Ähnlich zu …», and where every
  neighbour would be wrong the list is empty. A word written to its end is never read as half
  typed, and a food eaten before stands first only where it is what the word
  means. What people type and what then stands first is
  `queries.json` — a change to the search or to its tables keeps it green.
- **«Alles zusammen» enters a dish with one tap** (D275, `Together.tsx`), and
  only where nothing in it is a guess: up to five foods, each what was typed or
  its corrected spelling, every amount known (`isKnownPortion`), no food twice.
- **One amount field with minus and plus** (D283). Start a scan at the last
  amount, else one pack, a serving or 100 g/ml. Keep ordinary starting
  portions and meal units without a second row of buttons. An amount
  is said the way people say it — «2 Eier zum Frühstück», «3 dl» — and what was
  weighed stays grams. **A count is of pieces, and what stands beside a dish has
  an amount of its own** (D277): «1 Stück Pizza» is a slice, ten cherry tomatoes
  are no ten tomatoes (`small`), the milk in a coffee is no glass (`company`).
- **An amount that was typed goes with its own food, or with none** (D276,
  `core/food/amount.ts`): «Poulet 200g Reis 100g» is cut at its amounts, «2
  Käsebrot» counts each part, a weight is shared out among a dish's parts in
  their usual proportion. A percentage and a number that begins a name are no
  amount. Where it is not certain what an amount belongs to, each part is
  chosen by hand (`oneByOne`).
- **What the days hold stands together** (D270, `core/food/days.ts`): seven
  days, each against the goal in force on it; an average is made of days that
  hold something, says of how many, and today waits until tomorrow.
- **The user chooses the goal** (D265, D284, D287). An early future date
  requires an explicit tap to keep it. Show the estimated date separately
  and retain the limits in `core/food/nutrition.ts` and `profile.ts`.
  Recheck after changes. Only accepting the proposal updates the target.
- **No colour in Food says good or bad.** The three macros have a colour each
  as a mark beside their name (D260), and that is all.

## Interface rules

- **The visual contract is [`docs/wp4/vertrag.md`](docs/wp4/vertrag.md)**
  (D205), with the owner's [addendum of 8 December 2026](docs/wp4/nachtrag-2026-12-08.md),
  which goes before it where they differ: how every screen looks and
  speaks. It replaces the WP3 contract (`docs/wp3/vertrag.md`, D160) where
  its §1 says so; the rules below are the ones that stay true.
  `src/styles/designRules.test.ts`, `contrast.test.ts`,
  `scripts/verify/wp4-shell.mjs` and `scripts/verify/onboarding.mjs`
  enforce them.
- **The introduction is variant A, and its glass stays there** (addendum
  §3, D216): four pages on the gradient of the app icon — Willkommen, the
  weekly target, the unit, «Alles bereit» — with the icon's star, glowing,
  and no 3D body. Its words are the owner's, but for two sentences V9 had to
  put right. **Nothing is
  chosen for the user** (D197): the seven marks and the two units open
  empty, and the page's button waits — it is never disabled; a tap on it
  says why and goes nowhere. Do not bring a default into the flow:
  `GYM.DEFAULT_TARGET_PER_WEEK` is what an unreadable target falls back
  on, never what the introduction starts from. Nothing is written until
  «Zu Home». **Glass with a blur exists here and nowhere else**, because
  no body runs beneath it — as a layer *behind* a card's content, never
  the card itself (D199); where there is no blur, or less transparency is
  asked for, a card is solid. Its tokens are `--onboarding-*`, and
  `designRules.test.ts` fails if a file outside `features/onboarding/`
  reads one or blurs anything. **Its ground is the draft's, deepened where
  text stands**: the icon's light keeps to the first 150px, all small text
  is white, and every line is measured at its pixels against the middle
  and the lightest tenth of its ground (`scripts/verify/onboarding.mjs`);
  a line that does not reach 4.5:1 gets a deeper ground, never a smaller
  size. The star is the icon's own path (`OnboardingStar.tsx`, held
  against `public/icon-full.svg`); the icon is not touched. It speaks in
  the system font: no stylesheet loads a face or sets a family of its own
  (D191). **Only a preview build replays it** (`app/preview.ts`: a
  statement of the build, `VITE_MOMENTUM_PREVIEW=1`): Einstellungen →
  «Einführung ansehen» walks the flow as a rehearsal that hands nothing
  to storage — never in the live app. The same card of a preview build
  offers «Prüfdaten laden» (D229): after a question it replaces the
  device's data with the check profile, through the import like any
  backup — and never in the live app either. **The check data is packed
  into a preview build and into no other** (D248): `PREVIEW_BUILD`
  (`app/preview.ts`) is a constant the build folds — `vite.config.ts`
  writes the variable into every build as a literal —, and
  `features/backup/previewOnly.ts` is the one place that names
  `CheckData`, by an `import()` behind it, so a live build holds neither
  the row, nor its words (they are the component's own, in no catalogue),
  nor a row of `checkProfile.ts`. Only a dynamic import behind the
  constant removes a module: a static one left the profile's tables in
  the bundle. `release.mjs` reads the live build's files for it, and
  `previewOnly.test.ts` holds that nothing else imports either file.
- Design tokens only (`src/styles/tokens.css`): no colour, font size, layer
  or duration is written anywhere else, and `designRules.test.ts` walks
  `src/` for one. The exceptions are the dev harness `BodyDevPage.tsx` and **the app
  icon, a fixed graphic** (D198): its colours stand in its
  SVG files under `public/` and nowhere else. The owner's first drawing
  is kept byte for byte (`docs/wp3/prompts/aufraeumen-icon/icon-full.svg`)
  and never edited; `tools/icon-source.mjs` holds the values he chose for
  it afterwards (D203) — the star larger and sharper, the sheen clearer,
  each a number of his own SVG — and `tools/render-icons.mjs` makes
  `public/icon-full.svg`, the rounded and the small drawing and the four
  PNGs from the two (`--check` says whether all seven still are what it
  makes). Change the icon there, never a file by hand, and never redraw
  it: a change to it is a number of his drawing, and his to choose.
  `contrast.test.ts` parses the token file and will fail a colour that does
  not clear its promise.
- **One set of tokens, and a stage at the top of every screen** (D206,
  D209, D211; they replace the two worlds of D145 and D148). `tokens.css`
  has one `:root` and no `[data-world]`: a light ground (`#f4f4f8`) with
  solid white cards, and at the top of every screen the stage — the violet
  gradient of the app icon, white text, buttons as a light fixed gradient.
  The status bar is `black-translucent`, so iOS draws its white clock over
  the app: Home's stage is large, every other place's is a header with its
  title (`StageHeader`), and `StageBand` keeps the clock on violet while a
  page scrolls; a screen that gets its new form later carries a violet
  header until then. Small text on the stage is white and stands only
  where the ground is dark enough; a state-coloured figure there is mint
  and at least 24px; where a text does not reach 4.5:1, the ground is
  deepened, never the text made smaller (addendum §2). `contrast.test.ts`
  holds the one set and the stage at each stop of its gradient.
- **Colour has three jobs, and a muscle's own colour is a fourth thing**
  (D154, D160, D226, contract §2.1). The accent means *operable* — a
  button, a link, the chosen option. The state colours mean *the state of
  the data*: the figure, the chip, a chart's end point. Everything else is
  neutral. **A muscle's colour is what is drawn of the muscle** — the dot
  before its name, its line with the wash beneath, the bars of its work
  volume — never text, never on the body, never alone (not all ten reach
  3:1 as a mark: the name stands beside it), and never a state: the two
  are not mixed in one mark. `designRules.test.ts` names the files that
  may read one. **Food's three macros have mark colours of their own**
  (D260, `--macro-*`, on the stage `--stage-macro-*`): never for text, always
  beside the name. PR uses the violet portal and a light collection
  (D285). Do not bring back a pastel
  family, a `--domain-*` alias,
  the four-step status palette, `--data-ink` or the mint of WP2 — the mint
  figure on the stage is a state colour (D209), not that family.
- **There is no glass on the ground, and no `backdrop-filter` in the app**
  (D206, contract §2.5): cards are solid. The one named exception is the
  introduction (above). On the stage a button is a fixed light
  gradient (`--stage-glass`) with its edge, and `--stage-glass-solid` under
  reduced transparency; text on that glass is measured where it stands
  (D209). Nothing
  blurs over or under the 3D canvas while it can move, and **a sheet
  stands over a still body** (D182). Every sheet asks
  whatever can draw by itself to stop and stands once it has
  (`app/stillness.ts`); under it no frame arises unless one is asked for.
  **The one sheet that rises over a body still on its way is the muscle
  sheet, and it has no glass at all** (D185): a solid surface on a scrim
  that neither dims nor blurs (`overBody`), at every moment, while the
  camera brings the group into the strip above it; its screen holds the
  viewer from the moment the camera rests. Do not open a sheet over the
  body by another way, and do not give the stage a card. The ground is one
  layer, painted by the shell and by a full-screen overlay; a header never
  paints it again.
- **A sheet stands on the ground's colour** (D239, contract §9):
  `--surface-base` under solid cards and pill fields, its cross a white
  disc of 44px whose own box is the target. It leaves the way it came: what
  fades is a picture of it, the sheet itself is gone at once (`fadeOut`, D275).
- **A sheet is as tall as its content and does not move — except the one
  with two heights, and the search, which has one fixed height and no
  grabber** (D185, D239, contract §9): the muscle sheet opens at two
  thirds of the screen, is dragged to 92 % and down to close, and hands a
  drag over between itself and its content as a phone does
  (`components/sheetDetents.ts`); the two shares are tokens. **A grabber
  stands only where one can drag**, and there it is a control with a name
  that changes the height. Do not give a sheet with fields a drag, and do
  not draw a grabber on a sheet that cannot be dragged.
- **A double tap on what gives way is one tap, in the whole app** (D276,
  `app/useDoubleTap.ts`): the dock, the bar at the foot of a screen, a page or a
  sheet, and the check of a set. The second tap, within 350 ms and 44px, met
  what stood there by then: another workout begun, a set taken away again, an
  attempt nobody made. The names are in `GIVES_WAY`; a new bar at a foot joins
  them, and a browser suite waits as long before it taps there twice.
- **A sheet's ground closes it only for a press that began there**
  (D236, `components/pressOrigin.ts`): the body acts on the release of a
  tap, so a sheet it opens is on the screen before that tap's click
  arrives — and a browser sends the click to what lies there by then. A
  click nobody pressed for closes as it always did.
- **A layer that Back closes owns a history entry with the address of the
  screen it lies on** (D185, `app/backLayer.ts`): the exercise detail, and
  **every sheet** (D187, D200) — `Sheet` registers itself, and a host that
  owns the layer already, as Muskelgruppen does for the muscle sheet, says
  so with `hostsBack`. **A sheet with fields loses nothing typed when
  Back closes it**: what stood in its fields stands again when it opens
  next for the same thing (`components/sheetDraft.ts`; in memory, handed
  back once, never stored), while its cross, the ground behind it, Escape
  and its buttons discard as they always did. A new sheet with a field
  keeps its draft the same way. A sheet is still not a place — no link
  names it and none is restored from an address — and `route.ts` knows of
  layers only that a move from a layer's entry takes that entry over. Do
  not write a layer into the hash, and do not call `history.back()` for one
  by hand: the entries follow the layers by counting. **An address is
  rewritten in place only when no layer lies on it** (D239,
  `whenNoLayer()`): a `replaceState` while a sheet is still closing
  rewrites the sheet's entry, and Back then leads somewhere the user never
  was. Whoever waits is told however the last layer went — by hand or by
  Back — and rewrites nothing once the address names another place
  (D241).
- **What lies beneath a standing layer takes no input** (D244, question
  52; `app/beneath.ts`): every sheet, the workout, its closing and the
  exercise detail say when they stand (`standOver`), and everything that
  is not the topmost of them is `inert` — out of the tab order, out of
  reach of the arrows above a phone's keyboard, of a pointer and of a
  screen reader. The toast's region stands above every layer and stays
  (`data-above-layers`). A layer reads who opened it before it stands and
  hands the focus back only after it has gone: an inert element takes
  none. A new layer says that it stands — never keep a list of fields to
  disable.
- **Text is measured at its pixels, not assumed** (D147, D149, D212,
  D216). `wp4-shell.mjs` reads the rendered pixels under every visible run of
  text on Home and every place at 320, 360, 393 and 430, down the whole
  page, and holds all of it at 4.5:1 (3:1 for large text). The stage's
  gradient, its haze and a sheet's fill are bounded by that measurement.
- **State colours have one definition** (D123, D208, D226): in
  `tokens.css` and nowhere else — `--state-up*` and `--state-down*` on the
  ground (the fill, the text-safe `-ink`, the `-tint` of a chip),
  `--stage-up`, `--stage-hold`, `--stage-down` and `--stage-down-strong` on
  the stage (the body's shader has pigments of its own for the same states,
  `features/body/studio.ts`), `--stage-figure-up` for the one large figure, `--danger-*` for what
  destroys or fails, and the ten `--muscle-*`. CSS uses `var()`;
  TypeScript and WebGL read the same file through
  `src/styles/statusPalette.ts`. Never write one of those hex values
  anywhere else — `statusPalette.test.ts` scans what ships for it. «hält»
  and «neu» are neutral on the ground: the text colour, a chip on the
  secondary surface. The four-step palette of WP2 and WP3 left in block 2b
  with its last reader.
- **One place makes a number a state, and it is in the core** (K3, D221,
  D259, contract §7): `core/gym/trend.ts` and `core/gym/state.ts`. It reads the
  whole history; its spans, seven days and three weeks, are counted back from
  the latest session and never from today (D274). A group's value is the mean of its
  exercises' trends, weighted by their share of it; it is shown with one
  decimal, rounded half away from zero both ways, and **the band is on the
  shown figure**: from +1,8 % it rises, from −2,6 % it falls, between
  them it holds — figure and colour can never part. Six states: rising,
  holding, falling, **overdue** (at least three training days, and 15 counted
  days or more without one), **new** (trained, and nothing to compare yet) and
  **untrained** (never, or too rarely to be overdue). Only a rise fades, from
  day 11 to 14 (`fadeOf`); a fall keeps its colour and passes into
  «überfällig», which is full on day 28 and ends with the next training day.
  No day of a pause counts. **Training that leaves nothing to compare is
  training** (`OtherTraining`, D278): a Sixpack-Workout, and sets that wait for a
  bodyweight, end a neglect and let rest what is no longer done beside them.
  «Leistungstrend» is the equal-weighted mean of the groups
  that state a value, and **"uneinheitlich"** a word beside a figure and no
  state: the exercises of a group more than ten points apart as shown
  (`isUneven`).
  **An exercise nobody trains any more rests** (D224; the owner's answer
  to question 2 of STOP 2a, D230): once more than 21 counted days
  lie between its last session and its group's last training day it gives
  the group nothing — it stays listed, keeps its own trend, and stands
  under «ruht» without a state's colour. So a group's figure changes on a
  training day — or when a pause is switched over days before it (D249) —
  and never by itself. One switch,
  `GYM_TREND.EXERCISE_RESTS_AFTER_DAY`; `null` is K3 read literally.
  The body, the flat figure, the rows, Home's figures, the muscle sheet
  and the exercise detail all read it; none rounds, compares or counts on
  its own. `features/gym/muscleState.ts` decides nothing: it hands the
  core's states on and prints the tenths the rule decided on
  (`shownChangeText`). The rule's numbers are constants (`GYM_TREND`), not
  a snapshot: a state is always today's reading.
- **The body is a porcelain figure, and only a change has a colour** (D257,
  D259, contract §7, §8). «hält», «neu», head with neck, hands and feet are
  the figure's own surface; a group nobody trains is the same surface a shade
  duller, and while nobody has trained at all the whole figure is one
  porcelain. «steigt» is green, stronger with its size; a loss and a neglect
  run from amber to red with theirs. The back is broad with no engraved grooves. The shorts are smooth cloth (D280) and belong to
  nobody. What a group shows is `bodyTone()` (tint, mix, heat; `BODY_MIX` and
  its three scales, `features/body/tokens.ts`), and `pigment()`
  (`features/body/studio.ts`) is the one place it becomes a colour.
  **A selection has no colour**: the chosen group keeps its own and
  everything else steps back. **Nothing glows around a muscle** — the shimmer
  of D225 is gone. On the ground «hält» is neutral, never the warning yellow
  (D153).
  **A range chooses what a chart shows, and nothing else** (D221, D228):
  in a group's detail, four weeks, three months or a year of its line and
  of its work volume. State and figure are the same whatever range is
  chosen, and no row and no colour depends on one.
- **The body's light is a studio in its own shader** (D257; it replaces the
  light tokens of D165): one wide key light, a fill, two edges, and what a
  hollow swallows baked into the points (`features/body/studio.ts`). No scene
  light, no texture, no tone mapping. The pigments are chosen for that light:
  measure on the rendered picture before changing one
  (`scripts/verify/body-colours.mjs`).
- **The body stands on a stage, not in a card** (D182, D227, D228,
  contract §8): one stage shape, `.muscle-stage` — on Home, in the right
  part of a stage that runs behind the status bar (D210, D211) beside the
  four figures, and under a group's detail, where the body's box rises to
  the top of the stage and the body runs behind the status bar. The stage
  is never lower than Home's figures need; a short phone scrolls. One
  framing for every stage — the camera's angle of view is fixed
  (`framing.ts`) — so the body's still stands exactly where the canvas
  draws the body, until the first picture and whenever a lost graphics
  context is being replaced: the stage is never an empty field. **There
  are two stills, front and back** (`features/body/assets/`, made by
  `tools/render-body-preview.mjs`), **and in close-up the still is seen
  through the window the camera will use** (`stillWindow.ts`, the group's
  box from the model in `regionBoxes.ts`), dimmed to the tone a body takes
  beside a chosen group. **The still carries the states like the body it
  stands in for** (`litStill`, D275), and the canvas's first picture begins
  with them: Home is never grey first. **The workout's window on an exercise's main
  group is that still too** (`features/workout/BodyWindow.tsx`, D233) —
  no second 3D body lies over a held one, and the owner's answer at STOP
  3a settles it for good (D235): the window is a picture that lights up,
  never a second living body. **It lights up as a picture laid over the
  still** (D238, `features/body/BodyPicture.tsx`): each group from the
  front and the back in the body's tones — a fall in two, faded into one
  another by its size — cut from the body itself
  by `tools/render-body-lit.mjs` (`litRegions.ts`,
  `features/body/assets/lit/`) — the closing screen's body is the same
  still with the groups this workout trained laid over it, from the side
  where something was better, otherwise from the one its sets went to more
  — weighed by their shares, never by counting groups (`sideShowing`,
  D241, D273). A change to the framing or to
  the body's colour means new stills. **Home's figures count nothing of
  their own** (D227, D268): «Leistungstrend» is `shownPerformance()`'s, the
  week and the streak are `loadWeekStreak()`'s, and «Muskeln» counts the
  states the body shows — rising, falling, overdue, each with its dot — and
  leads to all ten. What is not there yet is no nought: the streak appears
  with the first week that was held, and until something has been compared
  the stage says «Noch keine Farbe». The card beneath holds the strongest
  rise, the strongest fall and the group that waits longest (`homeRows`).
  Under the feet lies one disc whose
  colour fades to nothing (`--body-ground-*`, a light spot on the violet
  stage) — a gradient, never a blur and never a texture. **A frame is
  twelve draw calls** (`body-colours.mjs`).
- **How the body is operated is settled** (D182). The motion counts time,
  never frames: every value is in `MOTION` (`motion.ts`), a coast and a
  travel are the exact solution of their equation, and the next frame is
  asked for from inside the frame — never through a deferred
  `requestAnimationFrame`, which halves the frame rate. **A tap never turns
  the body**; a selection made in the list turns it when the group faces
  away. A tap means the surface that is seen, with twelve CSS pixels of
  tolerance (`picking.ts`); head, hands and feet are never chosen and are
  not see-through. Two fingers zoom between 1.0 and 1.8 and are never a tap
  and never a turn; a zoom is a window on the picture and a chosen group
  stays inside it. A double tap and the reset button set the view back and
  leave the selection. **The mark of the switch Vorne, Seite, Hinten
  follows the body's angle**, during a tapped turn too (the owner's answer
  at STOP 2b, D230): do not make it stay on the view that was tapped. A
  drag that begins up or down is the page's. The
  page's own zoom is never locked. A host can hold the viewer; held, it
  draws exactly one frame when what it shows changes, and advances nothing.
  **Above its sheet the body shows the chosen group** (D185): the host
  names the strip of the stage the sheet leaves free, and the camera
  travels to the window that puts the group in it (`framing.focusOn`) —
  zoom and place, never the angle, whatever zoom the fingers had left —
  and back to the whole picture at 1.0 when the strip is gone. A region's
  box is the box of the triangles it draws (`BodyModel.regionBox`): the
  regions share one vertex buffer. **After a detail the body stands whole
  again, whatever closed it** (D236): one finger on the viewer stops a
  turn and never the way back to the whole picture — only two fingers take
  the window over; a frame is drawn for a held viewer only while it is
  held (`HeldFrame`), and when the loop is back the camera goes on with
  what was asked of it meanwhile (`CameraRig.resume`) — a loop that is
  off drops a request, and a frame drawn outside the loop uses its own
  request up. **The window of a close-up keeps the camera's aspect**:
  never hand `setViewOffset` a picture of 1 by 1. `body-return.mjs` holds
  all of it against the stage's picture. **A touch that changes nothing
  draws nothing** (D184).
  While the still stands in, a finger moves nothing, and a lost context
  sets the view back to the start: the body returns where its still stood.
  **Nothing in the body's scene is given a value that is new on every
  render** — a function written in the element, or an object (an array of
  numbers is compared by its entries; nothing else is): the renderer takes
  it for a changed prop and draws a frame for every render of the screen.
  A render with nothing changed draws nothing, and so does a scroll of the
  page (`body.mjs`, `workout.mjs`).
- **The measuring display is a tool, not interface** (D181), and it stays
  in the release (the owner's answer at STOP 7B, D184):
  `features/measure/`, off until its user switches it on in the settings.
  It asks for no frame and stands beside the canvas, never over it. Its
  switch speaks everyday language and lives in local storage, nothing of it
  in the schema or a backup. The display itself
  is **the one place that may carry technical words**, each number with its
  unit. It knows nothing of three.js: the viewer reports to it.
- **The body model is built, never edited** (D165, D257).
  `public/models/momentum-body.glb` comes out of `python3
  tools/body/forma/build.py --install`, byte for byte (`digest.json`), from
  the CC0 data in `tools/body/makehuman/` and the outline read from the
  owner's picture; a change to the body is a change to that pipeline, and the
  regions' boxes (`regionBoxes.ts`, held against the model by
  `regionBoxes.test.ts`), the two stills and the lit pictures follow it
  (`tools/body/forma/README.md` names the commands). Head with neck, hands,
  feet and shorts are the inert zone; the validator's 79 check points
  (`tools/body/checkpoints.mjs`) hold where every region lies, and it runs
  first in `npm run build`. The borders between the groups are cut along
  smooth lines by the build: the app shows its colours, so every border is
  seen. No data enters
  `tools/body/` whose licence was not read in its own wording, and no
  Blender by hand.
- **Type and numbers.** The scale is 40, 28, 22, 17, 15, 13, 11 (D206, Q24),
  with one size above it for the one number in PR (`--type-pr`),
  and no text is under 11px; the face is the system font (Q8, D205). A
  number takes a figure step — `--type-figure-hero` (40, light) for the
  one main number on a stage, `-l` (28) on a tile and in a sheet's head,
  `-m` (22) in a strip, 17px semibold in a row — with tabular digits
  wherever numbers stand in a column and its unit smaller and secondary
  (`Figure`).
- **Density.** One side margin of 16px on every screen (`--page-gutter`),
  a card inset of 16px, a row at least 54px.
- **One order of buttons** on every screen: at most one primary, the tinted
  second step, a text button in `--accent-ink`, and quiet for the first tap
  of a destructive act — only its confirmation carries `--danger-ink`.
- **A chart** is the muscle's line with a wash of its colour beneath, or
  bars in the muscle's colour, with a fine zero line; the end point
  carries the state (contract §6, D226). The rows of a
  list share one scale, −8 % to +8 % — the change at which a fall on the
  body is all red, so body and rows speak on one scale (D180) — and bars
  start at zero (D163): a small change must look small. No
  data draws nothing: a group that is «neu», «überfällig» or not trained has
  no line in its row.
  **A line begins on the baseline of its first day** (D170, the owner's
  choice at STOP 7C, D187): the group's or the exercise's first training
  day in the range, at nought — in the row, in the sheet and in the
  exercise detail — so a single observation is the shortest line there
  is, never a dot floating over the zero line (`fromBaseline`,
  `exerciseLine`); a row shows the last twelve points of a long line and
  then no longer begins there. **A group and an exercise are drawn by one
  chart** (`TrendChart`, `trendChart.ts`, D268): the rows' scale, widened in
  steps of four where a line goes further and never cut off; a line that only
  rises stands on its zero line, one that only falls hangs from it, one that
  does both has the zero line between; time runs evenly, so a pause in
  training is a longer stretch and never a kink. An exercise's line is its
  trend session by session (D175), with its first and its last day beneath;
  one that has no trend yet is a sentence, not a chart (D170, D221). **No
  figure stands at a line's end** (D176, D268): the head carries it, and the
  line ends on it. **A line is a smooth curve that invents nothing**
  (`smoothPath.ts`): between two values it stays between the two — never
  swap it for a spline that overshoots. **The work volume's bars carry no
  state's colour** (D152) — the one chart whose last bar is no state: the
  running week is the muscle's colour in full, the earlier ones at 28 %,
  a week without a working set is a gap, and a year of weeks draws its
  bars close. All lines of the ten rows stand in one column (D169): beside
  a chart the figure's column has one width.
- **A screen that loads holds its layout** with calm surfaces
  (`LoadingBlocks`), no shimmer — and never for a load that failed, which
  says so and can be retried (`LoadFailure`). **What a card on glass says never
  changes under its glass** (D199): on the Gym hub of WP3 a glass card's
  text changed after its first picture, and an iPhone now and then kept
  only part of the new one. A card whose words arrive later is put there
  whole — mounted with them, or, where it must stand before them, a new
  element when they change (`key`), which a browser paints from nothing.
  The body is there before its history: the stage stands from the first
  render with the body's still in it, and the viewer's code and the model
  load beside the history, not after it (D182). **A screen one comes back to
  begins with what it showed last** (D275, `useLoadable`, `keep`): in memory,
  only as the answer to the same question, replaced as the fresh one arrives
  and forgotten with the drafts.
- **An empty state says why it is empty and what is missing** (contract
  §11, D163), and offers the one action that supplies it. Not trained
  lately is not "never": `features/gym/muscleGap.ts` keeps the four
  absences apart — never trained, nothing that can be scored, every group
  untrained for more than 21 days, too few sessions for a trend. Never
  answer someone who has trained with a first-time text.
- **A set is written load first, and a weight with the decimal mark of the
  language** (D232, question 20): «82,5 kg × 8» in German, "82.5 kg × 8"
  in English, «+5 kg × 10» for an added weight, «−20 kg × 8» for an
  assistance, «60 Sek.» for a hold — one place writes them
  (`features/gym/setText.ts`, `formatWeight`).
- **A figure is printed with a real minus sign and a no-break space before
  its percent sign** (D163): "−10 %", never a hyphen, never "100 / %" across
  a line end. **A change has one decimal** (D221): "+4,2 %" in German,
  "+4.2 %" in English, put together from the tenths the rule decided on
  (`signedTenthsText`), never formatted from a fraction. `i18n/typography.ts` has the helpers, `translate()` prints a
  negative parameter that way, and `typography.test.ts` holds both
  catalogues and the source to it.
- **A day of another year than the running one carries its year**
  (question 51, D247; `withYear`, `i18n/format.ts`): the three date
  helpers take the running day as a third argument, and a caller that
  shows a day which can lie further back than the last seven passes it.
  The running year is never printed, and a day that is always near —
  «Letzte 7 Tage», the workout's own day — is passed without.
- **A count is said in its own number** (D247, block 6): «1 Training»,
  «6 Sätze», «0 Wochen in Folge» — a streak of nought is a number and no
  dash — and a range of one day is that day, once (`backupWords.ts`).
- Touch targets 44px effective. A control may reach it with a negatively
  inset `::before` — but never one computed from a border width: a browser
  snaps a border to whole device pixels, differently per device. Where it
  can, make the control's own box the target and draw the shape inside it
  (`.bubble`, the body's reset button) — in a set's row the number and its
  unit are one field of 44px, not a narrow input beside a word (D233). The one exception to 44px is
  seven in a row that never wraps (D163, D240): the seven target bubbles
  — under 375px a bubble's target is 44px high and its share of the row
  wide — and the seven days of «Letzte 7 Tage», whose boxes touch: 44px
  wide wherever seven fit, at 320px their share of the row, 64px high. On the body
  itself a group is reached from twelve pixels beside it (D182).
- No horizontal clipping at 320/360/393/430px.
- Reduced motion and reduced transparency respected.
- Avoid technical vocabulary in user-facing copy — no "IndexedDB", "JSON",
  "service worker", "snapshot". The one named exception is the measuring
  display (D181), which is a tool: its switch and hint are everyday
  language, its numbers may be called what they are.
- German is the source of truth for strings; English is typed against it and
  placeholder parity is enforced by `src/i18n/catalogue.test.ts`.
- **An update is a worker other than the one that runs the page** (D204):
  `isUpdate()` in `app/serviceWorker.ts`, with the controller read when
  the worker reports, never before. A worker claims its page as it
  activates, and WebKit can tell the page of the claim before it tells it
  of the install — asking only *whether* there is a controller turned a
  first visit into «Neue Version verfügbar».
## Migrations

The database stands at schema 8 (`storage/db.ts`). It began at 6; 7 added the
stores of Food and of the single attempts, 8 the reviews. Both only add stores
and touch no record. The first version that rewrites one brings back two rules
of the database before it. **A migration never deletes a record.** And **two migrations that rewrite the
same store must not each open their own cursor**: requests inside one
upgrade transaction are served in the order they were made, so both read
the record as it was before either wrote and the later write wins with a
stale value — losing a version's work silently, and only on devices that
skipped a release. Migrations therefore *declare* their per-record
rewrites, and one pass applies them in version order.

A change to what the database carries from its first day — K1, the share
of each group on a set, the write window of seven days — is, until the
go-live, a new database for the preview and not a migration
(`docs/wp4/plan.md`, «Die Datenbanken der Vorschau»): only preview data
exists, and the live app opens `momentum-gym` with all of it from day one.

## Build and test discipline

- **`npm run test` must exit 0.** A green summary is not enough: vitest counts
  an unhandled rejection as failure while still printing every test as passed.
  Read the exit code, not the summary. This is how a release once shipped
  broken.
- **Typecheck is `tsc -b`**, never `tsc --noEmit`. `-b` enforces
  `noUncheckedIndexedAccess`, and an emitting typecheck once left stale `.js`
  files that Vite resolved in preference to their TypeScript sources.
- The vitest workspace has two projects: `berlin` for `*.test.ts(x)` and
  `sao_paulo` for `*.tz.test.ts` — date logic runs in a zone where local
  midnight has not always existed. All date arithmetic is anchored at midday
  for that reason. A test has thirty seconds there, not vitest's five:
  a slow runner once failed a long test on the clock alone — what a load
  may cost is measured by a test that says so, not by a default.
- **An effect never returns what a scroll method returns** (D275): newer
  browsers return a promise there, React calls it as a clean-up, and the whole
  app goes blank — in a browser, and in no unit test. Write it with braces.
- Browser and accessibility verification live in
  [`scripts/verify/`](scripts/verify/README.md) and are part of finishing a
  phase, not an optional extra. `npm run verify` serves the builds **as
  GitHub Pages serves them** (`scripts/verify/pages-server.mjs`), never
  through `vite preview`: its `Vary: Origin` made the service worker's
  cache refuse a precached chunk to its own import and kept one check red
  for months (D163, D200). A check that depends on the weekday it runs on
  is a broken check — say what the rule gives for the day. **One that counts
  what a page shows waits for it and asks for more than nought** (D275): one
  had compared nothing with nothing, and passed. `npm run
  verify` runs the sixteen suites named in `run-all.mjs`; the suites of WP3 are
  rebuilt or went with their subject (block 6; the README says what became of
  each, and their sources are in the history). **The suites of V5 and V8 stand
  beside them and are run one by one** — every check of Food is among them, so a
  change to Food is not checked by `npm run verify` alone. `verify-wp4.yml` runs the same on every push to
  `claude/momentum-wp4`, `body-reach` included. A suite names the
  database through `DB` in `lib.mjs`, and sets a device up by walking the
  introduction.
- **Every screen is measured at 320, 393 and 430, in both languages**
  (block 6, `scripts/verify/screens.mjs`), on the check profile: nothing
  wider than the display, no text cut off, nothing overlapping among what
  moves together, every control a target of 44px, every text at its
  pixels — and in English nothing left German, searched with the words of
  the app's own catalogues. A new screen, sheet or state gets a step in
  its walk. `scripts/verify/release.mjs` holds the candidate itself: its
  files, a cold start, offline after the first load, a backup and its
  import byte for byte, «Daten dieser App löschen».
## What this app does not do

No Mind, no check-in questions, no running, no rank, no
points (D215); no exercise database from outside — the catalogue ships with
the app as code (`core/gym/catalogue.ts`, D171, D188): no external
database, no API, no pictures, no instructions. Template plans exist since V8
and are the app's own (D261); no import of plans, no take-over of the data of
the app before WP4 (D214), no Strava OAuth, no backend, no login, no social
feed, no coach, no rest timer, no avatar editor, no muscle-group ranks, no
automatic change of a plan or a goal without the user's approval. In Food: no
advice, no judgement of a food or a day, no value guessed for a brand, and no
request to a server that the user neither tapped for nor switched on.

Do not introduce a backend because it would simplify something.

## When a product decision is not settled

Some decisions are explicitly reserved. Build the shape, leave the value, and
say so: one switch, one flag, a placeholder that reproduces the previous
behaviour exactly, and a test asserting the flag and what it governs cannot
disagree.

**And wire the shape to the thing it governs.** In the app before WP4 a
reserved decision once stayed "open" for six phases behind a module that
called nobody, while a second copy of the same schedule ran inline elsewhere
— the flag was a claim about dead code, and every test of it was
self-consistent and meaningless. A reserved decision is only reserved if
flipping it would actually change what runs.

Where `docs/wp4/konzept.md` says «Vorschlag» or is silent, ask the owner at
the STOP with a recommendation; do not invent.

Do not substitute a conventional fitness-app or habit-app model because it is
familiar. Where this app's rules differ from convention, the difference is the
product.
