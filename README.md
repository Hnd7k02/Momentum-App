# Momentum

**V10** · [Änderungen, Berechnungen, Tests und Start auf dem Mac](docs/v10/README.md) · Node.js 22.12+ oder 24 LTS.

A mobile-first web app for the iPhone with two areas, **Gym** and **Food**.
Gym answers one question: **am I getting stronger, muscle by muscle?** Food
says what was eaten, against goals one sets oneself.

- **A 3D body** as the first thing the app opens on: green where one got
  stronger, amber to red where one got weaker or neglects a muscle, plain
  everywhere else.
- **Workouts logged set by set.** Confirm a suggested set with one tap or
  enter your own numbers. Pick one of eleven templates, including a home
  workout, or build a plan of your own.
- **A catalogue of 140 exercises** with a search that knows other names and
  typing errors, alongside your own exercises.
- **PR** shows your heaviest singles. Swipe between records, check the
  history for a lift or enter a new attempt.
- **A food diary** with the Swiss food composition database built in, a search
  that understands amounts and everyday words, a barcode scanner, your own
  foods and meals, and optional calorie and macro targets.

> **V10** builds on [V9](docs/v9/README.md). The workout card opens with
> your last set. To remove the active exercise, open **Swap exercise**.
> When a weight goal is too soon, choose the suggested date or select
> **Override recommendation** to keep your date. The calorie limits still apply.

Everything stays on the device. There is no backend, no account, no cloud
sync and no analytics. Two things leave the phone: a backup the user exports,
and a search word or a barcode sent to Open Food Facts, at a tap or by a switch
that is off until the user sets it. The app
is German first (de-CH), English second, and works offline once installed.

It measures a person against their own history, never against anyone else.

## Build, test, check

```bash
npm ci
npm run dev         # development server
npm run typecheck   # tsc -b — never tsc --noEmit
npm run test        # unit and component tests; read the exit code, not the summary
npm run build       # validates the body model, typechecks, builds dist/
npm run verify      # builds, serves and runs sixteen browser suites
```

`npm run verify` (`scripts/verify/run-all.mjs`) builds the app, serves it
the way GitHub Pages does and drives it in Chromium — the introduction and
the shell at four phone widths, the rendered contrast of text, the update
from the live state, the body. It takes about an hour, most of it one
suite that taps the body pixel by pixel; `ONLY=a,b` runs a choice.
[`scripts/verify/README.md`](scripts/verify/README.md) lists them. The suites of
Food and of the parts since V5 stand in the same folder and are run one by one.
A selection runs on GitHub on every push to the WP4 branch.

Stack: React, TypeScript and Vite; IndexedDB behind a typed repository
layer; three.js for the body; a service worker written by hand. It is
published to GitHub Pages from the default branch, under `/Momentum-App/`.

## Where things are written down

| | |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | The rules that stay true: the architecture, the product rules that are settled, the interface rules |
| [`HANDOVER.md`](HANDOVER.md) | Where things stand: the state of the repository, what was built when, what is verified, what comes next |
| [`docs/decisions.md`](docs/decisions.md) | Every decision with its reasoning, numbered |
| [`docs/wp4/`](docs/wp4/README.md) | WP4 in German: the concept, the plan, the visual contract ([`vertrag.md`](docs/wp4/vertrag.md)), the owner's addendum, the STOP reports |
| [`docs/wp3/HANDOVER-vor-wp4.md`](docs/wp3/HANDOVER-vor-wp4.md) | The handover of the app before WP4, kept whole |
| [`docs/release-candidates.md`](docs/release-candidates.md) | Each release candidate, what it contains and how it was checked |
| [`docs/device-tests.md`](docs/device-tests.md) | What only the phone can show, and what it has shown |

The one rule everything else follows: **store what happened, derive
everything else, every time.** Sets, sessions, plans and configuration
snapshots are stored; a muscle's state, a trend and every figure on screen
are derived from them on each load.

```
src/
  app/        the shell, navigation, the service worker's registration
  components/ shared surfaces and controls
  core/       everything that computes — no React, no storage
  features/   the screens: onboarding, home, workout, plans, gym, body, food,
              pr (personal records), places
  i18n/       both languages, German as the source
  storage/    IndexedDB, repositories, services, backup
  styles/     the design tokens — the one place a colour or a size is written
  sw/         the service worker
tools/        what builds the body model and the app icon
scripts/verify/  the browser suites
```

## Licence

The app — its code, its design and its texts — is all rights reserved; see
[`LICENSE`](LICENSE). The 3D body is built from MakeHuman data released
under CC0; that, and what is kept in the repository from an earlier model,
is in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).
