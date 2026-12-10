# Momentum V1 — release candidates

A candidate is superseded the moment application code changes, so the build
under test always has its own number. The history below is kept as it
happened; RC1 is not rewritten to pretend its defect never existed.

| | Application commit | Status |
|---|---|---|
| **WP4 RC** | app source **`@@APP@@`** on `claude/momentum-wp4` | **Candidate — not merged, not live.** Waits for the owner's check on his iPhone and for his order. See below |
| **WP3** | app source **`f9848b6`**, merged as `a8c5f95` | **Released on 2026-11-18** (D202) — see below |
| WP3 RC | app source `1d28b5b` | Superseded by the tidy-up: the candidate of STOP 9 |
| **muscle-map-v1** | app source **`5e554aa`**; the tag was never set in the repository (found in block 9) | **Released** — see below |
| V1 | the release pass after RC2 | Released |
| RC2 | `c3e8b7f` | Superseded by V1 |
| RC1 | `ae8b479` | Superseded — never deployed, never tested on a device |

---

## WP4 RC — the Gym app, app source `@@APP@@`

Momentum as a Gym app and nothing else (D215), on `claude/momentum-wp4`
after block 6 (hardening and the release candidate). **The live app is
still `f42823f`, the app before WP4**, and stays so until the owner orders
the go-live: nothing is merged, and no build of this candidate has been
published to the live address.
Record: `docs/wp4/stop-berichte/stop-6.md`; decisions D205–D251.
**Preview:** `Momentum-preview` `@@PREVIEW@@`,
<https://hnd7k02.github.io/Momentum-preview/> — built from `@@APP@@` with
`VITE_MOMENTUM_PREVIEW=1`, no `sw.js`, its own database
`momentum-gym-preview-rc2`.

### What it contains

- **A Gym app** (D215): Home with the 3D body and four figures, a floating
  dock, the places Pläne, Erfolge, Einstellungen and Muskelgruppen — no
  Mind, no Laufen, no rank, no tab bar (D210).
- **The core** (K1 to K4, D219–D222): an exercise-day is the mean of its
  best three working sets; a set carries its distribution over the muscle
  groups; five states read from the whole history, fading from day 10 to
  day 21; a week held from half its target, and a streak of held weeks.
- **The workout** (K6 to K8, D231–D238, D241, D251): one exercise on the
  stage, a row that starts empty with last time grey in it and stores
  only what was typed — by its check, or by itself when it is left typed
  in full (D237, D251); kg and lb at the set; added
  weight, assistance and time; a record said in the row it fell in; a
  question before a set far above the rest; a closing that says what was
  done.
- **Pläne, the search, an exercise of one's own** (K9, D239): a plan is a
  place that stores every change at once; rows sorted by a handle and
  swiped away, each with a second way; one search sheet with two filters;
  140 exercises.
- **Erfolge and the milestones** (K4, K5, D240): 46 marks in twelve rows,
  derived from the sets and stored nowhere.
- **The pause as a switch, seven days back, the settings** (K10, K11,
  D240), with the bodyweight's history and «Daten dieser App löschen».
- **Since the night run** (D242–D248): nothing beneath a standing layer
  takes input (D244); a free workout keeps the order of its day (D245);
  «Zuletzt gesichert am …» (D246); words and small rules (D247); **the
  check data is packed into a preview build and into no other** (D248).
- **The owner's two findings from his iPhone** (D250, D251): after
  «Beenden», «Training starten» asks again and begins a workout of its
  own — a day can hold more than one, and still counts once, and an
  exercise-day is still one day; a row's fields start empty, last time
  stands grey in them, and no field is marked when it is tapped.

### What happens at the go-live

Only the owner orders it. Then, and not before:

1. **The merge.** `claude/momentum-wp4` is brought onto the default branch
   `claude/momentum-pwa-spec-j82dhm`. The live head `f42823f` is an
   ancestor of the candidate, so this is a fast-forward. `deploy.yml`
   builds that commit — typecheck, tests, `npm run build`, without
   `VITE_MOMENTUM_PREVIEW` — and publishes it to
   <https://hnd7k02.github.io/Momentum-App/>.
