# Browser checks

The checks that need a real browser: what the app looks like at four
widths, what it stores, what happens when a new build takes the address of
an old one. They are part of finishing a block, not an optional extra
(`CLAUDE.md`, "Build and test discipline").

```
npm run verify                         build everything, serve it, run every suite
npm run verify -- --no-build           use the builds that are there
ONLY=onboarding,wp4-shell npm run verify   a selection, for a quick look
```

`run-all.mjs` builds the app, the preview build (a database of its own and
`VITE_MOMENTUM_PREVIEW=1`) and the live state — the default branch's head,
`f42823f`, from `git archive`, which needs the repository's whole history —
serves them **as GitHub Pages serves a site** (`pages-server.mjs`, never
`vite preview`), runs the suites, prints a table and exits 1 if a build, a
server or a single check failed. Logs and pictures go to `.artifacts/verify/`.

The browser is the image's Chromium (`/opt/pw-browsers/chromium`,
`CHROMIUM_PATH` names another). Never `npx playwright install` in a cloud
session. Linux has no SF: the suites draw Inter in its place, so a width or
a line break can fall differently on an iPhone.

## The suites

| Suite | What it holds |
|---|---|
| `onboarding.mjs` | **The introduction** (WP4 block 1b, addendum §3, D216). Every page in every state at 320, 360, 393 and 430, on a short screen (320 × 568), with a safe area, with less transparency and in English: no page wider than its window, nothing cut sideways, every control a 44px target (a mark of the seven is 44px high and its share of the row wide), no text under 11px, and **every line of text at 4.5:1 on its rendered pixels** — against the middle of its ground and against the lightest tenth of it, at the top of the page and at its end. Nothing chosen for the user; the button that waits takes a tap, says why and stays; nothing written until «Zu Home», then exactly the two choices and the first snapshot; no database of the app before WP4. **And the rehearsal on a preview build** (`URL_PREVIEW`, port 4174): walked to its end with other choices and left by Back, every store byte for byte as before; the live build has no such row. `SHOTS=<dir>` writes the pictures. |
| `update-in-place.mjs` | **The update from the app that is live** (D214), in one browser at one address, on its own port (4295). The live build holds a full device (`live-profile.json`) in `momentum`; this build takes the address; «Neue Version verfügbar», «Neu laden» once; the introduction opens in `momentum-gym`; **`momentum` is byte for byte what it was**; nothing is taken over; «Daten der früheren Version sichern» writes **the file the live build wrote**, byte for byte at the same clock; an old backup — format 3, the live build's own export, format 1 — is refused with the one sentence and changes neither database; and the way back: the live build served again finds its database and refuses this build's backup as a newer one. |
| `wp4-shell.mjs` | **The shell** (block 1a, contract §8, §15): Home before and after history and every place at the four widths — width, cuts, targets, text at its pixels down the whole page; nothing under the dock; the two-tap table walked tap by tap; the addresses; less transparency; the body without WebGL; «Training starten» before the model has loaded; the settings of a fresh device. Alone: it waits for the body. |
| `workout.mjs` | **The workout** (block 3a, contract §10, K6 to K8). On two fixed days a week apart: an opened workout — free or planned — a picked exercise and a typed row write nothing, and the first confirmed set stores the session, a planned one with its plan's lines; the workout lies over Home, which stays the same element with the same graphics context, its body held and drawing nothing while the workout is used; the address never changes and Back closes it like a layer, the picker first. A row starts from last time's set at its place and one tap stores it to the gram; without a last time, from the set before; an empty row says what is missing. The check of a done row and «Übung entfernen» are undone exactly — the same rows, the same ids. The warm-up mark on a set's number and its hint. **kg and lb at the set**: 135 lb stands as typed, is stored as 61 235 g with its unit, the exercise keeps the unit over a reload, a set of the other unit keeps its own, and an untouched row confirms the same grams. **The three kinds**, three sets of each: an added weight, an assistance that is never assumed, seconds without a weight or a unit. Back keeps what was typed and the screen's own button does not; «Training fortsetzen» until «Beenden». **A click that took no focus** (D241): a row typed in and a scripted click elsewhere — the set is stored once. **The bodyweight's card** holds no field: «Eintragen» opens the bodyweight's sheet over the workout, which is measured there, closes by itself after «Gewicht sichern», and the card says the value. At 320, 360, 393 and 430, in the widest row there is: no row wider than its card, nothing cut, every control 44px, every text at 4.5:1 at its pixels down the page. `SHOTS=<dir>` writes pictures. Alone: it counts what the body beneath draws. Since the own review (D241): a row typed in, its unit tapped and a finger elsewhere is one stored set; the closing reads its duration from when the sets were saved; and the suite exits by its checks. |
| `plans.mjs` | **Pläne, a plan and the chooser** (block 4, K9, contract §10, §13, §15, D239). Pläne empty and with cards; a new plan with six exercises in nine taps; the drag by a handle with touch events, the arrow keys, the handle's sheet and Back; the swipe and its undo, and a short swipe that does nothing; Back from plan to Pläne to Home; duplicate, delete with its undo, the Delete key; the chooser before a workout and Back; a plan started, «Als Nächstes» sorted and swiped — the session holds the day's order and the plan is untouched; a second start continues the first and says so; the draft of a new plan; an address that names no plan. Every state at 320, 360, 393 and 430: width, cuts, targets of 44px, every text at its pixels. Since the own review (D241): each arrow key pressed twice without touching the handle in between, and a plan started after the day's workout was ended opens that workout without saying that one runs. |
| `settings.mjs` | **Einstellungen in their form of block 5** (K10, K11, contract §12, §15, D240), in place of `phase8`, `phase8-a11y` and `wp3-midnight` of WP3. The pause as one named switch: on from today, moved to the Monday of last week and back on the day it is switched on, off with yesterday, on again the same day — and the one row each of them stores; its line a status and no alert, nothing modal; a workout logged during a pause; Home's card, «Beenden» and its undo. «Letzte 7 Tage»: the seven days before today, a dot that is also said in words, a workout logged for a past day and found there again, Back; a device set up today is offered nothing. A workout left open over midnight: the same session, on its day, saying which. The bodyweight: opens empty, the draft over Back, a second weight on the day corrects. Deleting: two steps, the backup offered, every store emptied, the language kept, a database of the earlier version beside it untouched. At 320, 360, 393 and 430 every screen and sheet at its pixels; a day's box by its own rule — 44px, or its whole share of the row where seven do not fit. Since the own review (D241): a draft in memory — a plan in the making, left by Back — does not outlive «Alles löschen». |
| `achievements.mjs` | **Erfolge and the milestones** (K4, K5, contract §11, §12, D240). Empty on the app build: why, and the one action. Filled on the check profile of the preview build: seven weeks in a row, twelve tiles that each say in words what they show, the legend, four full weeks, the running week against its own target, «Als Nächstes», «6 von 46», a tile a row, the latest records with what each was more. A milestone reached by a set — named on the closing, counted on Erfolge — and open again when the set is taken away; no store holds a word of it. What the profile shows of blocks 4 and 5: the chooser with three plans, the bodyweight's history with a neutral line, a plan started on a past day. At the four widths, every text at its pixels. Since the own review (D241): the running week's tile says that it runs. |
| `exercise-search.mjs` | **The search** (K9, D188, D239): the tall sheet at its fixed height with the focus in its field from the first frame; typing key by key keeps the focus; synonyms, umlauts, two words; the filters by group and by load; the empty state that offers «Eigene Übung» with the query as its name; several rows ticked and added in their order; «Schon dabei»; «Zuletzt genutzt» after a stored set; in a plan and in the workout; English. Since the own review (D241): into the form of an exercise of one's own and back by «Zurück zur Suche», the marked rows still marked. |
| `release.mjs` | **The release candidate** (block 6, D248), in place of `release` and `release-proof` of WP3. **Its files**: the live build holds nothing of the check data — no word of the row, no row of the profile, no source map made from either file — while the preview build has all of them; every file the worker keeps for offline use is in the build and every file of the build is on its list, the body's model, its viewer and the two stills among them; the live build opens `momentum-gym` and names no preview. **A cold start**: served, the introduction, every file from the project's path, no error — and five first visits in a row, each taken over by its worker and none offered an update (D204). **A whole journey**: the introduction, a free workout of two exercises, its closing, «Als Plan speichern», the bodyweight; a reload leads to Home with every row as it was. **Offline after the first load**: Home with the 3D body drawing, the ten groups, a group's detail, Pläne, Erfolge, the settings, and a set logged — no request fails and none is asked of the network. **The backup, byte for byte**: the file holds the device's rows and the moment of the backup (D246); on a device set up with other choices a cut-off file and a file of another app are refused and change nothing; the file is read before anything is replaced; imported, every store is byte for byte the first device's; and the file the second device writes at the same clock is the first file, byte for byte. **«Daten dieser App löschen»**: a device before its introduction, a database of the app before WP4 beside it as it was, and the same file restores the same rows. `DIST_APP` and `DIST_PREVIEW` name the builds' directories. Alone: it waits for the body to draw offline. |
| `body-reach.mjs` | **Every group can be tapped on the body** (D182): a grid of taps 12px apart over the body on **Home's stage** at each width, front and back — ten of ten groups reached, each from the side it faces, and no tap turns the body. A hit is a tap that opens a group's detail; its group is the sheet's title. Until block 2b the grid was tapped on Muskelgruppen, which has no body any more. About ten minutes a width in the cloud session, 5464 taps in all; its own time limit. Alone. |
| `body-return.mjs` | **The body comes back whole** (D236). On Home, with touches as a phone sends them: a tap on a muscle opens its detail and the click that follows does not close it; closed by the cross, the disc, a tap on the stage, Back, a swipe down and Escape — with the camera at rest above the sheet and while it is still on its way — the zoom is 1.0 again, nothing is held, and **the stage's picture is the picture of the start** (a camera that kept another aspect drew the body narrower with every number in order). The same after two fingers had zoomed, after a turn (the angle stays, the reset shows the start), with a tap or a resting finger on the viewer or the start of a scroll while the body comes back, and under reduced motion. Against the camera before D236 eighteen of its twenty-two checks fail. Alone. |
| `muscles.mjs` | **One number and one state** (block 2b, contract §16, D229). On a preview build that holds the check profile (Einstellungen → «Prüfdaten laden»): for all ten groups the body says the tone of the state (`data-drawn`), the rows of Home and of «Alle Muskelgruppen» say the state and print the figure of the profile's table, the detail opened from Home and from the list says the same with its chip, and the body above it draws what Home's body drew. «Leistungstrend» is the profile's own figure — the mean of the groups' values before rounding, rounded once (K3), which is not the mean of the figures the rows print and can lie a tenth beside it — and lies within what the rows' figures leave room for; «Stärkster» is the rising group with the highest. A range changes no figure; an exercise's figure in its row is the head of its detail; in English the same tenths stand with a point. The table is the profile's, and `checkProfile.test.ts` holds it on every weekday. The live build offers no check data. `SHOTS=<dir>` writes pictures. |
| `body.mjs` | **The viewer on its own page** (`#/dev/body`, the dev server): the model's regions, the motion by the clock, picking, zoom, reset, the pause, a lost context. It reads the picture by what covers a pixel — opaque is the body; the shimmer and the light spot are merely drawn. Alone. |
| `body-colours.mjs` | **The colours on the body** (block 2b, contract §7, §8, D225), read from the picture on the viewer's own page: a patch of the chest, the trunk, a thigh and a shoulder in each state against the same patch in the body's own colour — the contract's mix with the state's glow — for «hält», both ends of «steigt», «fällt» (one amber), a rise fading, and the rest tone beside a chosen group; the shimmer of a rise and none for any other state; twelve draw calls a frame, thirteen where something rises; the light spot under the feet; nothing burnt out and the body clear of the stage's lightest violet. It prints what a frame costs with and without the shimmer — in software, which says nothing of a phone. Alone. |

