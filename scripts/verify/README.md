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
| `exercise-search.mjs` | **The search of the catalogue** (K9, D188): synonyms, umlauts, two words, English, in the workout and in the plan editor; a found exercise is picked and stored by its id. |
| `body-reach.mjs` | **Every group can be tapped on the body** (D182): a grid of taps 12px apart over the body on **Home's stage** at each width, front and back — ten of ten groups reached, each from the side it faces, and no tap turns the body. A hit is a tap that opens a group's detail; its group is the sheet's title. Until block 2b the grid was tapped on Muskelgruppen, which has no body any more. About ten minutes a width in the cloud session, 5464 taps in all; its own time limit. Alone. |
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
| `phase4`, `phase4-a11y`, `wp3-stage1`, `wp3-stage2`, `wp3-stage5b`, `today-in-charts`, `wp2-1-shots` | 3a, 3b | the suite of the workout: a draft writes nothing, one tap confirms, undo, kg and lb at the set, «Fertig», what is saved stands in the chart at once |
| `wp3-sheets`, `back-sheets` | 4 | every character in every field of a sheet arrives and the focus stays; Back closes every sheet (the unit tests `sheet.test.tsx` and `sheetBack.test.tsx` hold both meanwhile) |
| `phase8`, `phase8-a11y`, `wp3-midnight` | 5 | the pause as a switch; seven days back; a workout over midnight |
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

**What no suite shows**: the safe areas of an iPhone (Chromium has none;
`onboarding.mjs` sets the insets where the app reads them), the white clock
of `black-translucent`, WebKit, a finger, the frame rate. Those are the
owner's checks on his iPhone, listed in each STOP report.