2. **What a device with the live app sees.** Its worker goes on serving
   the app before WP4 until the new worker has installed; then «Neue
   Version verfügbar» stands, and «Neu laden», once, opens the Gym app.
3. **The Gym app starts in the empty database `momentum-gym`** (D214): it
   shows its introduction, and holds no workout, no plan and no exercise
   of the app before. Nothing is taken over, and nothing in the code
   prepares for it.
4. **The old database, `momentum`, stays untouched.** No build opens it
   with a version, so it is never upgraded; nothing deletes it, ever.
   Where a device holds it, Einstellungen → Daten shows «Daten der
   früheren Version sichern», which writes **the file the old build
   wrote** (format 3, schema 5) — rows copied, none interpreted.
5. **An old backup is refused whole**, with one sentence, and changes
   nothing: the Gym app reads only its own backups.
6. **The way back** exists as long as the old database does: the app
   before WP4, served again, finds `momentum` as it left it, and reads
   the file from point 4. It refuses a backup of the Gym app as a newer
   one.

All of this is rehearsed in one browser at one address by
`scripts/verify/update-in-place.mjs` — the live state built from
`f42823f`, filled with a full device, then this candidate served in its
place: the notice, one reload, the introduction in `momentum-gym`,
`momentum` byte for byte what it was, the file byte for byte the live
build's, an old backup refused, and the way back. **On the iPhone the
rehearsal is possible only after the go-live**: the preview has no
service worker (`docs/device-tests.md`, part F).

**Before the order, on the phone:** a backup from the live app
(Bereiche → Einstellungen → «Backup exportieren»). It is the same file
point 4 writes afterwards; made before, it does not depend on anything
that follows.

**Two things that do not go live with it.** The check data and its row
are no part of a live build (D248; `release.mjs` reads the files). And
the mend of the service worker (D217) is in this candidate's own worker
— it mends updates *from* the Gym app onwards — but is not put into the
app that is live today: that stays as it is unless the owner orders it
(D243). His phone's worker was installed weeks ago, so the update to the
Gym app does not meet what D217 mends.

### Checked

`HANDOVER.md`, "Verification status", and `stop-6.md`, section 4. In
short: `tsc -b`, `npm run test` and `npm run verify` without a selection
exit 0 on the candidate's commit — sixteen suites, `body-reach`,
`release` and `screens` among them — and `verify-wp4.yml` runs the same
on GitHub.

### Open

The owner's check on his iPhone (`docs/device-tests.md`), and his answers
to the questions of `stop-6.md`. **Nothing is merged.**

---

## WP3 — released on 2026-11-18, app source `f9848b6`

The candidate of STOP 9 and the last block of WP3 on top of it
(`docs/wp3/aufraeumen/README.md`, D196–D201). **Preview:**
`Momentum-preview` `65207c1`, <https://hnd7k02.github.io/Momentum-preview/>
— built from `e185f91`, no `sw.js`, the status bar `default`, its own
database `momentum-preview`.

**What changed against the candidate of STOP 9**, and nothing else: the
onboarding chooses nothing for the user (D197); the first slide's picture
(D201); the app icon (D198); the hub's Muskelgruppen card is a new element
when its words change (D199); «Pläne verwalten» arrives at the plans, and
Back closes every sheet and keeps what was typed (D200). Nothing that
computes or stores: `src/core/`, `src/storage/` and `.github/fixtures/`
are as they were.

**Checked:** `HANDOVER.md`, "Verification status". **Accepted** by the
owner on his iPhone on 2026-11-18 — points 1 to 9 of the short list
(`docs/device-tests.md`, "After the tidy-up"), with his backup made.
**Merged** the same day at his word (D202): the default branch
fast-forwarded from `e30becd` to `a8c5f95`, the commit `verify-wp3.yml`
had run green (run 45: Chromium 44 suites, 5989 of 5989; WebKit green),
and published by `deploy.yml`. **Open:** his check of the live app —
the update notice, one reload, the data, flight mode.