`lib.mjs` is the harness: the browser, counting, the database's name (`DB`
— `momentum-gym`; a suite never writes the name itself), `onboard()` — a
device is set up by walking the introduction — `seedGym()` — a device that
has trained for six weeks, written as a build could have written it: every
set with the distribution of its catalogue entry (`shares`, D220) —
`dumpDatabase()`, and the shared measurements (`clipped`, `smallTargets`,
`textContrast`, `settle`).

## Since WP4 block 1b: what is parked, and what went

WP3 had 44 suites. `docs/wp4/inventar.md`, part 3, sorted them; block 1b
acted on it.

**Gone with their subject** (17, and the one-off proofs of single stages):
`phase2`, `phase2-a11y`, `phase2-legacy`, `phase3`, `phase3-a11y`,
`phase41`, `phase41-a11y`, `phase5`, `phase5-a11y`, `phase7`, `phase7-a11y`,
`terminal`, `stage4-shots`, `wp2-2-shots`, `wp3-stage3`, `wp3-stage4`,
`stage5b-import-check`; `onboarding-7e` (replaced by `onboarding`); the
golden diffs, the curve's pictures and the outputs of the update to WP3.

**Parked in [`wp3/`](wp3/), not run.** Their screens still stand — the
workout, Muskelgruppen and a group's sheet, the plans, the pause — and each
gets its new form in a later block, which rebuilds its suite from the one
that lies here. Until then they are source material: they set a device up
through the introduction of WP3, reach their screen through the tabs, and
write a database called `momentum` — none of which exists. `wp3/lib.mjs` is
the harness they were written against; `wp3/README-wp3.md` is the README of
that time.