**After the release, the same day** (D203): the app icon with the values
he chose from a picture — graphics only, seven files under `public/` —
goes out with `LICENSE` and the record of the merge by one further
fast-forward, once `verify-wp3.yml` is green on exactly that commit. The
app's scripts and styles are those of the release.

---

## WP3 RC — app source `1d28b5b`

WP3 — Mind and Gym — as a whole, on `claude/momentum-wp3`, after block 9
(hardening and the release gate). The live app was still `e30becd` (WP2)
when this was written; WP3 is live since 2026-11-18.
Record: `docs/wp3/stage9/README.md`; decisions D127–D195. **Preview:**
`Momentum-preview` `0d741de`, <https://hnd7k02.github.io/Momentum-preview/>
— built from `0557dd8`, no `sw.js`, the status bar `default`, its own
database `momentum-preview`.

### What it contains

- **Mind and Gym** (D139, D143): Food switched off as an era from the
  first load, its data kept; Laufen inside Gym.
- **One day back** (D132–D138): Heute | Gestern, a week judged when it is
  over, nothing charged while it can still be written.
- **The workout flow** (D128–D131, D137): a workout from its first set,
  undo that puts back what was removed, kg | lb, «Fertig».
- **A Gym day is worth its best working set** (D150, D151, D172–D175), on
  Gym's own curve (D177–D180), with warm-ups marked by hand.
- **The design system** (D145–D149, D160–D163): Mind light, Gym graphite,
  glass with solid fallbacks, text measured on its pixels.
- **Muskelgruppen** (D164–D170, D181–D187): a new body model built by
  script, a stage operated by time and rule, a sheet per group with its
  line, its exercises' one change each and the work volume (shown, never
  scored); a measuring display the owner switches on.
- **The catalogue** of 134 exercises and its search (D188, D189).
- **The onboarding** in direction C (D190–D193).
- **Block 9** (D194, D195): a workout on an open day shows at once, as
  provisional; less transparency makes every glass solid; a kept era
  boundary holds; the buttons of the two notices are 44px targets.

### The check

| | Baseline (`aab8d12`) | This candidate |
|---|---|---|
| `tsc -b` | exit 0 | exit 0 |
| `npm run test` | exit 0 · 141 files · 2485 tests | exit 0 · 144 files · 2508 tests |
| `npm run verify`, Chromium, here | 40 suites · 5641 / 5648 | 43 suites · 5741 / 5742 |
| GitHub, Chromium | — | 43 suites · 5746 / 5747 on the candidate's final state `d8abe4e` (5741 / 5742 at `f715405`, before `release` held the notices) |
| GitHub, WebKit (5 suites) | — | 1017 / 1017 (at `5ee7663`) |

The 7 red checks of the baseline: the known offline check in
`release-proof.mjs` (D163, the tidy-up's) and six in `wp2-2-shots.mjs`
that counted the onboarding's still since 7E (the harness, fixed).

### On the device

Checked on the iPhone before this block: blocks 7A to 7E on their
previews, the owner's measurements of 7B and of 17 November (iPhone 15 Pro,
iOS 26.3.1; `docs/device-tests.md`). **Not yet**: this candidate's
checklist (`docs/device-tests.md`), VoiceOver, less motion and less
transparency on the phone, the update in place and offline — which the
preview cannot show, having no service worker.

### Known limits

- The offline check in `release-proof.mjs` is red until the tidy-up
  (D163).
- WebKit on Linux is not Safari on an iPhone: five suites run there as an
  early warning; the screen reader's tree, the body's frames and its
  reach are Chromium's alone.
- One unanswered daily question still holds a whole day open (D111); a
  workout on such a day shows as provisional (D194).

### The way back

The state to return to is `e30becd`, the head of the default branch
until the merge of 2026-11-18 (the tag `live-before-wp3` is the owner's
to set: the merging session could not push a tag). The only clean way back is a
backup exported in the live app before the update: delete the app's data,
open the live build, import that backup. Everything entered after the
backup is lost. Rehearsed in `update-in-place.mjs` (C) and
`updateRehearsal.test.ts`.

---

## muscle-map-v1

The 3D muscle map inside the Gym workspace of the domain terminal, released
after real-device approval of the candidate `bc57ec6`.

### What it adds

- **Bereiche is the domain terminal**: Mental · Gym · Ernährung, one area at a
  time, the area in the hash (`#/areas/<area>`), Back walking the areas
  visited. Verlauf stays the overall overview.
- **The 3D body** (`src/features/body/`): the approved handoff's React +
  three.js viewer, free 360° rotation with the angle as the state, front /
  side / back shortcuts, raycast selection, the approved material treatment,
  reduced motion, host-sized framing, paused while hidden or off screen.
- **Muscle analytics rows** with **mini sparklines**: per group its identity
  dot, name, last-trained day, an 80 × 24 chart in the identity colour, and
  the percentage or state in the state colour. The trend is the group's
  over-span change since the range began, evaluated at each training day
  through the existing `gymPerformanceOverSpan()`, so its last point equals
  the row's delta. No history, no baseline and a single observation draw
  nothing false.
- **One shared selection** between body, rows and the Übungen list; body
  taps select, rows toggle; an untrained selected group shows a neutral cue.
- **Laufen inside the Gym workspace**, board and target card; its daily row
  stays in Verlauf.
- **Lazy loading**: three.js, the renderer and the viewer in their own chunk
  (860.92 kB, 235.23 kB gzip), plus the model (478 008 B, 344 867 B gzip),
  fetched on first entry to Gym and on no other route; the main bundle grew
  by 4.26 kB gzip against Stage 2. The SVG figure stands in without WebGL, on
  a fetch failure and on a throw, with the rows intact.
- **The model contract**: `public/models/momentum-body.glb`, 40 000
  triangles, one primitive per muscle id plus `none`; `npm run validate:body`
  enforces it first in every build. CC BY 4.0 (patmateee, modified) — credit
  in Bereiche → Einstellungen, `THIRD-PARTY-NOTICES.md`, `asset.copyright`.
- **Verification**: `terminal.mjs`, `body.mjs`, `gym-muscles.mjs`,
  `body-reach.mjs`, `release-proof.mjs`, `qa-shots.mjs`; six domain-output
  fingerprints in `domainOutputs.test.ts` pinned before the work and unchanged
  after it.

### Record

`docs/design/muscle-map/INTEGRATION-QA.md` — 50 items, 47 PASS, 1 FAIL (two
harness checks, neither a product defect), 2 NOT VERIFIED (preview serving
from the build environment; real-device Safari, since performed by the
product owner and approved). Evidence and screenshots under
`docs/design/muscle-map/qa/`. (Three screenshots once kept under
`qa/device/` as the device review were iPad screenshots of a draft; they
left the tree in the tidy-up of WP3, D157.) Every difference from the handoff:
`docs/design/muscle-map/HANDOFF-DEVIATIONS.md`.

### Known, not product

- `phase41`: one date-dependent assertion fails identically on the
  pre-integration base `fc2ffff` (`qa/phase41-comparison.txt`).
- `body.mjs`: its dev-page tap grid (11–14px pitch) misses one region of
  about that width; `body-reach.mjs` at 8px reaches 10/10 at every width.

### How it was merged

`bc57ec6` (reviewed candidate) → merge commit `90bf328` into the default
branch, which carried a later upload → housekeeping `6ba7935` moving the
device screenshots under the QA evidence and removing a byte-identical copy
of the design canvas → the documentation commit tagged `muscle-map-v1`. No
application source changed after `5e554aa`.

---

## RC2 — `c3e8b7f`

The build under test. It is RC1 plus one application change.

### What changed from RC1

`runTransaction` created a promise for the transaction commit and then
abandoned it whenever the transaction body threw: aborting the transaction
rejects that promise, and by then nothing was listening. The result was an
unhandled promise rejection — noise in a browser, and a non-zero exit from
the test runner even though all 352 tests passed.