| In `wp3/` | Rebuilt in | As |
|---|---|---|
| `today-in-charts` | 3b | what is saved stands in the chart and on the body at once; the record as it falls, the question at an implausible set, the closing screen — added to `workout.mjs` |
| `wp3-sheets`, `back-sheets` | 4 — **done** | `plans.mjs` and `exercise-search.mjs`: every key typed into the plan's name and the search arrives and the focus stays; Back closes the search, the handle's sheet and the chooser, and walks plan, Pläne, Home (the unit tests `sheet.test.tsx` and `sheetBack.test.tsx` hold the sheets themselves) |
| `phase8`, `phase8-a11y`, `wp3-midnight` | 5 — **done** | `settings.mjs`: the pause as a switch and what it stores, for someone who does not see it too; seven days back; a workout over midnight. `achievements.mjs` is new with the block and replaces nothing. |
| `release`, `release-proof` | 6 | cold start, offline, backup and restore at the finished build |
| `stage7b-shots`, `stage7c-shots`, `stage7c-check-files`, `stage7c-travel-cost`, `stage7d-check-files`, `stage7d-shots`, `stage6-blur-cost`, `body-measure`, `body-tones` | as needed | pictures and measurements of single stages |

**Rebuilt in block 2b** — `muscle-sheet`, `wp3-reload`, `farbregeln`,
`gym-muscles`, `muscle-card`, `design-system`, `geometry`, `access-wp3`:
their screens have their new form, and what they held is held by
`muscles.mjs` (one number and one state on the body, the rows, the detail
and Home; a range changes nothing; one change for one exercise),
`body-colours.mjs` (the colours on the body, after `farbregeln` and
`body-tones`) and the measurements of `wp4-shell.mjs` over Home with its
figures, the list and the open detail (width, cuts, targets, text at its
pixels). Their sources stay in `wp3/` as the others do.

**Rebuilt in block 3a** — `phase4`, `phase4-a11y`, `wp3-stage1`,
`wp3-stage2`, `wp3-stage5b`, `wp2-1-shots`: the workout has its new form,
and `workout.mjs` holds what they held of it — a draft writes nothing, the
first set makes the session, both removals are undone exactly, a workout
left is running and one tap continues it, the end of a workout, kg and lb
through grams, the warm-up mark and its hint, a planned workout with an
extra exercise — and what is new: one tap confirms a row that starts from
last time, the unit at the set, the three kinds. What they held of other
screens went with those (the hub, Heute, the rating) or is held elsewhere
(the plan editor's search in `exercise-search.mjs`; how a weight is
read and printed in each unit by `weight.test.ts` and `setText.test.ts`). Writing a set for yesterday comes back with the seven
days of block 5.

**What no suite shows**: the safe areas of an iPhone (Chromium has none;
`onboarding.mjs` sets the insets where the app reads them), the white clock
of `black-translucent`, WebKit, a finger, the frame rate. Those are the
owner's checks on his iPhone, listed in each STOP report.