That is why RC1 was never deployable: the deploy workflow runs `npm run test`
as a gate, and the gate failed on a suite that printed a green summary. It was
found by the first CI run rather than locally, because reading a test
summary is not the same as reading an exit code.

Six lines in `src/storage/db.ts`. No product, visual, copy or accessibility
behaviour differs between RC1 and RC2.

### Verified at RC2

- `tsc -b` clean; 352 tests across 23 files passing; **`npm run test` exits 0**
- Production build clean; no compiled JavaScript beside its TypeScript source
- The transaction-heavy suites re-run against the rebuilt bundle: backup, PWA
  and offline 31/31; §25 acceptance scenarios 26/26

## RC1 — `ae8b479`

The build frozen at the close of stage 8, superseded before it ever reached a
device. Kept here because the release rule depends on it: RC1 is the baseline
RC2 is measured against, and the defect it carried is the reason the numbering
moved.

---

## What is frozen

Stages 1–8 are complete and closed. The behaviour, the product decisions
recorded in [`decisions.md`](decisions.md), and the visual design are frozen.
Changes from here are limited to defects found during real-device validation,
classified by the scale in [`device-tests.md`](device-tests.md).

| # | Stage | Status |
|---|---|---|
| 1 | Project setup, storage, schema v1, date and week logic | complete |
| 2 | Onboarding, domain and question configuration | complete |
| 3 | Today screen and daily check-in | complete |
| 4 | Progress screen: heatmap and trend curve | complete |
| 5 | Rating engine, rank ladder, rank badges | complete |
| 6 | Sports domain: weekly target tracking | complete |
| 7 | Backup export/import, PWA behaviour, service-worker updates | complete |
| 8 | Product review: §25 acceptance, copy, §6 design conformance | complete |

## Outstanding before RC2 can be promoted

1. **Real-device validation on iPhone and, if available, iPad.** No part of
   the app has run on iOS hardware. Safari's PWA behaviour, the installed
   standalone shell, safe areas around the Dynamic Island and home indicator,
   the on-screen keyboard, and real touch ergonomics are all unproven.
2. **Real screen-reader validation.** VoiceOver has never been run against
   the app. What was verified is the layer VoiceOver consumes — the computed
   accessibility tree, accessible names and descriptions, roles, table
   semantics and focus order — not VoiceOver itself.

## Known non-blocking limitations

| # | Limitation | Why it is not a blocker |
|---|---|---|
| 1 | Screen-reader behaviour is inferred from the accessibility tree, not observed | The semantics beneath it are verified; this is what device validation is for |
| 2 | The type scale is fixed in px, so browser and OS text-size settings do not reflow the interface | Text enlargement works through zoom, which is no longer blocked (D62). Moving the scale to relative units is a V2 change |
| 3 | Layout viewports below roughly 200px wide can push onboarding content under the footer | Not reproducible at any phone viewport; it models a desktop browser zoomed to 200% in a sub-400px window |
| 4 | 14 unused strings remain in the i18n catalogues | Invisible to users; deleting them changes nothing |
| 5 | Backup counts have no singular form — a one-answer backup reads "1 Antworten" | A transient status line in a rare edge case |
| 6 | No Apple HIG reference was available in the build environment | §6 requires this be stated rather than invented; the conformance review used §6's own rules |

## Deployment

Published to GitHub Pages by [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml),
which runs typecheck, tests and the production build before publishing. The
Vite base path is `/Momentum-App/`, which is where a project site is served
from, so the build needs no deployment-specific configuration.

Pages must be enabled once by hand — repository → Settings → Pages → Build and
deployment → Source → **GitHub Actions**. A commit cannot set it.

**Live at <https://hnd7k02.github.io/Momentum-App/>** (the owner, 2026-11-17). When
this candidate was released the address was `dario02king.github.io/Momentum-App/`;
the account was renamed since, GitHub does not redirect Pages after a
rename, and the old address no longer loads.

## Two places the app deliberately departs from the specification

Both were decided by the product owner and are recorded in full:

- **D13** replaces §6's "dark interface only in version 1" with a single
  light theme.
- **D16** gives the rank badge its own dark hero surface inside that light
  screen.
