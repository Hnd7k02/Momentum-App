# Decisions

Choices made during the build that the specification did not settle, kept here
so the stage 8 review has a record rather than a reconstruction.

## D1 — Date arithmetic is anchored at local midday

Every date calculation builds its `Date` at 12:00 local, never at midnight.
In time zones where a DST transition skips local midnight, a midnight-anchored
day silently resolves to a neighbouring date, which would file a check-in on
the wrong day. Tests run in Europe/Berlin and in a historical São Paulo rule
where local midnight did not exist.

## D2 — Config snapshots are referenced, not copied into entries

§18 asks for the configuration in force to be stored alongside an entry. Each
answer and session stores a `configSnapshotId` instead of an inline copy.
Same determinism, no duplication — and it also covers days with **no entries
at all**, which an entry-embedded copy cannot: scoring a missed day needs to
know what was due on it.

## D3 — Correcting an answer keeps its original snapshot

*Amended by D133: the window is today and yesterday from the P8 era on; the
principle stands, and D133 extends it to the question's own type.*

Editing yesterday inside the three-day window judges that day by the
configuration it was lived under, not by today's.

## D4 — One answer per question per day, enforced by the key

An answer's id is `date#questionId`, so §8's "asked once per calendar day" is
a property of storage rather than a rule the UI has to remember.

## D5 — Mental Wellbeing questions are daily only; weekly quotas belong to domains

*Decided by the product owner, replacing the specification's per-question
rhythm (daily / N times per week / weekly).*

A question has no schedule. An active question is asked every day, once. This
keeps the daily check-in a single unambiguous act and removes "was this due
today?" from the scoring path entirely.

Anything that is genuinely a weekly quota is modelled the way Sports is: a
domain with a weekly target, logged on whatever days it happens, shown as
`2 / 3 diese Woche`. Future domains with weekly targets reuse that shape
rather than reintroducing per-item schedules or fixed weekdays.

Consequence: `Rhythm` was removed from the schema. Should a later version ever
need one, adding the field back is an additive read-time default — records
without it are daily, which is exactly right.

## D6 — German formats through the Swiss locale

*Decided by the product owner.* `de-CH` groups thousands with an apostrophe
(4'820), which is what §14 shows. Dates, weekday and month names are identical
to `de-DE`, so nothing else changes. Output is normalised to a straight
apostrophe because ICU versions differ on which one they use.

## D7 — Dark mode only, and no light-mode scaffolding

*Superseded by D13.* Per §6 the interface was dark only, with no unused
light-mode tokens waiting to be filled in.

## D8 — Pastel accents on an Apple-dark ground

The stage 2 brief asks for soft pastel tones; §6 of the specification warns
against pastel palettes on dark. Both are satisfied by keeping pastels as
*accents* — selected states, domain identity, switches, badges, the scale
ramp — while every surface underneath stays true black and Apple dark grey.
The interface reads soft without turning washed out, and the rank badges
still have somewhere louder to go in stage 5.

## D9 — Sports target is capped at seven per week

The picker shows every choice as a bubble, and above "every day" a weekly
quota stops describing a week. `SPORTS.MAX_TARGET_PER_WEEK` moved from 14
to 7. Easy to raise if two-a-day training turns out to matter.

## D10 — Bubbles wrap rather than shrink

Seven 44px targets plus gaps do not fit one row below about 390px. They wrap
to a second row instead of shrinking: a sub-44px tap target is a worse trade
than an extra row, and a horizontal scroller would hide choices.

## D11 — A question row states its type once

Type lives in the badge; the row subtitle is gone. Every active question is
asked daily, so "Täglich" on every line distinguished nothing, and the type
appeared twice per row. Paused and archived get a badge because those are
the states worth calling out.

## D12 — No Apple HIG design skill is available in this environment

Checked at stage 2: no such skill or plugin is installed. Per §6 this is
reported rather than invented; the work follows HIG principles directly
(type scale, 44px targets, safe areas, translucent tab bar, restrained
motion). Worth re-checking before the stage 8 review.

Re-checked at stage 8: still none. The §6 conformance review was therefore
done against §6's own rules — the type scale, card treatment, tab bar,
targets, safe areas and the one dark surface — rather than against an
external HIG reference, as §6 instructs.

## D13 — The interface is light (supersedes D7, revises D8)

*Decided by the product owner, overriding §6's "dark interface only".*

Version 1 is now a single **light** theme: a tinted off-white ground, white
cards lifted by soft two-layer shadows rather than borders, inset hairline
separators, iOS proportions (50px CTAs, 44px minimum targets, 22px card
radii) and generous spacing.

Still one theme, not two. The reason §6 gave for picking one — that the
history colours and the rank badges each need a single ground designed for
properly — holds whichever ground is chosen. `color-scheme: light` is
declared so the browser does not auto-invert anything.

Two consequences for later stages followed from this; both are now settled
in D15 and D16.

## D14 — Two weights per pastel, and they are not interchangeable

> **Status note (D160).** The pastel families lilac, mint, peach, rose and
> sand leave the tokens with WP3 Stage 6b, and areas no longer carry a
> colour of their own. Sky stays, as the information colour.

Each identity colour has a decorative `-fill`, a `-mid` for controls, and a
text-safe `-ink`, plus a `-tint` for backgrounds. On a light ground a pastel
that looks right as a switch cannot carry 17px text at 4.5:1, and the
readable variant looks heavy as a large fill. Splitting them keeps both the
softness the design asks for and the contrast accessibility requires.

Where a colour is display-sized (the 76px sports numeral) the 3:1 large-text
bar applies and the lighter `-mid` is used deliberately.

## D15 — The heatmap stays fully inside the light interface

*Decided by the product owner.*

No dark inset for the history grid. The red/orange/yellow/green bands are
re-mixed specifically for a light ground rather than reused from the dark
palette — yellow is the one that does not survive the move unchanged, since
at small cell size on white it neither reads as a distinct band nor carries
a value.

Colour is never the only carrier: each cell pairs its band with a value or
label, and no-data cells are distinguished by treatment rather than hue
alone. But the grid stays visually clean and compact — a small value inside
a cell where it earns its place, not a number stamped on all thirty days.
Legibility comes from the band mix first and the label second.

Open when stage 4 starts: the `--band-*` colour tokens were dropped during
the light rewrite (D13) and nothing has referenced them since. The
`SCORE_BANDS` thresholds in the constants module are untouched. Stage 4
defines the light-adapted colour tokens against those thresholds.

## D16 — The rank badge gets a dark hero inside a light screen

*Decided by the product owner.*

The Rank screen is not a dark screen. It keeps the light chrome, the light
tab bar and the light surrounding cards — current rank, peak rank and
Lifetime XP read as part of the same app as everywhere else.

The badge hero area alone sits on its own dark premium surface. That is
where §6's gaming contrast lives: metallic material, dimensional depth,
subtle glow, stronger drama, and the one orchestrated moment of motion on a
promotion reveal.

This is a better outcome than the original all-dark screen, because the
contrast now works twice: the badge stands against its own dark ground, and
that dark inset stands against the calm light interface around it. The rule
from §6 still holds — if everything glows, the badge stops meaning anything —
and the glow is now confined to a single surface by construction rather than
by discipline.

## D17 — Today shows today, and only today

*Amended by D138 (Heute | Gestern) and D133 (the window is today and
yesterday).*

§10 says the screen is items due today and nothing else, so there is no day
picker on it. The three-day edit window is nonetheless enforced now, in the
check-in service rather than in a component: `saveAnswer` and `clearAnswer`
refuse a day that is closed or in the future, and `loadDay` reports a day's
edit state so a UI can disable its controls.

The surface for actually correcting an earlier day belongs with the history
view in stage 4, where the user is already looking at past days. Building a
second date-navigation UI on Today first would have been the wrong place for
it.

## D18 — "Nein" is neutral, never red

A yes/no answer records behaviour. Colouring the negative red would make
honest recording feel like failure, which is exactly the behaviour that stops
people opening the app in week three. "Ja" takes the domain's green; "Nein"
takes a neutral grey fill. Only the scale, where the user is rating something
themselves, uses the full poor-to-very-good ramp.

Removing an answer is a separate, explicit action — see D21.

## D19 — Scale answers wrap to five and five

Ten 44px targets never fit one phone row. They wrap to two rows of five
rather than shrinking below the minimum tap size. Each value carries its
band's soft tint even when unselected, so the direction of the scale is
visible before anything is chosen, and the selected value fills with the
band's readable weight. The qualitative word ("Gut") appears next to it —
colour never carries the reading alone.

## D20 — The palette is verified by test, not by eye

`src/styles/contrast.test.ts` parses the real token file, resolves `var()`
aliases and does the WCAG arithmetic: every `-ink` must clear 4.5:1 both on
white and on its own `-tint`, every filled control must carry its label, and
the card must actually separate from the ground.

This was not a formality. On first run it failed nine assertions, including
two `-ink` values that D14 claimed were text-safe and were not, and the
secondary button's own tint pairing. Ink-on-tint is the binding constraint
and it is easy to get wrong by eye, which is the whole argument for checking
it automatically.

## D21 — Selecting is not toggling; clearing is its own action

*Decided by the product owner, replacing the re-tap-to-clear behaviour
originally shipped in stage 3.*

Re-tapping the selected option leaves it selected. It does not clear the
answer. An iOS-style selection control is not expected to un-select on a
second tap, and treating it that way makes an accidental double tap destroy
data — the one thing a save-on-tap interface must never do.

Returning a question to unanswered is a small explicit "Antwort entfernen"
action that appears only once an answer exists, styled as quiet footnote
text with a full 44px tap target: secondary in weight, not fiddly to hit.

Two consequences worth recording:

- The controls are now single-choice, so they carry **radio semantics**
  rather than toggle-button semantics: `role="radiogroup"` with
  `aria-checked`, one tab stop per group, and arrow keys moving the
  selection. `aria-pressed` would now describe them wrongly, since it
  implies an option that can be un-pressed.
- `cycleBooleanAnswer` was **removed** from the check-in service rather than
  left unused. It encoded exactly the rejected behaviour, and dead code that
  still works is an invitation to wire it back up. `clearAnswer` remains and
  is now reached only through the explicit action.

## D22 — The trend runs on the overall daily score, not the rating

§12's example figures (642, 518) look like the 0–1000 rating, but the rating
engine is stage 5 and the Progress screen is stage 4. The curve therefore
plots the smoothed **overall daily score** as a percentage.

`core/trends` is deliberately generic over its series — it takes dated values
where `null` means "no data" and knows nothing about what they measure. Stage
5 can feed it the rating without touching the module, and the two curves have
the same shape anyway, since the rating is an exponentially weighted average
of exactly this score.

## D23 — A weekly sports target is resolved at the week's Monday

A week is scored against the target that was in force when it began. Using
the target as of each individual day would let a mid-week change retroactively
rewrite the earlier days of the same week, since the sports score is a
week-level value shown on every day of that week. Monday's snapshot is
deterministic and matches the plain reading of "the target I started this
week with". A change therefore takes effect from the following week.

## D24 — A running week with nothing logged has no data, rather than zero

The same principle as an open day (§11). A week that has not finished cannot
have missed its target yet, so with no sessions logged it is excluded from
the mean instead of scoring zero. Once anything is logged it reports running
progress, and a finished week reports the truth even when that truth is zero.

Without this, every Monday morning would open with the day dragged down by a
sports domain that had simply not happened yet.

## D25 — Days before the app was configured are neutral, never missed

History resolves each day against the snapshot in force then, and there is
deliberately **no fallback** to the earliest snapshot for days that precede
it. Nothing was due before the user configured anything, so those days are
neutral.

This was found by looking at a freshly onboarded profile: the Progress screen
showed a flat 0% line across thirty days, a "Höchststand" annotation on a
date before the app existed, and a grid of red for days the user was never
asked about — precisely the zero-filled chart §21 forbids.

## D26 — "Inactive" is a property the caller supplies, not one inferred

A closed day on which nothing was answered scores zero rather than being
excluded, correctly, because it was missed. But that means a run of missed
days looks like ordinary data to every average, and the inactivity
annotation §12 asks for would never fire.

`SeriesPoint` therefore carries an optional `inactive` flag that the caller
sets from what was actually recorded. The trend module cannot infer it from
the number alone, and pretending otherwise would have made the annotation
fire only in the rare case where nothing was even due.

## D27 — The rating is replayed, never stored

*Reinforces a requirement from the product owner: a rating shown for a past
date must come from the history valid at that point, and must not move
because of a later configuration change.*

`computeRating` is a pure fold that only ever reads backwards, over day
scores that were themselves reconstructed against the configuration snapshot
in force on each day. Nothing is persisted and read back, so there is no
stored value that could disagree with the history.

The consequence is tested directly: adding a question, archiving a question
and changing the sports target today all leave every past day's rating
byte-identical, and extending the history leaves the earlier points
unchanged.

## D28 — Inactivity decays the rating; it does not feed zeros into it

§11 and §13 pull in opposite directions here, and both are honoured by
splitting where each applies.

A closed day with nothing recorded scores **zero**, and the Progress screen
says so — that is §11 and it is the honest reading of a missed day. But
feeding those zeros into the moving average would cost roughly a third of the
rating for a week away, which §13 explicitly forbids ("a one-week holiday
must never cost several tiers").

So the rating treats a day with nothing recorded as *inactivity*: gentle
per-day decay after a two-day grace, capped per episode, with a fresh
allowance once the user returns. History tells the truth; the rating is
deliberately forgiving.

## D29 — The streak bonus eases in both directions

*Superseded by D33, which removes the separate bonus entirely.*

Found on a real seeded profile, not in the tests: the rank history showed
Legend → Champion → Legend within days. A broken streak was giving up its
whole bonus in one step, so at a tier boundary a single incomplete check-in
demoted the user — exactly the "a single bad day must never cost a rank tier"
rule.

The applied bonus now moves a quarter of the way towards what the streak has
earned each day, in both directions. Gaining a streak is slightly less
instant; losing one is no longer a cliff. A regression test pins the
boundary case.

Genuine multi-day oscillation across a threshold is still possible when the
underlying scores really do oscillate there. That is movement, not flicker,
and `RANK_DEMOTION_HYSTERESIS` is the constant to turn if it proves too
lively in real use.

## D30 — The trend now plots the rating (supersedes D22)

*Decided by the product owner.* With the engine in place, the Progress curve
plots the 0–1000 rating and reads `977 / 1000` as §12 shows.

The trend module was already generic over its series, so this was a change of
caller only. The rolling window is **one day**: the rating is itself an
exponentially weighted average, and smoothing it again would flatten the very
movement the screen exists to show. Days before the first scored day carry no
rating and stay out of the series entirely, so a new profile still gets the
empty state rather than a flat line.

## D31 — The badges are a ladder, and Legend leaves it

One shield silhouette gains framing, an inner bevel, side flanges, rays,
laurels and finally a cut jewel as the rank rises, with the metal warming
from steel through bronze to gold. Legend abandons the shield entirely for an
eight-point prism inside a broken orbit — §15 asks for a treatment "clearly
unlike every other badge", and one more shield with a brighter gradient would
not have been that.

All geometry is drawn here rather than adapted from anything published. Each
instance scopes its gradient ids so two badges on one screen cannot collide.

## D32 — The promotion reveal plays once

The rank itself stays derived. What is stored is only `acknowledgedRankId` —
that the user has *seen* a rank — so the one orchestrated animation §6 allows
plays on promotion and not on every visit to the screen. Reduced-motion
users get the same information with no animation at all.

## D33 — The streak is part of what the rating tracks (supersedes D29)

The eased-bonus fix from D29 stopped the immediate cliff but left a tail: one
bad day broke the streak, and the bonus kept unwinding for three more days
while every one of those days was perfect. Measured on a settled profile just
inside Legend, the rating fell 958 → 925.9 → 921.4 → 919.7 and stayed below
the demotion line — so the bad day did cost the tier, days later.

The streak bonus is no longer a figure added to the rating. It is part of the
**target** the moving average tracks, so a lost streak decays at the same
half-life as everything else. The same measurement now falls once, on the day
itself, and rises monotonically afterwards; what remains of the tail is the
carried bonus lapsing for a single day, worth 0.17 points.

`STREAK_BONUS_SMOOTHING` is gone with it — the fix removed a constant rather
than adding one.

A day is judged with the streak it was **carried into**, since that is what
the run up to it earned. Cancelling the bonus on the very day it breaks made
an honestly reported partial day come out fractionally worse than saying
nothing — a small gap, but pointing the wrong way.

## D34 — Demotion must be sustained; promotion is immediate

Reaching a rank is an achievement the moment it happens, so promotion is
instant. A demotion now requires the rating to sit below the hysteresis
buffer for `RANK_DEMOTION_SUSTAIN_DAYS` scored days running.

This is what makes "a single bad day must never cost a tier" hold for the
whole tail of that day rather than only for the day itself: a dip that
recovers within a couple of days was never a change in standing. The
protection is not an inability to fall — sustained poor performance still
demotes, and that is tested.

## D35 — A day counts on what was reported, in proportion to how much was

The sharpest incentive problem found in stage 5. From a settled rating of
900, answering **one of three questions "yes"** — real partial progress —
cost **27 points**, while recording nothing cost **zero**. Logging an honest
partial day was materially worse than pretending to have been away.

The cause was using §11's score, which divides by items *due*, as the
rating's input. That is right for history, where an unanswered item is a
miss, but wrong for the rating, because it conflates not doing a thing with
not saying so.

The rating now uses `recordedScore` — the score over items actually reported
— weighted by `answeredItems / dueItems`. The same day now moves the rating
**+1.6** instead of −27, more of the day reported moves it more, and the cost
of a bad day scales continuously with how much was reported, so there is no
cliff that would reward leaving one question permanently blank.

**The residual, stated plainly.** Reporting a failure still costs more than
silence: one of three answered "no" costs about 14 points where silence costs
0 to 1.5. That difference is inherent to §13 — an unrecorded day is forgiven
precisely because the user may simply have been away, while a reported "no"
is information. It cannot be removed without either punishing holidays or
ignoring reported failure. What is guaranteed instead: the gap is under a
fifth of a tier, it shrinks continuously to nothing as less of the day is
reported, and silence still forfeits XP, the streak, and shows as a missed
day in the history.

## D36 — The rating folds over reconstructed daily state, not a score series

*Wording and architecture point raised by the product owner.*

`DayState` carries status, the §11 score, the recorded score, items due and
answered, whether anything was recorded, and whether the day was completed. A
zero because the user answered "no" and a zero because nothing was recorded
are deliberately treated differently, and how much of a day was reported
decides how much it counts — none of which can be recovered from a number
alone. The distinction is part of the deterministic input by design.

## D37 — A rest day inside a trained week is not inactivity

Found in the stage 6 verification pass, on the configuration least exercised
until then: Sports with no Mental Wellbeing questions at all.

A weekly target is met over a week. Training Monday to Wednesday and resting
Thursday to Sunday *is* a three-a-week target being met — but the rating was
treating those four rest days as absence and decaying them, punishing exactly
the pattern the target asks for.

Inactivity now means the user was away, not that a particular day was quiet:
a day counts as recorded when something was recorded on it, or when there was
no daily obligation that day and the week it belongs to has training. A day
with questions due is still judged on its own, because there the obligation
really is daily. A week with no training at all still decays.

## D38 — A session can be moved to the day it happened, within its week

*Amended by D133: a run moves between today and yesterday only, across a week
boundary too; a Gym session keeps its day.*

§17 makes a session editable within its week, and the day is part of the
session. Without this, forgetting to log Monday's run until Wednesday left no
truthful option: the only path was to log it as Wednesday.

The sheet offers the seven days of the session's own week, with days still to
come disabled. Moving beyond the week is refused by the same rule that
governs every other edit to a session, so the week a target counts over
cannot be rewritten after the fact.

## D39 — A backup carries source data only

Ratings, ranks, peaks, streaks, XP, trends and day scores are all replayed
from answers, sessions and configuration snapshots (D27), so exporting them
would ship two versions of the truth that could disagree — and the derived
one would be the stale one. The file holds settings, domains, questions,
answers, sessions, configuration snapshots and rank events, and nothing that
can be recomputed.

Records are sorted by id on the way out, so exporting the same profile twice
produces identical bytes. That makes "export, import, export" comparable
rather than merely equivalent.

## D40 — Two version numbers, because they move for different reasons

`formatVersion` describes the envelope, `schemaVersion` the records inside
it. A future reader can then say *which* of the two it does not understand,
and either being higher than this build knows is refused outright rather than
guessed at.

## D41 — Import replaces; it never merges

Version 1 has no conflict resolution and should not invent one. Merging two
histories would produce a profile that never existed, with a rating matching
neither — and the rating is a fold over the whole history, so a merged
timeline is not a repair, it is a fabrication.

The whole file is validated before anything is touched, and the replacement
runs as a **single IndexedDB transaction** across every store. A rejected
file, or one that fails partway, leaves the existing profile exactly as it
was. Importing the same backup twice is idempotent.

## D42 — The service worker never applies an update on its own

The failure §4 names is a user unknowingly stuck on an old build. So a new
version installs and then *waits*: the app shows an unobtrusive prompt and
the reload happens only when the user taps it, and exactly once — guarded
against the `controllerchange` event firing more than once.

One cache per build, named from the built asset filenames, so activation
cannot leave a mix of old and new assets. The worker never reads or writes
IndexedDB: activating a new version replaces cached code and cannot touch a
single answer.

Navigations are served from the cached shell first rather than trying the
network first, because the app is local-first and has everything it needs
without a request succeeding — network-first would make every offline launch
wait for a timeout.

## D43 — Storage failures say which failure they are

`StorageError` carries a reason — unavailable, blocked, newerData, failed —
and the screen offers the action that actually helps: a reload when an old
tab is running against newer data, a retry otherwise. A migration that throws
aborts its transaction rather than leaving a half-migrated database.

## D44 — The precache list is generated, never written by hand

A hand-maintained list drifts the first time a filename changes, and the
symptom is an installed app serving half of an old build. The build plugin
takes the list from the bundle, so the possibility is removed rather than
managed.

## D45 — Rank badges differ by silhouette first, ornament last

Every badge is read at 38px far more often than at 148px, so the things
that separate one rank from the next are the outline, the dominant hue and
one bold central mark. Ornament — wings, wreath, starburst, crown — is an
accumulating signal of rarity, not the thing that identifies a rank. Below
56px the smallest of it is dropped rather than rendered into mud.

Depth is layered geometry, not filters: a shadow underlay, a diagonal metal
gradient, a clipped specular sweep and a shaded lower body. The Rank screen
can show a dozen badges at once, and a Gaussian blur on each would cost far
more paint than the softness is worth.

An earlier pass washed the crest face with a light inner bevel, and every
rank came out the same silver — the rim carried the hue and the body did
not. The bevel is a stroke now, and the metal gradient holds its saturated
mid-tone across most of the face.

## D46 — Legend is a different kind of object, not a shinier shield

Every other rank is a crest that grew. Legend is a radiant core inside a
broken orbit, with no crest at all. Making the top of the ladder differ in
degree — one more shield, more gold — leaves it looking like Champion with
the contrast turned up; differing in kind is what makes it read as the end
of the ladder at any size.

## D47 — Rank history shows the emblem that was reached

The history list used bare ↑/↓ glyphs, so the one place that shows the
ladder as a sequence showed none of it. Each entry now carries the badge of
the rank reached, with the direction kept as a separate glyph on its corner
— colour is never the only carrier of promotion versus demotion.

## D48 — The eight-rank badge family is locked for V1

The family shipped in D45–D47 is the V1 design and is not revisited for
polish. That fixes four things in particular: Champion steps sideways into
platinum-gold with a crimson gem rather than trying to out-yellow Master;
Rookie stays deliberately restrained, with no aura and no ornament, because
the floor of the ladder has to look like the floor; Legend stays
structurally distinct from the shield-based ranks; and rank history keeps
the badge of the rank reached.

Further changes need an actual defect — usability, accessibility,
rendering or integration — not a better idea about the artwork.

## D49 — An answered question folds away, and the fold is not instant

*Deferred from stage 3 to the stage 8 review by the product owner.*

Today shows what is still open. An answered question folds to one line —
the question, and what was answered — so a finished check-in reads as a
short list of receipts rather than a wall of controls that have already
done their job. Tapping the line opens it again: nothing is hidden, only
folded.

The fold waits about six-tenths of a second. Answering something and having
it vanish under your finger reads as the app taking the screen away, and it
hides the scale's band label at the moment it is most useful. The row stays
open long enough to see the answer land, then closes. The timer is checked
against what is on screen when it fires rather than what was expected when
it started, because the write is asynchronous and can outrun the delay.

The summary states the band, not only the number — "8 · Sehr gut" — for the
same reason the scale itself does: a number alone is not an answer.

A folded panel is `visibility: hidden` once the fold finishes, so it leaves
the tab order and the accessibility tree instead of merely being invisible.
The fold animates `grid-template-rows` from `0fr` to `1fr`, which needs no
measured height; the spacing lives inside the clipped box, because padding
on the clipped box itself survives the fold as a strip of empty space.

## D50 — A screen that cannot load says so

Today rendered an empty `<div>` when its day failed to load — a blank
screen with nothing to act on. It now states what happened and offers a
retry. The failure is reported without naming the storage layer, per the
stage 7 copy rule, and carries no icon: the icon set has no failure mark,
and the celebratory one reads as the opposite of what happened.

## D51 — Placeholder drift is caught by test

English is typed against German, so a missing or misspelled key is already
a compile error. A placeholder renamed inside one string is not: `{total}`
in German and `{totals}` in English compiles and ships a literal brace to
the screen. A test compares the placeholder sets per key, checks that
supplying the expected parameters leaves nothing unfilled, and rejects
empty strings.

## D52 — One way to load a screen, with three states that cannot be confused

Today, Progress and Rank each read from storage on mount, and each had grown
its own version of that effect. The versions did not agree, and none of them
was right: a rejected load left Rank spinning forever, left Progress blank,
and left Today blank until D50. None could be retried, because the load
lived in an effect with no dependencies and nothing else could re-run it.

`useLoadable` is the single version. It is a hook rather than a component
because what counts as *empty* depends on the data and belongs to the screen;
only loading, failure and readiness are general. They are three variants, so
a screen cannot render one as another — the bug that made a failure look like
a load still in progress is now unrepresentable.

Two properties are easy to lose when this is written per screen, so they are
written once:

**A retry is a fresh attempt.** Every attempt takes a ticket and a reply is
accepted only while its ticket is current, so a slow first attempt that
resolves late cannot overwrite the retry that replaced it.

**Content already on screen survives a failed refresh.** Reloading after a
write is not a reason to throw away what the user was reading. The value is
kept and marked stale, and the screen says so quietly instead of emptying.

## D53 — A failure is louder than a stale view, and both are quieter than nothing

A screen that never loaded shows an alert with a retry, and takes focus when
it appears: the content the reader was waiting for did not arrive, and the
next thing they need is one tab away. A screen that *did* load and then
failed to refresh keeps its content and shows a status line — not an alert,
because nothing on screen is wrong, only possibly out of date.

Neither says why. "Deine Einträge sind gespeichert" is what the user needs;
the storage layer is not mentioned anywhere, per the stage 7 copy rule.

## D54 — A write that fails is reported, and the screen returns to the truth

Every configuration mutation was fired with no rejection handler. A failed
write left the interface showing a change that was never stored, and a failed
`applyOnboarding` stranded a new user on the last onboarding step for good:
the button did nothing, said nothing, and there was no way forward.

Mutations now report a refusal and reload, so the screen shows what is
actually stored rather than what was attempted. In onboarding the message
sits above the button that retries it, because there the button *is* the
retry. Elsewhere it is a dismissible banner over the tab bar.

The same hole existed in the backup import: `replaceAllStores` can throw, and
the confirmation stayed on screen for good with no message. The replace is
one transaction, so a throw means nothing changed, and it is now reported as
such.

## D55 — Compiled output never sits beside its source

`npm run typecheck` was `tsc -b --noEmit false --emitDeclarationOnly false`,
which overrode the projects' own `noEmit` and wrote a `.js` next to every
`.ts` — including `vite.config.js` beside `vite.config.ts`.

That is not untidiness. Vite resolves `./useDay` to `useDay.js` before
`useDay.ts`, and loads `vite.config.js` before `vite.config.ts`, so running
the typecheck and then the build produced a bundle built from stale
JavaScript, with no warning and a passing build. It was found here only
because a change that was definitely in the source was definitely not in the
bundle.

Three things close it: the script no longer emits, `resolve.extensions` puts
TypeScript ahead of JavaScript so an artefact cannot shadow its source again,
and the artefacts are ignored so they cannot be committed.

## D56 — The strips are decorative; a table carries the numbers

Thirty bars per row, with no interaction on any of them. Making each a stop
would be thirty tab stops and thirty announcements to say what one sentence
says — and it still would not answer the question a screen reader actually
has, because the bars never carried the dates. Only the count of days was
ever exposed, as one aria-label per row stating the average.

So the strips are `aria-hidden`, and the same data is rendered as a real
`<table>` that nobody sees: dates as column headers, rows as row headers,
values in percent, "Keine Daten" where there are none. That is a semantic
alternative rather than an addition — nothing is announced twice — and it
turns the grid into something a reader can navigate by row and column
instead of listening to end to end.

Each row header also carries one hidden sentence, "24 von 30 Tagen erfasst,
6 ohne Daten", for the shape of the strip without entering the table. On the
expandable rows that sentence is the button's *description*, not part of its
name: the name says which row it opens.

The wrapper carries the hiding, not the table. `.visually-hidden` clamps to a
1px box, and `display: table` ignores that — its box is sized by its content,
so thirty-one columns of dates made a very wide absolutely positioned element
that only `clip-path` was keeping off the screen.

## D57 — The chart is one image, and the answer is next to it

The trend curve stays a single `role="img"`. Its internals are a gradient and
two paths; exposing them would be noise, and the numbers that matter are
already real text beside the chart — the direction in a word, the current
value, the value before it, the annotations. Delete every SVG on the screen
and the trend is still readable, which is the actual test.

The label adds only what the shape alone knew: where the line started, where
it ended and the range it covered. It used to say "30 Tage" and nothing else.

## D58 — Values are rounded wherever they are spoken

The replay produces values like 70.83333333333333. The visible grid always
rounded them; the accessible table did not, so a reader heard thirteen
decimal places for a number the screen shows as 71.

## D59 — A section can be named without being labelled

The trend card and the history grid each carry their own visual title — a
range, a legend — so a grey heading above them would be repetition. Without
any heading they were unnamed regions that a screen reader could neither
navigate to nor skip. `Section` can now render its heading visually hidden,
which structures the document without adding chrome. The shell also gained
the `main` landmark it never had.

## D60 — Hit areas grow; the design does not

An iOS switch is 51×31, a segmented option 40 tall inside a 44px track, and
a sheet's close button 30×30. All three are smaller than the 44px this
project sets as its own minimum, and all three are that size deliberately —
they are the native proportions.

Growing the boxes would change the design. Growing the *targets* costs
nothing: an invisible `::before` extends each to 44px, over areas that hold
nothing tappable. The pixels are unchanged and the thumb has the room the
project promised.

Measured by hit-testing rather than by the elements' own boxes, because an
element's rectangle says nothing about where a tap actually lands.

## D61 — A decorative image claims no name

The rank badge carried `role="img"` and `aria-hidden="true"` at once. The
`aria-hidden` wins, so nothing was broken, but the pair is a contradiction:
an image role promises a name the badge has no way to supply, and does not
need to — the rank's name is always in text beside it.

## D62 — Zoom is never blocked

The viewport meta carried `user-scalable=no`. Android Chrome honours it, so
pinch-to-zoom was taken away from anyone who needs it — a straight
accessibility failure, and there was nothing to protect: the layout holds at
the narrowest supported width and the type scale is fixed in px, so nothing
reflowed badly when zoomed.

## D63 — The document's language follows the interface

`<html lang>` was fixed at `de`. Switching to English left a screen reader
pronouncing English words with German phonetics. The provider now sets it
whenever the language changes.

## D64 — The gap gives way before the tap target

At 320px, five 44px scale bubbles plus four 8px gaps come to 252px inside a
240px card, and the card's `overflow: hidden` silently cut the right-hand
edge off 5 and off 10. Below 360px the gap drops to 4px, which fits without
taking the targets under 44px or breaking the five-and-five layout.

The reason this survived earlier passes is that a document-level overflow
check cannot see it: the card clips its own content and the page never gains
a scrollbar. The regression check now asks every element whether it fits
inside whatever is clipping it.

## D65 — A generic storage failure no longer blames private mode

`error.storage.body` — the fallback for an unclassified failure — was a
byte-for-byte copy of `error.storage.unavailable`, so any storage error the
app could not classify told the user their browser was in private mode.

---

# Iteration 2

Decisions made building iteration 2, continuing the numbering above. Where
these refer to a decision from the iteration 2 brief they say so explicitly —
that document has its own D-numbers, and the two sequences are unrelated.

## D66 — Wellbeing keeps `mental` as its stored name

The product calls the domain Wellbeing. The discriminator every answer row
carries still says `mental`, and will keep saying it. Renaming it means
rewriting every answer, every question and every config snapshot on every
device, in exchange for a label — and the label belongs in the string layer,
where it can differ per language anyway. Display name changes; type does not.

*Since D143 the domain is called Mind; the stored name is still `mental`.*

## D67 — Boss weights live in the config snapshot

The brief's D3 asks that a weight change apply forward only and never rewrite
historical Boss progression. That reads like a demand for an append-only Boss
log, which would be a departure from replay.

It is not needed. Weights go into the config snapshot, and the replay already
evaluates every day against the snapshot in force on that day. Editing weights
today changes what today and every later day mean and cannot reach January.
Nothing is stored that could drift from what is replayed, and there is no
second source of truth to keep in step.

## D68 — A snapshot with no `boss` field is the RC2 era

This is the whole of the grandfathering mechanism, and it needed no new data.

Every snapshot RC2 wrote lacks the field. The Boss replay reads that absence
as "one undivided progression" and uses the legacy rating for that day — so
the Boss for a pre-upgrade day is not a number carried across a boundary and
seeded, it is the same replay RC2 ran. Pre-upgrade Boss history is exactly
what the user already saw and cannot drift. Every snapshot this build writes
carries weights, so the marker stays unambiguous.

## D68a — The Boss accumulates weighted movement from the RC2 anchor

*Required at the Phase 1 review, replacing the era step this originally had.*

The rule is that **an application upgrade alone must not create progress or
take progress away.** The first implementation broke it: the RC2 era averaged
Wellbeing and Sport into one number, the new era took the weighted *level* of
the separate ledgers, and those are different quantities — so the Boss could
move a tier on the day the update landed, without the user doing anything.

The Boss now continues from where the RC2 era left it and moves by the
weighted *movement* of the domain ledgers:

```
boss[t] = clamp( boss[t-1] + Σ w[d,t] · ( p[d,t] − p[d,t-1] ) , 0 , 8 )
```

`p[d,t]` is domain `d`'s ladder position on day `t`; `w[d,t]` are the weights
in the config snapshot in force on day `t`, normalised over the domains that
are enabled, weighted, and have actually started. The anchor `boss[t0-1]` is
the RC2 era's final value, bit for bit. A profile with no RC2 era has nothing
to continue from, so it opens at the weighted level of what it has — the one
place a level is used at all.

What this buys, beyond continuity:

- **A domain ledger's starting rating stops being visible.** It is an
  arbitrary constant; in a weighted level it would read as real standing, and
  in a difference it cancels.
- **Weights stay forward-only.** Each day's movement uses that day's
  snapshot, so changing weights today cannot reach back, and enabling Food
  later cannot alter a single earlier Boss value.
- **A domain that has not started contributes nothing** and its weight leaves
  the denominator with it, so it cannot drag the Boss towards zero — and a day
  on which nothing has started moves the Boss by zero.
- Lifetime XP is a sum over history that only ever grows, and peak rank is a
  maximum over a series that now runs unbroken through the anchor, so neither
  can fall at the boundary.

It is not smoothing and not a grace period: no value is adjusted towards
another, and nothing is suspended for a while. It is one continuous series
whose increments change definition at a point.

## D69 — The Boss averages ladder position, not rating

Ranks do not span equal numbers of rating points: Rookie covers 120 and
Legend covers the last 50. Averaging ratings would let the shape of the tier
boundaries distort the mean. The Boss averages the position on the ladder —
rank index plus the fraction climbed towards the next rank, on one continuous
0–8 scale — which is the quantity a user actually experiences.

Legend measures its fraction across the rest of the rating range rather than
sitting at a flat 7.0, so a maxed-out domain keeps contributing. The result is
converted back to a rating so the Boss inherits the existing hysteresis and
sustained-demotion rules instead of growing a second copy of them.

## D70 — A domain that has never been used is left out of the Boss

Not counted as zero, and not given a history it never had. Boss continuity
(D68a) and domain-history truth are separate concerns, and solving the first
by fabricating the second — handing Gym, Running and Food the user's old
overall rank as a stand-in — would make every domain screen a lie.

A domain contributes from the first day it actually has a scored, recorded
day, and its weight leaves the denominator until then. Legacy Sport is the
one exception, and only because the user themselves said what those sessions
were.

## D71 — Converting legacy Sport copies the sessions, it never moves them

Every day before the conversion resolves to a config snapshot in which Sport
is the enabled weekly domain, and snapshots are never rewritten. Deleting the
rows those days count would turn a year of met targets into a year of empty
weeks — the user's history rewritten by an act meant to reinterpret it. The
legacy rows stay; the domain that holds them going forward changes, from the
day of the conversion.

Nothing is fabricated in the copy. RC2 recorded no distance, elevation or step
count, so a converted run has none. Duration is carried only where the user
actually entered one. The weekly target is inherited because it is the number
the user themselves set.

And there is no default: until the user answers, `legacySportMigration` stays
`pending`, the sports domain is untouched and the app works exactly as it did.

## D72 — The decay placeholder is RC2's decay, unchanged *(superseded by D113)*

The cooling-off formula is a product-owner gate. A placeholder that guessed at
it would quietly become it: every screen built in phases 2 to 6 would rest on
a number nobody approved, and the approved formula would then read as a
regression. The provisional model reproduces RC2 day for day, behind one
switch and one flag, and a test asserts the flag and the model cannot
disagree.

Rest days and pause periods are already-approved product decisions rather than
part of the formula question, so the input carries them and the placeholder
honours them. On RC2 data this changes nothing, because RC2 recorded neither.

> **Correction (D115, D116, D117).** The claim that rest days and pause
> periods were "already-approved product decisions" was **not supported by
> anything in this repository** — no such decision existed here, and the
> D42/D43 citations behind it point at a document that has never been in it.
> Rest days are now deprecated as a product concept (D115); pause periods are
> now genuinely approved, with semantics decided rather than assumed (D116).
> The sentence above stands as written because it is what D72 said at the
> time; it should not be read as evidence of a prior approval.

## D73 — The week lookup was quadratic, and the measurement found it

Reconstructing the weeks looked up each week's first day by scanning the whole
date range. At two years that scan was five sixths of the entire cost of a
replay — 338 ms of 427 ms — and it grew as the square of a user's history. It
was there in RC2 too; nobody had a long enough profile to feel it.

Remembering the day while walking the range removes it: two years of four
domains now replays in about 60 ms, of which 25 ms is reading the answers.
The four per-domain ledgers and the Boss aggregation together cost about 4 ms,
so memoising day scores would buy nothing and is not being done.

## D74 — Wellbeing questions are picked from categories, not from a list

The daily score means within a category before it means across them (D17 of
the brief), so choosing six questions from one shelf and none from another is
a decision about weighting whether the user knows it or not. Showing the
shelves is how they get to know it — in the picker, and again in Areas, where
the questions are grouped the way the score groups them.

"Eigene" is not one of the shelves offered. It is where a question the user
writes lands, not a place with anything on it. A question written from scratch
defaults to it and can be moved anywhere.

## D75 — The 1–10 palette needs four values per band, not one

The product decision is about hue: 1–4 red, 5 orange, 6 yellow, 7–8 green,
9–10 dark green. The accessibility half of it is not settled by that, and
cannot be checked by eye.

One colour cannot do four jobs, so each band declares four: a `-fill` at full
strength for a selected control, an `-on` that reads on that fill, an `-ink`
that reads on white and on the band's own tint, and a `-tint` for the
unselected ramp. `-on` is white for four of the five and near-black for
yellow — a yellow dark enough to carry white text is not a yellow any more.

Two consequences worth naming. A yellow fill cannot clear 3:1 against a white
card, so a selected control is outlined in its own ink; that outline is what
makes it a graphical object rather than a pale wash, and every band carries it
so the selected shape is the same all the way along the ramp. And green and
dark green are two steps of one hue, so they are separated by luminance as
well — `contrast.test.ts` checks the gap, because hue alone would leave 8 and
9 indistinguishable for a colour-blind reader and the ramp would lose its top
half.

Red and orange sit at similar luminance and are told apart by hue alone. That
is inherent to the mapping asked for, and it is why the number is always
present next to the colour.

## D76 — Tapping a question in Verlauf opens the question, not Today

Verlauf is where you look; Today is where you act. Someone who taps a question
in a history view is asking how *that* has been going, and landing them on a
check-in answers a question they did not ask. The drill-down is its own
screen: the question, its category, the latest answer, the average, a chart,
and the recent days as a list.

Answering today is offered as a secondary action, and only while the question
is actually being asked — a paused or archived question has no check-in to
reach, and a button that leads nowhere is worse than no button.

The values there are the answers themselves, 1 to 10 or yes and no, not the
percentages the history grid works in. A percentage is the right unit for
comparing a day against a week and the wrong one for reading back what you
said.

## D77 — Today shows one card per training domain

Gym and Running are separate quotas, so a week that met one and missed the
other has to read that way. The check-in service returns a list rather than a
single Sport view, and each log — gym sessions, runs, and RC2's Sport log —
sits behind the same small view type. Phases 4 and 5 add sets and distances
behind that, not instead of it.

The retired Sport card is read-only: it still shows the week it was scored in,
and there is no button that adds anything to it.

## D78 — Grouping the question picker made the step the scroller

The picker used to be one flat list that scrolled itself. Grouped by category
it is several lists on one step, and several independent scrollers is not a
screen — the last question of the first group sat under a footer it could not
scroll past. The step scrolls now and the lists inside it simply flow.

Found by driving the flow in a browser rather than by reading the CSS, which
is the only way this class of defect is ever found.

## D79 — The scoring model is recorded in the snapshot, never inferred

D18 changes the arithmetic of a Wellbeing day: the mean within each category,
then the equal-weighted mean of those. That makes "which arithmetic was this
day scored by" a fact about the day, and no amount of looking at the shape of
the data can recover it — a January day and a December day hold identical
records and mean different things.

So `AppConfigSnapshot.scoring.model` says which. Every snapshot this build
writes says `categoryMean`; a snapshot with no model was written before the
change and is `flat`, which is what those days were. The snapshot also had to
start carrying each question's **category**, so a past day is scored by the
categories in force then rather than by wherever the question sits today.

The change is forward-only by the same mechanism as everything else: the new
snapshot takes effect from the day it is written.

## D80 — What an unanswered question means under category scoring

The two numbers a day produces answer different questions, and they treat an
absent category differently on purpose.

- **`recordedScore`**, which the rating tracks, is the mean of the categories
  that have an answer. A category with nothing answered has no data and leaves
  the denominator with it. It never contributes a zero it did not earn.
- **`score`**, which history shows, divides each category by the questions
  **due** in it on a closed day. A category where nothing was answered
  contributes 0, because those items were genuinely missed. That is the flat
  model's own rule applied per category, not a new one.

The consequence worth naming: for a user who answers one category and skips
two, the history number is harsher than the flat model was — three categories
where only Mental was answered read (0 + 0 + 80) / 3 rather than 80 × 4 / 7.
Equal weighting cuts both ways, and that is what equal weighting means.

"Eigene" is a category like any other. A custom question counts towards
whichever category it is currently in, with no hidden weighting either way.

## D81 — One authoritative rank progress calculation

The Rank screen filled its bar from the rank it was **displaying** and wrote
the sentence underneath from the rank the rating **naturally falls in**. Those
are the same rank almost always, and different exactly where it matters: in
the hysteresis buffer, where a user is held at a rank the rating has slipped
below. There the bar read empty while the copy said "12 points to Master" —
the rank they were already holding.

`rankProgress(value, displayed)` now derives the floor, the ceiling, the
fraction, the percentage and the remaining points together, from one rank.
Three states are handled explicitly rather than left to the formula: the top
of the ladder measures across the rest of the range and counts down to
nothing; a rating below the displayed floor reads empty and counts to the rank
above; and with no rank held, the rank the rating falls in is used.

`displayedRankProgress` rounds once before deriving anything. A rating of
671.6 shows as 672 and leaves `ceil(700 − 671.6) = 29` points, so the screen
read "672 / 1000" and "29 to Master" — two right answers that read as one
wrong one to anyone who subtracts. Rounding first costs a fifth of a pixel of
fill and makes the three numbers agree.

## D82 — Boss weights are set in parts, shown in percentages

Percentages that must total exactly 100 are a spreadsheet: every adjustment
forces a compensating one somewhere else, and on a phone that is four sliders
fighting each other. The user sets **parts** — "gym matters twice as much as
food" — and the share is arithmetic.

The arithmetic is not hidden, which is the other half of the rule. Each row
shows its parts and the percentage they work out to, the total is stated
underneath, and it is always 100 because it cannot be anything else. There is
no save button and no invalid state to save.

Whole percentages are apportioned by largest remainder rather than by dumping
the rounding on the last row, so the one row that reads 34 where three areas
share 100 is the one that was closest to it.

## D83 — Mystery is withheld richness, not a disabled state

An unearned rank keeps its name, its threshold and its **silhouette** — the
silhouette is what makes the ladder browsable and is the honest part of the
promise. What it does not get is the emblem: the metal goes to three neutral
greys, the aura to nothing, the central mark to the body's own grey, and the
ornament that only appears above 56px is left out at every size.

The veil over it is drawn, not filtered. A Gaussian blur would soften it more
convincingly, cost real paint time on a screen showing eight badges at once,
and take the silhouette with it. Diagonal hairlines over a pale scrim read as
frosted glass at 148px and as a grey plate at 32px, which is what each size
needs.

The state is a word beside the badge, never the badge alone.

## D84 — The exercise-day metric is the best set, and only the best set

> **Status note (D150).** From the era D150 opens, an exercise-day is its best
> *working* set by a strength score, not by `reps × weight`. Every day before
> that boundary is still exactly what this entry says.

`max(reps × weight)` across the day's completed sets of one exercise. Ten at
10 kg and six at 20 kg are both 100; eight at 15 kg is 120 and wins.

It is not total volume, not the sum of the set scores, not their average, not
the average weight, not an estimated one-rep max, and not the heaviest weight
alone. Every one of those is a familiar fitness-app number and none of them is
this one. Tied bests change nothing, because a maximum has no opinion about
which set achieved it; a screen that needs to name a set takes the earliest by
order, and nothing downstream reads it.

Weights are stored in **whole grams**. `reps × weight` is compared against a
previous workout's, and a comparison of floating-point products can call two
identical sets different. Integers cannot drift, grams cover a 0.5 kg
micro-plate with room to spare, and the displayed unit stays entirely the
interface's business — which is what makes pounds a later change to one
formatter rather than to the data.

## D85 — A first workout has no baseline, and says so

Four states, not a number: `noBaseline`, `improved`, `unchanged`, `declined`.
A first-ever recording has nothing to compare against, and reporting that as
+0 % or −100 % would be inventing a baseline out of an absence.

Two absences are deliberately not failures either. A **skipped** exercise is
compared against the last day it was actually recorded, whether that was last
Tuesday or in March. A **long gap** does not enter the comparison at all:
coming back after two months and matching your old best is `unchanged`,
because that is what happened.

The join is the exercise's stable id. Renaming "Bench Press" continues one
history; two exercises that happen to share a display name keep two.

## D86 — Muscle groups are equal-weighted, and a two-muscle exercise counts once in each

An exercise's ratio is the ratio of its most recent comparable day. Every
group it is mapped to receives that ratio, a group's value is the plain mean
of what it received, and the Gym aggregate is the **equal-weighted mean over
groups**.

Chest with five exercises and legs with two do not become five sevenths and
two sevenths. And a deadlift mapped to back and hamstrings raises both, which
is what "it trains both" means — it cannot amplify itself, because inside each
group it is one voice among that group's exercises and the groups are equal
above.

Only groups with a measurable comparison enter the denominator. A group nobody
has trained is `noData`, a group trained once is `insufficientBaseline`, and
neither is an earned zero: the app has never treated absence as failure, and
scoring an untrained calf as a failed calf would be the first time.

Over a longer window the comparison is each exercise's **whole span** — most
recent recorded best against its first — rather than day against day. That is
what stops training frequency from becoming structural weight: benching twice
a week produces more observations than benching fortnightly, and averaging
them would let a frequent trainer's chest outvote their legs. Frequency
changes how much evidence there is, never how much a muscle counts.

## D87 — A set records the muscle groups it was logged under

The one Gym fact that depends on configuration is the exercise→muscle mapping.
Rather than snapshot the whole catalogue, each set stores the groups its
exercise had at the moment it was written.

That makes the replay independent of the catalogue entirely: correcting a
mapping applies from that point forward and cannot reach into a workout
already done, exactly as every other configuration change in this app behaves.
It costs one short array per set row and it needs no snapshot growth at all,
which is the smallest correct extension of the architecture that was already
there.

Nothing is ever inferred from an exercise's name. A wrong guess would send a
user's work quietly to the wrong part of the body.

## D88 — Gym's rank still counts sessions, and the screen says so

The Gym day score that feeds the rating is unchanged by phase 4: sessions
against the weekly quota. Performance is a *rate of change*, and mapping a
rate of change onto a 0–1000 level requires deciding what rate equals what
level — which the specification does not define and which is not a detail to
settle in passing.

So phase 4 computes performance, shows it, and does not feed it into the
rating. The progress screen states that outright rather than leaving a user to
work out why a good month did not move their rank. The mapping is the one
product decision this phase deliberately leaves open.

## D89 — The body is a diagram, not an illustration

> **Status note (D155).** Superseded. The body is a 3D figure and its
> direction is a single-colour anatomical one. What this entry describes is
> the flat diagram that remains as the stand-in where WebGL is missing.

Rounded blocks laid out on a torso outline, front and back side by side. They
read at 120 px on a phone, stay legible with ten of them lit, and can be
maintained by anyone who can read a rectangle. An anatomical rendering would
look better in a screenshot, cost far more to keep correct, and imply a
medical precision the app has no business claiming.

The renderer computes nothing. Every value arrives from
`core/gym/performance.ts`, so a number here and a number on the progress
screen cannot disagree. The figures are `aria-hidden` and the legend beneath
carries every group, its state in words and its value — the answer to "which
muscles are improving" never depends on telling two fills apart.

## D90 — Gym's rating is 40 % attendance and 60 % personal development

*This closes the decision D88 deliberately left open.*

Phase 4 computed performance, showed it, and did not feed it into the rating,
because mapping a rate of change onto a 0–1000 level was undefined. It is now
defined:

```
target = 0.40 × attendanceScore + 0.60 × performanceScore
```

The thing worth writing down is not the split but what the split is *about*.
**A Gym rank is a statement about the user against their own history, and
never about the user against anyone else.** Someone pressing 30 kg who turns
up three times a week and adds a rep a month outranks someone pressing 120 kg
who trains occasionally and has not moved in a year. That is not a compromise
forced by having no population data; it is the product. Absolute strength is a
real thing and it is measured somewhere else (D95).

Two consequences follow directly:

- **No population norms enter Gym rating, ever.** Not as a modifier, not as a
  calibration, not as a "starting estimate".
- **Performance is available from the second comparable training**, not after
  a month. Waiting would have meant a user's first month did not count, and it
  would then have had to be invented back.

Where performance has no baseline yet, the target is attendance **alone** —
the app's existing available-score rule, the same one that leaves an
unanswered Wellbeing category out of the denominator rather than scoring it
zero. Attendance plus a fabricated neutral 500 would be a claim about a user
who has simply not repeated an exercise yet.

The change is an era, marked the way every era in this app is marked: a config
snapshot with no `scoring.gymModel` predates it and replays as attendance
against the weekly quota, exactly as those days were actually scored. The new
fold continues from the number the old one left, so the day the update lands
moves the rating by one ordinary step rather than by a jump — the same
continuity rule the Boss follows across its own boundary (D68a).

## D91 — Effective load, so a pull-up is not a lift of nothing

The primary metric is untouched: `max(reps × effectiveLoad)` over the day's
sets, exactly as D84 defined it. What changes is that `effectiveLoad` is not
always the number on the bar.

```
external    load = the weight lifted
bodyweight  load = bodyweight + added weight
assisted    load = bodyweight − assistance
```

**The bodyweight is replayed, not stored on the set.** It is a dated fact of
its own in `weightEntries`, and the load uses the most recent measurement on
or before the set's date. That is what makes replaying last March produce last
March's numbers however often the user has weighed themselves since — and it
is the same rule the whole app follows, not a special case for the gym.

Three states are kept apart, and none of them is a zero:

- a bodyweight set logged before the user ever weighed themselves has no
  measurable load and is **dropped**, exactly as a zero-rep set is;
- **assistance greater than or equal to the bodyweight is dropped too**, and
  is never re-read as ordinary positive resistance. 85 − 90 is not a 5 kg
  lift; flipping the sign would invent a workout, and clamping to a floor
  would invent a different one;
- everything else is a real load, in whole grams, so `reps × load` stays
  integer arithmetic and two identical sets can never compare unequal.

Load types are recorded on the set as well as on the exercise, for the reason
D87 gives about muscle groups: reclassifying an exercise applies forward and
cannot reach a workout already done.

## D92 — Primary muscles take 70 %, secondaries share 30 %

D86 gave an exercise's ratio to every group it mapped to at full strength.
That made a bench press speak as loudly for triceps as a triceps pushdown
does, and let a compound movement gain total influence simply by touching more
of the body. **An exercise is now worth one exercise, however many groups it
names.**

```
primaries   share 70 %, equally
secondaries share 30 %, equally
```

Chest 70 %, triceps 15 %, front delts 15 % — and the three sum to 1, which is
the invariant the tests assert rather than a property of those numbers. Two
degenerate shapes keep the invariant: an exercise with no secondaries gives
its primaries the whole 100 % (an isolation exercise is not worth less because
nothing else is listed), and an exercise with no primaries shares itself
equally.

What survives from D86 is everything above the group: a group's value is the
**weighted** mean of what it received, and the groups themselves are still
equal-weighted, so chest with five exercises still does not outweigh legs with
two.

**Roles are stated, never positional.** Phase 4's catalogue relied on "primary
first" as a display convention, which was fine while every group counted the
same and is not fine now. An ordering convention is exactly the kind of
implicit fact that becomes wrong the first time someone sorts a list.

## D93 — A user may remap their own exercise, never a built-in

A built-in's mapping ships with the app and is the same on every device.
Letting one user's edit of "Bench Press" diverge from the catalogue would make
a permanent id mean two different things, and `ex_bench_press` is what a
two-year-old set row points at. A user who wants their own mapping makes their
own exercise, which is one tap.

Either way the change is forward-only without any special handling: every set
already carries the mapping and roles it was logged under (D87), so a workout
already done cannot be reinterpreted at all.

## D94 — The Endurance Phase gates the first promotion, and nothing else

> **Status note (D125).** There is no domain promotion to gate any more.
> The phase itself stays exactly as written below — four net weeks, +1 and
> −0.5, real numbers throughout — and what it still governs is the
> abstinence decay, which begins only once the phase is complete (D96). The
> per-day `promotionUnlocked` answer keeps its name and is read by nothing.

A new Gym user starts in an Endurance Phase, and their **first** rank
promotion waits until they have shown four net weeks of training.

```
a completed week that met the target   +1.0
a completed week that missed it        −0.5
floor                                   0
unlock at                               4.0
```

Three things this deliberately is not:

- **It is not a streak.** A miss costs half a week, not the balance. Resetting
  to zero after one bad week would contradict the rule this app has held since
  RC2: a single bad day — or week — never costs a tier.
- **It is not a timer.** Four weeks elapsing is not the requirement; four net
  weeks of actually training is. The worked example ends at 2.5 after four
  calendar weeks, and the user needs more.
- **It is not a delay on the arithmetic.** Performance is computed, the rating
  moves, and every screen shows real numbers throughout. Only the promotion is
  held back. Gating the arithmetic would mean the first month did not exist.

Implemented as one optional argument to the existing `rankHistory`, so there
is no second ladder, no second badge family and no parallel rank state — the
rating rises normally and simply does not cross a threshold yet. Once reached,
the gate is permanently complete, and nothing is awarded at the unlock: the
rating the user has been building all along is allowed to show, and that is
all that happens.

The gate is on the **rank**. The rating still flows into the Boss through the
ordinary weighting, because there is no separate Gym-to-Boss formula and this
would have been one.

## D95 — Gym rank is development; Tombstones are absolute

Two motivational systems, and conflating them would ruin both.

| | Answers |
|---|---|
| **Gym rank** | how am I progressing, against my own history |
| **Tombstone** | have I hit this absolute benchmark |

So no absolute-strength scaling goes inside Gym rating, and no personal-
development percentage will go inside a Tombstone. The boundary is an API
boundary as much as a conceptual one: `core/gym/rating.ts` never reads a
benchmark table, and there is none to read.

Tombstones remain future work. The store exists, the boundary is documented,
and **no benchmark values are invented here** — picking what counts as a
"100 kg bench" milestone is a product decision, not a detail to settle while
building something else.

## D96 — Abstinence decay reduces rank progress, and only that

> **Status note (D124).** The interval this entry calls "the rank currently
> held" is, since Stage 2 of the Overall-rank update, an internal *decay
> tier* — the same interval of the same ladder, held with the same
> hysteresis, but no longer a rank: nothing is named, shown, promoted or
> demoted by it. Every number below is unchanged and the equivalence is
> pinned day by day (`decayEquivalence.test.ts`).

> **Status note (D113).** The cooling-off gate this entry describes as open
> has since been closed, on RC2's formula unchanged. Nothing about the rule
> below moved: the two models remain separate, and no day is charged by both.

Distinct from the cooling-off gate, which was still open when this was
written (D72, closed by D113). `core/decay` held RC2's provisional rating
decay behind `DECAY_MODEL_APPROVED`, and this does not close it. What is
approved here is a Gym-specific rule.

**Abstinence is seven consecutive days with no saved Gym session.** Missing
the weekly target is *not* abstinence: a user who trained twice against a
target of three has trained, Attendance already says so, and charging them
again here would punish partial effort harder than the rule already measuring
it. Decay begins only after the Endurance Phase is complete — before that
there is no promotion to lose.

It touches **only the progress inside the rank currently held**:

```
rankProgress = (rating − rankFloor) / (rankCeiling − rankFloor)
```

Sets, exercise performances, muscle-group figures, the performance
percentages, past snapshots and Tombstones are facts about what happened, and
not training this week does not change what happened last March. The user
cannot fall out of their rank through this either — losing a tier to a
fortnight's holiday would contradict the sustained-evidence rule demotion has
always needed.

Four schedules, keyed on Gym training age. All four are one rule with a
different number in it — a **full** seven-day block removes a fixed share of
the baseline, capped at everything — but the rule is written out day by day
here, because "20 % a block" is the kind of summary that gets reimplemented
slightly differently later:

```
  abstinent days      →   7     14     21     28     35     42  …  70

  after unlock,
  through month 2       50 %  100 %  100 %  100 %  100 %  100 %   100 %
  months 3–4            25 %   50 %   75 %  100 %  100 %  100 %   100 %
  months 5–12           20 %   40 %   60 %   80 %  100 %  100 %   100 %
  month 13 onward       10 %   20 %   30 %   40 %   50 %   60 %   100 %
```

Blocks are whole. Six days is not a block and removes nothing; thirteen days
is one block and not one and a bit. Partial credit would make the boundary
meaningless and the arithmetic unexplainable. The phase is chosen from the
training age **at the start of the episode**, so an episode that crosses a
month boundary does not change schedule underneath the user.

"Training age" is completed whole calendar months since the first day Gym
actually had a session of its own — not since the app was installed. A user
who enabled Gym in June is two months into Gym in August, however long they
have been logging their sleep.

**Cumulative against the baseline, never compounded against the remainder.**
In the 25 % phase, 80 % of a rank runs 80 → 60 → 40 → 20 → 0, not 80 → 60 →
45 → 33.75. Compounding never reaches zero and would make the fourth week of
absence cost a quarter of what the first did. The baseline is the rating held
when the episode began, read once; the decay is recomputed from it every time,
which is what makes the schedule cumulative and is why nothing is stored.

Any saved session ends the episode immediately. What was lost stays lost — the
user rebuilds through attendance and performance like anyone else — and a
later absence takes a fresh baseline at *its* start.

One implementation note that is really a product rule. **Decay is judged
before the day's own score status.** A week with nothing logged in it yet has
no score, because a week still running cannot have missed its target — that
rule is right and stays. But those are precisely the days an abstinence
episode is made of, so requiring a scored day would have meant the schedule
never ran during the only week it was written for.

## D97 — The one-year Maintenance rule

After twelve months of Gym training, holding steady is a legitimate outcome
rather than a failure. Without a rule saying so it reads as one: 0 % maps to
500, and a user who has honestly earned 780 would be dragged towards 500 for
ever by doing exactly what they set out to do. "Improve every month or lose
your rank" is not something this app should say to someone in their second
year.

So when **all** of these hold, the target may not pull the rating **down**:

- Gym **training age ≥ 12 completed months**, counted from the first day Gym
  had a session of its own.
- The week's **attendance target fully met** — `sessions / target ≥ 1`,
  uncapped, so "nearly" does not qualify.
- **Both performance windows carry a baseline.** This is what "enough
  performance history" means concretely: `components.length >= 2`, the trend
  *and* the year-to-date figure. One window alone is not enough evidence to
  call a year's work "unchanged", and no window at all is missing data rather
  than a flat result.
- The **aggregate change is within ±0.25 percentage points of zero** —
  genuinely about zero rather than missing.

The aggregate the tolerance is measured against is the mean of the two
windows' ratios, converted to a percentage. That is average-then-convert
rather than the map-then-average the *score* uses, and it is deliberate: this
number is only ever compared against zero, where the two orders agree exactly
because the curve is symmetric about it.

It is a floor under the target and nothing more, which is what keeps it
narrow:

- positive performance still raises the rating, because the blended target is
  already above it and the floor never applies;
- negative performance still lowers it, because the change is then outside the
  tolerance and the rule does not fire;
- missed attendance still lowers it, for the same reason;
- abstinence decay is untouched: it is not a target, and the month-13 schedule
  applies to a maintaining user exactly as it does to anyone else.

The tolerance is **±0.25 percentage points**. Aggregating ratios across groups
leaves floating-point dust in the last few bits, which without a tolerance
would flick Maintenance on and off between two replays of identical data; a
quarter of a point is far below one rep or one micro-plate on any real best
set, so it can only ever absorb noise and never a change.

## D98 — Two migrations rewriting one store must share a cursor

Found while adding schema 4, and worth recording because it was silent.

Migrations v3 and v4 both rewrite `exercises`. Each called `backfill`, and
each opened its own cursor. Requests inside one IndexedDB upgrade transaction
are served in the order they were made, so both cursors read the record as it
was before either of them wrote, and the later write won with a value that had
never seen the earlier one. **A device upgrading from version 2 straight to
version 4 lost version 3's reshape entirely** — silently, and only on the
devices that had skipped a release.

Migrations now *declare* their per-record rewrites (`transforms`) instead of
performing them. The runner composes every applicable transform for a store,
in version order, and applies the chain in a single pass, so each one sees
what the previous produced. That is what running the versions in sequence was
always supposed to mean, and it removes the hazard for every future migration
rather than for this pair.

## D99 — The performance curve is one parameter, and the anchor table cannot be met as written

```
                            1000
  score(x) =  ────────────────────────────
                1 + 4 ^ (−x / 10)
```

A logistic written in base 4 rather than base e, because in that form it says
something a reader can hold on to: **every ten points of improvement
multiplies the odds by four.** The score's odds are `score / (1000 − score)`;
at 0 % they are 1:1 and the score is 500, at +10 % they are 4:1 and it is 800,
at −10 % they are 1:4 and it is 200. One constant, retunable without any of
the required properties changing.

The approved anchor table asks for −20 % → 0 **and** +20 % → 950. Those cannot
both hold. Symmetry about 500 requires that if +20 scores 950 then −20 scores
50; and an asymptotically bounded curve cannot reach exactly 0 at a finite
input at all — a function that hits 0 at −20 % either stops being monotonic
below it or clips, and clipping would make every collapse worse than −20 %
indistinguishable. The approved priority order puts `score(0) = 500`,
monotonicity, symmetry and diminishing returns above closeness to the table,
so the two ±20 % anchors are the ones that give:

```
  change    approved    curve      
   −20 %          0      58.82     forced by symmetry and the asymptote
   −10 %        200     200.00     exact
    −5 %        330     333.33     +3.33
     0 %        500     500.00     exact
    +5 %        670     666.67     −3.33
   +10 %        800     800.00     exact
   +20 %        950     941.18     −8.82
```

There is no cap on the input: a beginner tripling their best set is +200 % and
scores 999.999. Large gains keep helping, and keep helping less.

**The two windows are mapped and then averaged, never averaged and then
mapped.** Running a non-linear curve over a blended rate would lose exactly
what the two windows exist to keep apart: a user who has improved 20 % over
the year and slipped 20 % in the last two months is not the same as one who
has done nothing. There is a test that proves the code takes the first road.

## D100 — Year-to-date means this year, not since you started

`gymPerformanceOverSpan` anchors each exercise to its first-ever recorded day,
which HANDOVER already listed as debt: a lifetime figure measured from where
the user began keeps reporting a beginner's first month for ever.

The two rating windows do not use it. Each takes the exercise's first and last
recorded day **inside the window** — 60 rolling days for the trend, January
the first for year-to-date — and requires two observations there before it
says anything. One comparison per exercise per window, so training something
often adds evidence and never weight.

The lifetime variant stays, because the Progress screen's "overall" figure is
a different question and answers it correctly.

## D101 — The performance curve is a shared contract, and its anchors are illustrative

*Confirmed at the Phase 5 review, before Running becomes its second caller.*

D99 chose the curve and recorded why the approved anchor table could not be
satisfied as written. This states the resulting rule as a **durable,
cross-domain contract**, because the curve is about to be reused and the
question "may I refit it to hit 950 at +20 %?" must have a permanent answer.

**Authoritative, in this order, and not negotiable per domain:**

1. `score(0 %) = 500` — exactly.
2. Monotonic and continuous over the whole real line, with no branch on sign
   that changes the value.
3. **Symmetric about 500**: `score(−x) = 1000 − score(x)`, exactly.
4. Diminishing marginal reward as `|x|` grows.
5. Bounded to 0–1000, asymptotically, with no cap on the input.

**Illustrative, and not to be fitted against:** the ±20 % anchors. The
approved table's −20 % → 0 and +20 % → 950 cannot coexist with rule 3 (which
demands 50/950) or with rule 5 (an asymptote reaches 0 at no finite input).
The reference values the curve actually produces are:

```
  −20 %   58.8      0 %   500.0     +20 %   941.2
  −10 %  200.0     +5 %   666.7
   −5 %  333.3    +10 %   800.0
```

`score(x) = 1000 / (1 + 4^(−x/10))` satisfies every authoritative rule and
meets 0 % and ±10 % exactly; ±5 % lands within 3.4 points of the illustration.

**Do not silently refit the curve** to close the ±20 % gap. Any function that
does so breaks symmetry, monotonicity or boundedness, and those are the
properties the score's meaning rests on. The one tunable is
`GYM_RATING.CURVE_ODDS_PER_DECADE`; changing it moves every anchor together
and preserves all five rules, which is the only kind of retuning that is safe.

The curve lives in `core/gym/score.ts` today. When Running becomes a real
second caller it should move to `core/scoring/` unchanged — a move, not a
reimplementation, and not two copies that can drift.

## D102 — Running performance is pace at a comparable measured distance

A runner is rewarded for **getting faster over runs that are genuinely
alike**. Not for running further, not for running longer, and never through a
composite that mixes the two.

An observation qualifies only with a **measured** distance of at least 3 km
and a positive duration. Distance is what the watch recorded, never a target
the user declared — a declared "5 k" that was actually 5.4 km would put two
different efforts under one label and quietly compare them.

```
  ratio = (distanceCurrent × durationBaseline)
        / (durationCurrent × distanceBaseline)
```

Above 1 is faster and therefore positive. Both products are integers, so two
identical runs give exactly 1, and a longer duration alone can never read as
improvement because distance sits in the numerator beside it.

Everything else about a run stays valid without qualifying. **A run saves with
no distance and no duration at all** and counts in full towards the weekly
target; logging has to stay one tap, and taxing it would cost more honest data
than the performance figure is worth. Missing fields are never fabricated to
make a run scorable, which is why every converted RC2 run is attendance-only
for ever: RC2 recorded no distance, and inventing one would be inventing a
performance.

Two consequences the product accepts deliberately:

- **Running further at the same pace is exactly neutral.** It is not an
  improvement under a metric that measures speed, and pretending otherwise
  would make the number mean two things.
- **A nearby-but-not-identical distance is not perfectly effort-equivalent.**
  Inside the allowed comparability range a small distance-related bias can
  remain. It is left uncorrected: every correction for it is a
  population-derived model, which this app does not use anywhere.

## D103 — A Running distance identity is a fixed multiplicative band

Two runs may be compared when `max/min ≤ 1.10`, symmetric and inclusive at the
boundary, evaluated in integer metres so the edge is exact rather than a
rounding artefact.

That relation is symmetric but **not transitive** — 5.0 and 5.4 km compare,
5.4 and 5.8 compare, 5.0 and 5.8 do not — so it cannot group anything by
itself. Grouping is a fixed, half-open multiplicative band:

```
  band(d) = floor( ln(d / ANCHOR) / ln(WIDTH) )
  ANCHOR = 972.42 m      WIDTH = 1.10
```

**A band depends on nothing but the run's own distance.** That is the whole
point, and it was arrived at by discarding three alternatives that each let an
unrelated run rewrite history:

- *Anchoring a group at its lowest member.* Adding a 4 900 m run to an
  existing 5 000/5 500 pair moved the anchor, evicted the 5 500 run and cost
  it its baseline. A run logged in January stopped counting because of one
  logged in March.
- *Connected components of the comparability relation.* Chains 5.0 km to
  6.2 km through the runs between them, then compares two runs 24 % apart —
  which the rule forbids outright.
- *A band wider than the comparability ratio, choosing the best pair inside.*
  A 5.4 km history and a 6.4 km history share such a band while being 18.5 %
  apart, so one of two legitimate histories is discarded — and which one
  survives flips with their calendar spans, so extending the losing history
  changes nothing.

Because a band spans `[a, 1.10a)`, **same band implies comparable** by
construction rather than by a check, and the baseline/current pair needs no
selection heuristic: earliest date against latest, exactly as Gym does. Needing
anything cleverer would have been evidence the identity was too wide.

`ANCHOR` is the minimax grid offset over 3 km, 5 km, 10 km, 15 km, the half
marathon and the marathon — every one sits at least 18 % of a band (±1.73 % of
distance) from a boundary. The obvious round anchors are far worse: 3 000
places 3 km *exactly* on a boundary, 1 000 does the same to the half marathon.

**Both constants are part of the scoring-model contract.** They define what a
stored run's identity *is*; changing either would silently repartition every
user's history, so a change is a new scoring era and must say so through the
snapshot marker. Do not re-tune them.

### The accepted split

A comparable pair can still straddle a boundary — 5 000 and 5 500 m are
exactly 10 % apart and land either side of one. A repeated route whose
measured distance wanders across a boundary becomes two identities, each
carrying equal weight, so that route is counted twice.

Both are accepted, and **no attempt is made to detect that two adjacent bands
probably mean the same route**. Doing so would make identity depend on the
surrounding observations, which is exactly the reinterpretation the fixed grid
exists to prevent. The product preference is explicit: a deterministic,
historically stable identity with a small weighting artefact beats a history
that rewrites itself.

## D104 — Running window evidence, and the aggregation Gym already uses

Inside each window independently:

1. keep the qualifying runs of that band;
2. collapse a date to its **fastest** run, the way an exercise-day collapses
   to its best set;
3. require **two distinct dates**, else the identity has no baseline and
   leaves the denominator — it is not a zero;
4. baseline is the earliest date, current the latest;
5. **one ratio per identity**, however many runs built it.

Then, and this is the part that had to match Gym exactly:

```
  identity ratios
    → equal-weighted mean                    ← ONE ratio for the window
      → percentage change → shared curve     ← mapped ONCE per window
        → Trend score, YTD score → 50/50
```

Frequency is evidence, never weight: twenty 5 km runs and two 10 km runs each
contribute exactly one ratio to the mean.

**Ratios are averaged before the curve, not after.** An earlier proposal had
Running map each identity and average the scores; it was withdrawn. Gym
averages ratios within a window and maps once, the two orders differ
materially at wide spreads, and two training domains disagreeing about the
shape of their own pipeline would be a defect waiting to be found by a user.
Gym was not changed.

Trend is a rolling 60 days and year-to-date starts on January the first, each
computed over its own range so neither can borrow the other's baseline. Both
available blends 50/50; one available is used alone; neither available means
performance is unavailable and the target is attendance by itself.

## D105 — Shared scoring is a move, not a second copy

Running became the second real caller of the model Gym established, so the
parts both use moved out of `core/gym/` into `core/scoring/`: the performance
curve, attendance, the two-window blend, the 40/60 target, the movement
factor, Maintenance, the rating fold, the Endurance Phase and abstinence
decay. `GYM_RATING` became `TRAINING_RATING` for the same reason.

It is a move rather than an extraction of something new — the test suite that
pinned Gym's behaviour ran unchanged across it — and it stops at what two
callers actually share. What stays domain-specific is the *evidence*: Gym's
best set per exercise, Running's pace per distance identity. Each reduces to a
percentage change per window, and from that point the two domains are scored
by identical code.

No generic framework was built for domains that do not exist yet. Food has no
scoring engine and gains nothing here.

## D106 — Food is ranked on the adherence the user entered, not on what they ate

Phase 6 had to give Food a rank while the nutrition-target decision (Gate 2)
stayed open. Those two facts are usually taken to be in tension, and they are
not: what a person's calorie and macro targets ought to be is undecided, but
whether their day went the way they intended is something only they can say
and something they can say without any model at all.

So Food's evidence is **one number per day, chosen by the user, on the 1–10
scale the rest of the app already uses**. That number is stored verbatim
(`FoodDayRecord.adherence`); the percentage, the day score, the rating and the
rank are derived from it on every replay, like everything else.

Two consequences worth stating.

**No target was invented.** There is no calorie figure, no macro split, no
basal-rate estimate and no weight-goal model anywhere in the scoring path — a
number chosen here to make the arithmetic work would be indistinguishable
afterwards from one that had actually been decided, and Gate 2 would be closed
by accident. `core/food/adherence.ts` says so where the code is.

**Entries are shown and never scored.** The app records what was eaten and
totals it, because a log is useful in itself, but nothing about kcal or macros
reaches the score. The Food card says this in words rather than leaving the
juxtaposition to imply the opposite.

Reusing the 1–10 scale is not a shortcut. A user who has learned what "7"
means from a Wellbeing question has learned what it means here; the bands, the
colours and the words are the same, and a second scale with its own arithmetic
would be a second thing to learn and a second thing to get wrong.

*Since D139 Food has left the product. D106–D109 describe how its days replay; nothing writes a Food day any more (D140).*

## D107 — Food is scored by the rules that already existed, and gets no rules of its own

Food is a daily domain with one due item, so it is scored by the day-score
rules unchanged:

- A rated day scores `adherence × 10`, the same mapping a scale answer uses.
- An unrated day inside the edit window leaves the day **open** — it costs
  nothing and can still be answered, exactly as an unanswered Wellbeing
  question does.
- An unrated day that has closed is a **miss for history** (score 0) and
  **no data for the rating** (`recorded` is null). That is the existing
  two-numbers rule (D35), not a Food variant of it.
- A day before Food was switched on has no food entry at all. Absence is not
  failure, and enabling Food in June cannot fill the spring with misses.

Its rating is then the shared fold over day states — the same one Wellbeing
has had since RC2 — and its ledger, ladder position, rank and Boss
contribution are the ordinary ones. **Food is not a training domain**: it has
no attendance, no 40/60 target, no performance curve, no Endurance Phase and
no abstinence decay. Those belong to Gym and Running because those domains
have sessions and comparable observations; Food has neither.

This is deliberately not a decision *about* Food decay. **D72 remains open**
and `DECAY_MODEL_APPROVED` is still `false`. Giving Food a decay rule
inferred from Gym or Running would close a gate nobody opened, and the shape
of the two mechanisms is not even the same — a training domain decays after
seven days with no session, and Food has no sessions to be without.

> **Status note (D113).** The gate has since been closed, and Food does
> participate in the **general** cooling-off model — which is what the
> paragraph above says it is not being given: the *training* model. The
> sentence still stands as written. What changed is D72's status, not Food's
> exemption from Gym's and Running's rule.

**Food does not add to the day-level `dueItems`/`answeredItems`.** Those
weight the legacy fold by how much of the *check-in* was reported and drive
the Wellbeing check-in streak; Gym and Running do not contribute to them
either. The consequence, stated plainly rather than papered over: a rated
Food day earns XP in Food's own ledger but does not move the single lifetime
XP figure the Boss shows. What a rated day should be worth against a gym
session is a product decision, and Phase 6 did not make it.

*Historical since D139: this is how a Food-era day replays.*

## D108 — Food's setup is a sentence, because that is all adherence needs

"How closely did today match what you set out to do?" needs the user to have
set out to do something. It does not need a computed target.

So Food's whole setup is one optional free-text line — `focus` in
`FoodDomainSettings`, carried in the config snapshot like every other domain
setting, so the intention a past day was rated against stays readable as what
it was on that day. Food scores identically with it empty.

This is the smallest thing that makes the daily question answerable, and it is
the only thing that could be built without pre-empting Gate 2. A profile form
(age, sex, height, activity, goal weight) would have been building the *input*
to the undecided model, which is the same commitment in a different order.

*Historical since D139: the sentence is kept on the record (D140) and shown nowhere.*

## D109 — Version 5 adds a store and invents nothing

The `foodDays` store is created empty and declares no per-record transform.
A device that had Food switched on before there was anything to rate with
comes out with no ratings for those days — which is what actually happened.
Food contributed nothing to the Boss then, and that absence is the record of
it.

The tempting alternative was to derive a rating for those days from the food
entries already stored. That would put a number in someone's history that they
never entered, which is the exact failure "store what happened" exists to
prevent, and it would be indistinguishable afterwards from a rating they had
given.

`BACKUP_FORMAT_VERSION` moves 2 → 3 for the same reason it moved 1 → 2: a new
collection in the envelope. The ratings are the one piece of Food data that
cannot be recomputed from anything else, so a backup without them would lose
history outright. Older files still import — every collection a later version
introduced reads as empty when absent.

*The store stays after D139, with its collection in the backup (D140).*

## D110 — Boss contribution is normalized domain performance, never event count

*Product-owner decision, closing the Food/Boss question Phase 6 left open.*

Every active scored domain may contribute to the Boss. Food must not become a
permanent exception with a rank of its own but no route into global progress.
It must also not contribute through fixed per-event XP: Food is a
high-frequency daily domain and Gym and Running are lower-frequency activity
domains, so "1 rating = X, 1 session = Y" would make the Boss depend on how
often a domain is logged and would need an arbitrary cross-domain exchange
rate nobody can justify.

**The rule: Boss contribution is based on normalized domain performance, not
raw event count.**

### The architecture already expresses this, and that is the finding

Nothing had to be built. The three properties D110 requires are already how
the Boss works, and they are now pinned by tests rather than left as
incidental:

1. **The Boss averages ladder positions, not events.** `bossSeries` moves the
   Boss by the weighted *movement* of each domain's position on the shared
   0–8 ladder (`ratingToProgress`). A domain's position is its 0–1000 rating
   mapped onto the ladder — a normalized figure — and the Boss never sees a
   session, a run, a rating entry or a food row.

2. **Event count is normalized away before it gets there.** A weekly quota
   scores `min(100, sessions / target × 100)` and attendance scores
   `min(1, sessions / quota) × RATING.MAX`, so training beyond the target buys
   nothing. Food has exactly one due item per day, so logging fifteen meals
   and logging one produce the same day score. Two domains performing equally
   well against their own expectations contribute equally, whatever it took.

3. **XP is not the Boss path and never was.** Lifetime XP answers "how much
   have I done"; it is computed in `core/scoring/xp.ts`, and neither
   `core/rating` nor `core/ranks` nor `core/boss` reads it. The Boss's rank
   comes from `bossSeries` alone. So the Phase 6 question — what a rated Food
   day is worth in XP — was never a question about Boss contribution, and the
   answer is that no such constant is needed.

**No Food-specific XP constant, calorie multiplier, macro multiplier, streak
bonus or attendance-style rule was introduced.** Food reaches the Boss through
the same normalized path as every other domain.

### What is preserved for later

The long-term intent — a prominent global Boss, contributions from active
domains and subdomains, user-configurable relative weights, and no domain
dominating through logging frequency — is compatible with what exists.
Per-domain weights are already user-configurable (`BossWeights`,
`setBossWeights`), already normalized over the enabled domains, already
floored so nothing is weighted out of existence, and already forward-only via
the config snapshot.

**Subdomains do not exist yet and were not speculatively built.** The
requirement they impose on this code is recorded here instead: whatever
aggregates a subdomain must produce a ladder position, so that the Boss keeps
averaging normalized performance and a subdomain cannot smuggle event
frequency in through a side door.

## D111 — One unanswered daily domain currently holds the whole day open

*Recorded as a known property with a future direction, not as a defect and not
as a change.*

A day is `open` while anything due on it can still be answered, and `open`
means open for every domain — so an unrated Food day inside the edit window
postpones Gym's and Running's day too. Phase 6 found this and it is the
existing mechanism working: it is what an unanswered Wellbeing question has
always done.

What was verified, and what keeps it safe:

- closed historical days are unaffected — every day outside the edit window is
  bit-identical with and without the extra domain;
- an unanswered domain never creates a negative score;
- it only postpones closure while the day is still editable;
- once the day is rated, or once it closes, the difference resolves.

**The behaviour is deliberately unchanged.** It is nonetheless worth
reconsidering as the number of daily domains grows: with one daily domain the
postponement is invisible, and with several the odds that *something* is
unanswered rise until the day is routinely held open for domains that have
nothing outstanding. A later design may want domain-independent closure —
each domain's day closing on its own obligations — which would be a change to
`DayStatus` and to `domainDayStates`, not a patch.

This is a future architecture and UX consideration. It is not permission to
change the mechanism now, and it must not be redesigned as cleanup.

*Since D139 only Mind is a daily domain from the update day on. A Food-era day still replays under this rule — which is the cost D141 records for the update day.*

## D112 — The legacy-Sport question is offered in Areas, never imposed

*Phase 7. The conversion itself was decided in D71 and built in phase 2; this
records only where and how it is asked, which was the missing half.*

`core/migration/legacySport.ts` and `legacySportService.ts` were complete,
documented and covered by 18 tests since phase 2 — and **nothing called
them**. Every migrated RC2 user's `legacySportMigration` stayed `pending` for
ever, so the three branches were unreachable and the sessions stayed in a
domain the product no longer offers. The engine was right; it had no door.

### Where the question lives

**In Areas, inside the card that already explains the retired domain.** That
card is where somebody goes to ask "where did my old training go?", so the
question and its answer belong in the same place. The choice is a radio group
of three, each option stating what it *does* rather than only what it is
called, with a confirm underneath.

**On Today, a pointer and nothing more.** The retired log already appears
there showing a week with no way to log into it, which is exactly where the
question occurs to someone — so the card carries one line that navigates to
Areas. It cannot apply anything.

### Why it is not a blocking step

The engine's own rule is that no branch runs by itself: no default, no
timeout, no "most likely" guess. A gate on startup would contradict that in
spirit even while obeying it in code — it would coerce an answer from a user
who has not decided, to a question that cannot be un-answered. So the
question is *offered*: scrolling past it costs nothing, the app stays fully
usable, and it is asked again next time. That property is now verified rather
than asserted — reloading, revisiting and wandering the app leave
`legacySportMigration` at `pending` and both training logs empty.

### Why this one is confirmed rather than saved on tap

Every other selection in this app is one calendar day and reversible inside
the edit window. This one writes a year of sessions into a different log,
retires a domain from today, and is asked once. A second, deliberate action is
proportionate to that, and the confirm stays unavailable until a branch is
chosen so there is nothing to confirm by accident.

### What the copy promises, and why it is safe to promise

That the rank, the history and every week already lived stay exactly as they
are, and that nothing is deleted. Both are true in all three branches for
reasons that predate this phase — the replay reads each day against the
snapshot in force on it, and the conversion copies rather than moves — and
both were already pinned by `legacySport.test.ts`. The interface says out loud
what the tests already guaranteed.

**No product decision was made here.** The three branches, what each carries,
the inherited weekly target, the `legacyCarryOver` marker and the refusal to
invent distance or pace are all D71, unchanged.

## D113 — The general cooling-off formula is RC2's, ratified unchanged (closes D72)

*Product-owner decision. `DECAY_MODEL_APPROVED` is now `true`.*

The general inactivity formula is RC2's, approved exactly as it stands:

| Consecutive inactive days | Cost |
|---|---|
| 1–2 | nothing (`GRACE_DAYS = 2`) |
| 3–7 | 1.5 rating points each |
| 8 onwards | 3 rating points each |

and **one episode can never cost more than 60 points in total**. No constant
changed. No proportional or half-life model. Approving D72 was a decision, not
a change: not one rating that was correct at the accepted baseline moved, and
that is asserted rather than hoped — see "the numbers" below.

### Scope: one model per domain-and-era segment

The general formula governs any segment that has **no approved
domain-specific decay model of its own**:

| Segment | Model |
|---|---|
| Wellbeing | general cooling-off |
| Food | general cooling-off |
| Gym, `attendancePerformance` era | Gym abstinence only (D96) |
| Running, `attendancePerformance` era | Running abstinence only (D96) |
| Gym / Running, pre-model eras | whatever was in force on those days — the general formula |
| the legacy undivided fold | its own historical semantics, unchanged |

**No day may ever be charged by both.** That is D96 and it stays
authoritative. It holds by construction rather than by a guard: a day scored
under the performance model is folded by `computeTrainingRating`, which never
reaches the general model at all.

Food therefore *does* participate in general cooling-off. This is not the
Gym/Running training-decay model that D107 forbids it — that rule decays a
fraction of rank progress in weekly blocks after seven days with no saved
*session*, and Food has no sessions. The general model removes fixed points a
day from any daily domain that goes quiet, which is what Wellbeing has always
done and what "absence is not failure" has always meant: silence is decayed
gently, never scored as a zero.

### The architectural half: the contract is now the implementation

D72 could not honestly be closed by flipping a flag, because **the flag
governed dead code**. From phase 1 to phase 7 `core/decay` was a contract
nobody called, and the decay that actually ran was a second, inline copy of
the same schedule inside `computeRating`. Two implementations of one rule is
the same defect as a cached score: they can disagree, and then neither can be
trusted.

So the schedule moved into `core/decay`, which now owns the grace period, both
rates, the episode cap and the model selection; `core/rating` re-exports
`decayForDay` from there rather than holding a copy, and `computeRating`
reaches its decay figure only through `activeDecayModel()`. There is one
function object, and a test asserts identity rather than agreement — equal
outputs would not catch a re-introduced duplicate.

`computeRating` gained an optional `domain`, passed by the callers that know
one. The approved formula does not read it; it exists so that a per-domain
formula would be a change to `perDay` rather than to every caller.

### The numbers

Before and after the refactor, a 64 KB fingerprint of 2691 values — five pure
folds covering grace, cap, broken episodes, mixed statuses and partial days;
both RC2 fixtures replayed to their full Boss, legacy and per-domain ledgers;
and a live four-domain profile taken through five weeks of silence — is
**byte-identical**, same MD5, zero mismatches.

### What this decision does **not** touch

- **Rest-day suspension semantics remain unresolved**, separately. Nothing
  writes a `RestDayRecord`, `DayState` does not carry one, and
  `RestDayRecord.domainType` being `gym | running` does **not** authorise
  changing the approved abstinence definition. Abstinence remains consecutive
  calendar days with zero saved sessions; a declared rest day must not start
  interrupting that sequence until a decision says so.
- **Pause-period suspension and its XP claim remain unresolved**, separately.
  The comment on `PausePeriodRecord` saying "XP does not accrue" is an
  unimplemented note, not a rule.

Both flags stay in `DecayDay` and are honoured there, and `computeRating`
passes `false` for both — which reproduces today's behaviour exactly. They are
kept rather than removed so that resolving those questions is wiring an input,
not reopening this contract, and so that neither is answered by a type
refactor.

## D114 — The D42/D43 citations in the decay code are iteration-plan numbers *(refined by D117)*

Verified during the D72 inspection and recorded so the next reader does not
follow them.

`core/decay/index.ts` and D72 cited "rest days (D42)" and "pause periods
(D43)"; `RestDayRecord` and `PausePeriodRecord` in `core/model/index.ts` carry
the same citations. Those are **`docs/iteration-2-plan.md` numbers**. In this
log, D42 is "The service worker never applies an update on its own" and D43 is
"Storage failures say which failure they are".

The two numbering schemes were never reconciled, and the collision is silent:
following the citation lands on a real decision about something else. No
replacement semantics are invented here — what rest days and pauses should do
is still undecided (D113). This entry records only that the references are
stale, so that a future decision names them properly instead of inheriting a
wrong pointer.

## D115 — Rest Days are deprecated as a product concept

`RestDayRecord` was never shipped, never reachable and never approved. The
store arrived with schema v2 in iteration-2 phase 1; RC2 — the only build ever
deployed — is schema v1 and both fixtures confirm it. No writer, no reader, no
screen and no string has ever existed for it, and no decision in this log
defines one.

**The later architecture removed its job.** Rest days were designed when the
only decay was the general per-day one, which charges from day 3, so a
declared recovery day had an obvious purpose. Since phase 4.1, Gym and Running
decay only after **seven consecutive days with no saved session**, and D37
already treats a rest day inside a trained week as attendance rather than
absence. Ordinary recovery is therefore free without declaring anything, and
the only remaining effect a rest day could have is on absence the model has
already judged real — a self-declared, unfalsifiable exemption. Seven days
each marked as rest would make training decay unreachable for ever.

`RestDayRecord.domainType` is `'gym' | 'running'`, so it could never have
covered Wellbeing or Food either. Whatever a rest day was for, a pause covers
it better and generically.

**Deprecation, not deletion.** The store, the repository, the type and the
backup collection stay exactly as they are: removing them is provably safe —
no writer has ever existed — but it is a `BACKUP_FORMAT_VERSION` change for no
gain, and a later schema cleanup can do it deliberately. What ends is the
product concept: no UI, no writer, no place in the roadmap, and nothing in any
flow creates one. A test asserts that no new flow does.

The dormant `restDay` flag stays in `DecayDay` and is still honoured there.
Nothing populates it, and this decision is why nothing will.

## D116 — A Pause Period suspends inactivity penalties, and only those

*Product-owner decision. Pause periods are now an active feature.*

A pause is a temporary, user-declared suspension of **inactivity penalties**
for a holiday, an illness, an injury, or any stretch where keeping the app's
ordinary rhythm is unreasonable. It is not a scoring freeze and not a way of
deleting history.

### What it suspends

Every inactivity mechanism, across every active domain:

| Segment | What stops |
|---|---|
| Wellbeing, Food, legacy and pre-model eras | the D113 general cooling-off charge |
| Gym, Running (performance era) | the abstinence inactivity progression |

This is an **exception layer around** inactivity progression. It does not
change the approved decay formulas: D113's schedule and the Gym/Running
abstinence arithmetic in `abstinence.ts` are untouched, and outside a pause
the training definition — consecutive calendar days with zero saved sessions —
is exactly what it was.

### It freezes the clock; it does not reset it

A paused day adds no day to the inactivity count, adds no decay, and **does
not clear the episode**. Five silent days, a fortnight paused, one more silent
day: that day is the sixth of the episode. `consecutiveInactiveDays` and
`episodeSoFar` both survive the pause untouched. Otherwise a single paused day
would be a reset button held just short of every threshold.

### What still works

Everything. Logging is never blocked, and a day logged inside a pause is
stored, scored, rated, and earns XP exactly as it would outside one. A pause
protects against what the user *did not* do — never against what they did.

### Streaks, XP and the Boss

- **Streaks break.** A pause invents no activity, so it bridges no streak: a
  thirty-day run, a fortnight paused with nothing done, and the first
  qualifying day afterwards is day one.
- **XP is untouched.** There is no withholding mechanism and none was built.
  The `PausePeriodRecord` comment saying "XP does not accrue" was unsupported
  and is superseded by this decision. XP stays monotone.
- **The Boss has no pause rule.** It inherits, as D110 requires: if a domain
  loses nothing, the Boss inherits no loss.

### Bounded, and prospective only

Start and end are both required, `end >= start`, at most **28 days**, and no
two pauses may overlap. There is deliberately no quota, no annual allowance
and no cooldown — one limit, stated plainly. The schema still permits
`to: null` so an older file reads back, but **no product flow creates an
open-ended pause**: that would be an indefinite rating freeze, and a pause is
for a holiday.

A pause may never rewrite a lived day. The earliest permitted start is today;
a pause that has not begun may be edited or deleted; one that has begun is
immutable except that it may be **ended early, from today or later**. It can
never be moved backwards, created retroactively, or shortened in a way that
reclassifies a day already lived. A user cannot watch decay happen and then
backdate a pause to undo it.

### The defect this decision had to survive

Suppressing only the decay made a pause **strictly worse than no pause**. The
abstinence branch is rank-floored; the ordinary attendance target is not. So a
paused training week of zero attendance dragged the rating towards the bottom
while an unpaused one stopped at the rank floor — measured at 899 → 98 paused
against 899 → 560 unpaused.

The fix is not to credit attendance, which would fabricate activity. It is to
**decline to score a paused week nobody trained in at all** — the same "no
data" the app already gives a day before a domain was enabled, and the same
treatment Wellbeing and Food get for a paused silent day. Session counts, the
met flag and every screen reading them are untouched: nothing is fabricated,
the day is simply not charged. A week the user did train in scores normally.

## D117 — The D42/D43 references are dangling, not iteration-plan numbers

*Refines D114, which was close but not precise.*

D114 recorded that the "rest days (D42)" and "pause periods (D43)" citations
in the decay code and the model were `iteration-2-plan.md` numbers. Checked
again during the rest-day inspection: **the plan cites them too and defines
neither.** No file in this repository, and no file in its entire git history,
defines a D42 or D43 meaning rest days or pause periods. The original brief
(`.github/Claude I6 backup request`, 357 lines; out of the tree since the
tidy-up of WP3, D157, and still in the history) does not mention either
concept at all.

They are **dangling references to a document that has never been here**. In
this log D42 is the service-worker rule and D43 is storage-failure reasons, so
following the citation lands on a real decision about something else — which
is worse than a broken link.

The citations on `RestDayRecord` and `PausePeriodRecord` are corrected in
place to name the decisions that actually govern them (D115, D116). No
replacement semantics were invented from them: what rest days and pauses do is
decided in D115 and D116 on their own merits, not reconstructed from a
reference nobody can read.

## D118 — A pause may raise the training rating, never lower it (closes the pause/activity case)

Phase 8 stopped a pause from *charging* for absence. The release pass found
the other half, by measurement: it was still punishing people for turning up.

Over a 28-day pause from a settled 899.58 Gym rating:

| During the pause | Rating after |
|---|---|
| logged nothing | 899.58 |
| logged **one** session a week | **520.91** |
| logged the full target | 936.10 |

Honest partial effort cost 378 points and a rank, while doing nothing cost
zero. That is D35's rule — *reporting must never cost more than silence* —
failing inside the pause feature, and it is exactly the incentive this app
exists to avoid.

The cause is not a bug in the attendance model. A week with one session of
two genuinely *is* 50 % attendance. But attendance is a **measure of the
absence a pause exists to excuse**, so charging it during a declared pause is
the very penalty being suspended.

**The rule: on a paused day the training target may raise the rating and may
not lower it.** One line, the same shape the Maintenance rule already uses, so
no new mechanism. It is deliberately one-sided — train well through a pause
and the rating still climbs, because a pause protects against what was not
done and never against what was.

Wellbeing and Food get no such floor, and must not: there a low day is a
**reported result**, not a measure of absence, and forgiving it would be
forgiving something the user actually told us.

Nothing else moves. No attendance is credited, no session invented, the week's
counts and `met` flag are untouched, streaks break as normal, XP stays
monotone, replay stays deterministic, and every history with no pause in it is
byte-identical.

## D119 — The Today status counts every daily obligation (closes D111)

D111 recorded that one unanswered daily domain holds the whole day open, and
left it deliberately unchanged. The release pass looked at what a user
actually sees, and found the harm was not the postponement — it was the app
contradicting itself.

With Wellbeing and Food both on, answering every question while leaving Food
unrated showed **"Für heute erledigt"** — *done for today* — while Food sat
unrated below it and the day was being held open precisely because of it. The
app said finished, then quietly postponed.

The header now counts every **daily** obligation: Wellbeing's questions plus
Food's one rating. The same case now reads "2 von 3 beantwortet", which is
true, and names what is left.

A weekly quota is deliberately not counted. It is not due today; it is due
this week, and the training cards say so themselves.

**The open-day mechanism itself is unchanged.** No day closes earlier, nothing
is fabricated, no score moves, and the replay is untouched — this is a
statement about what the interface says, not about what the app counts. The
underlying property D111 describes stands, and so does its note that
domain-independent closure deserves revisiting as daily domains multiply.

*Since D141 the daily obligations are Mind's questions alone.*

## D120 — Nutrition targets stay out of V1, deliberately

Gate 2 is closed for V1 by deciding **not** to build it.

Food is already a coherent, finished feature: the user writes what they are
aiming at in their own words, rates each day 1–10 against it, and logs what
they ate for their own reference. That loop is complete, understandable,
editable, replay-safe and consistent with the rest of Momentum. Nothing in it
is waiting on a target.

Adding a calorie or macro target now would mean inventing the exact model D106
reserved, to close a gap the feature does not have. The reserved decision
stays reserved, and if targets ever arrive they arrive as something new the
user can be measured against — the entered 1–10 stays what it always was, and
no stored value needs rewriting.

*Since D139 Food has left the product, so there is no Food feature for a target to belong to.*

## D121 — Tombstones are post-V1, not a release blocker

Checked during the release pass: `tombstonesRepository` is dead code, nothing
writes an unlock, no screen renders one, and no rating or rank reads one. The
"earned / locked" wording on the Rank screen is the **rank ladder**, a
different thing.

Tombstones are therefore invisible to a V1 user and cannot block the release.
The benchmark values remain an open product decision, and the boundary D95
draws — domain ranks measure you against your own history, Tombstones against
an absolute benchmark — still holds for whenever they are built.

## D122 — The dormant restDays collection stays, and the deploy branch was the real release blocker

Two release-hygiene findings, recorded so neither is rediscovered.

**`restDays` stays.** Removing the collection is provably safe — no writer has
ever existed — but it is a `BACKUP_FORMAT_VERSION` change and a migration for
tidiness alone. Cleanup is subordinate to release safety (D115 already
deprecates the concept), so it stays dormant and documented.

**The deploy workflow pointed at a dead branch.** `.github/workflows/deploy.yml`
triggered on `claude/momentum-pwa-spec-j82dhm`, which stopped receiving work
after RC2. Every phase from 1 to 8 built green, tested green and **deployed
nothing**: the published site was still the RC2 bundle from `452c835`, months
of work behind the repository.

This is worse than having no deploy at all, because the pipeline reported
success the whole time — the same failure shape as `core/decay` being a
contract nobody called, and as `legacySportService` being an engine with no
door. A pipeline is only a pipeline if something is actually at the other end
of it.

## D123 — One status palette, four bands on every scale

> **Status note (D153, D154).** Two things below change with the visual
> contract: a held muscle group takes a neutral tone instead of `mixed`, and
> a group's identity colour remains only as a dot in its row. The four fills
> and their one definition stand.

**Decision.** The colours that answer "how is it going" are one palette,
defined once: `weak` #ff3b5c, `mixed` #ffd600, `good` #4cde24, `strong`
#00b85b, and `empty` for no data — the neutral grey the history grid already
used, not a fifth status. They are written in exactly one place,
`src/styles/tokens.css` (`--status-*`). CSS consumes them as `var()`;
TypeScript and WebGL read them out of the same file through
`src/styles/statusPalette.ts`, which parses the token file at module load.
`statusPalette.test.ts` walks `src/` and fails on a second literal.

**The 1–10 answer is re-banded** from five presentation bands (Schlecht,
Mässig, Okay, Gut, Sehr gut) to the same four: 1–4 weak, 5–6 mixed, 7–8
good, 9–10 strong. The 0–100 score bands keep RC2's thresholds exactly (0–40,
40–65, 65–85, 85–100) and are only named and recoloured. Both scales now
resolve to one `StatusId` and one set of labels (`status.*`: Schwach,
Wechselhaft, Gut, Stark). This is presentation only: the stored answer, its
percentage, the day scores, the ratings and every threshold in the scoring
path are untouched.

**The muscle map maps its states onto the same palette**: improved is
strong, declined is weak, unchanged is mixed, no data is empty, and
awaiting-baseline keeps the informational blue (`--sky-*`). The 3D region is
tinted with the status colour itself, so the body and the legend swatch beside
it agree; the row figure uses the status ink. Muscle identity colours are a
different system and are unchanged.

**Why the inks exist.** The four fills are signal colours and bright by
design, and bright colours do not carry text: white fails 4.5:1 on all four,
and yellow or green fail 3:1 as a graphical object on a white card or the
history track. So every status has a darker `-ink` of its own hue for text and
outlines, an `-on` colour (the primary text colour, dark on all four) for the
label inside a filled control, and a pale `-tint`. Text is darkened; the bar
never is. Legend swatches, the SVG body regions and the selected 1–10 control
are outlined in their ink. The thirty-day strips are not: there the value is
carried by height, as the heatmap has always documented, and colour only
reinforces it. contrast.test.ts checks every one of these promises.

**Superseded.** D13's five-band presentation and the `--band-*` / `--scale-*`
token families. The `bandOf()` thresholds and the scoring model they sit on
are not superseded.

*Note (WP3 Stage 6a, D145):* the one definition is the four fills,
`--status-{weak,mixed,good,strong}`, the same in both worlds. Their
companions and the empty cell are redefined in the Gym block of
`tokens.css` — still the one file — and `statusPalette.ts`, which keeps
the first declaration, hands TypeScript and the WebGL body the light set;
the body never paints the empty cell (a region with no data stays the base
grey at intensity 0).

## D124 — Abstinence decay is measured in a held tier, not in a domain rank

**Decision.** `computeTrainingRating` no longer holds a `Rank`. The interval
the abstinence schedule (D96) measures progress in is a **decay tier**
(`src/core/scoring/decayTier.ts`): an interval of the shared ladder,
identified by its position and its two bounds, held with the ladder's
demotion hysteresis. It is not user-facing, it produces no promotion or
demotion, it is never persisted, and it exists only because the decay
formula needs a stable pair of numbers.

**What the held rank was doing, characterised before it was replaced.**

- The fold tracked `heldRank` with `rankWithHysteresis()`: up the moment a
  threshold was reached, down only once the rating had fallen more than 15
  points below the held floor, and then to wherever the rating actually was.
  No sustained-days rule and no Endurance gate — so it was **already not the
  rank the user saw**, which `rankHistory()` computed separately with both.
- An episode read it exactly once, on its seventh abstinent day, and kept it
  until a session ended the episode. The decay's floor and ceiling were that
  held rank's threshold and the next one's (or the top of the scale).
- Because the held interval is sticky, an episode can begin with the rating a
  few points *below* the floor it is measured against. The progress is then
  clamped to zero and the seventh day sets the rating **to the floor** —
  695 becomes 700. A lookup on the current rating would have measured the
  same episode in the interval below and decayed it downwards instead. That
  case is in the differential fixture on purpose; it must keep behaving as
  it did.
- Replay-sensitive state: the held tier and the episode baseline, both pure
  functions of the day sequence and both recomputed on every replay.
- Endurance: decay runs only while the gate is open, but the held interval
  tracks throughout, so an episode beginning just after the gate opens is
  measured in an interval the rating cleared while it was shut. Preserved.

**Equivalence.** The tier's bounds are the ladder thresholds `RANKS` — the
same ones the Boss normalises against in `ratingToProgress()` — and the
arithmetic in `abstinence.ts` reads two numbers from it and nothing else.
One hundred and four hand-built sequences and four replayed profiles,
frozen from the previous implementation before this change, produce
identical output on every day with no rounding and no tolerance.

**What this is not.** Not a second ladder, not a domain rank under another
name, and not a change to what an absence costs. Where a tier boundary
sits, and what a block removes, are D96's numbers unchanged.

## D125 — The Boss is the only rank

**Decision.** Domain ranks are gone: no rank name, badge, progress bar,
promotion or demotion message, peak rank or lifetime XP is computed or shown
for Wellbeing, Gym, Running or Food. A domain has a **rating** on the shared
0–1000 scale, its performance figures, its history, streaks, attendance and
Endurance, and a **share** of the Boss. The Boss Rank — current, peak,
lifetime XP, progress to the next rank, rank history, hysteresis, sustained
demotion and the acknowledgement in `settings.acknowledgedRankId` — is
unchanged and is the one rank system the user sees.

**What was checked before removing.**

- Boss lifetime XP is `legacy.lifetimeXp` from `ratingService`, computed
  over every history day and every domain-week; it never read the per-domain
  totals, so those went with their (never-built) presentation.
- Boss peak rank is derived from the Boss's own series; the domain peak
  ranks fed nothing.
- `acknowledgedRankId` was introduced with RC2's single progression — which
  is the Boss's legacy era — and re-pointed to `boss.rank` in phase 1. It
  has only ever held the overall rank.
- The abstinence decay's dependency on a held rank was characterised and
  replaced first (D124), with exact equivalence, so the rating engine's
  outputs did not move: the Stage 2 baseline replays byte-identical.

**What replaced the visible surfaces.** The Rank screen's area section lists
each enabled area's rating out of 1000, its weighting share and a short bar
on the 0–1000 scale. The Gym and Running rating tiles show the rating and a
bar on that same scale, without a badge or a rank name. The Wellbeing and
Food standing tiles do the same. The Endurance and training-break copy no
longer speaks of a first rank, a promotion or rank progress: the phase is
"in progress", a break reduces "part of the progress your rating had
reached", and the floor is "a break alone never resets it entirely".

**What stays, and why.** `core/ranks` (the ladder, `rankHistory`, hysteresis)
for the Boss. `RANKS` thresholds, because `ratingToProgress()` and the decay
tier (D124) are measured against them. `promotionUnlocked` in the two
training states, as the Endurance gate's per-day answer (D94 note). The
`rankEvents` store and backup collection, untouched. The `Progression`
type's rank fields, which are RC2's undivided rank — the Boss's legacy era,
pinned by the migration tests — not a domain's. No schema version, no
migration, no destructive change: a domain rank was never stored.

## D126 — A Boss promotion is confirmed over seven eligible days

*Amended by D136 for the P8 era: a P8 day counts for a promotion, and moves
the demotion counter, only once it is settled.*

**Decision.** From the confirmation era on, the Boss reaches the next rank
only once its rating has been at or above that rank's threshold on
`RANK_PROMOTION_CONFIRMATION_DAYS` (seven) eligible evaluations in a row. A
day is eligible when its local calendar date is strictly before `today()`,
it is not paused, and the ordinary scoring produced `scored` for it. Today
never confirms — it is not final. Open, neutral and paused days are
transparent: they neither count nor reset. A scored day below the threshold
empties the count. One target at a time, the next rank only: a rating already
two thresholds up advances one rank per confirmation, and each promotion
starts the following target from nothing. The top rank has no pending state.
Demotion is untouched — same hysteresis, same sustained-days rule, same
treatment of today and of unscored points, the counter carried across the
boundary.

**The era boundary is option B, and it has two entry points.** The one
stored fact is `settings.promotionConfirmation.from`, never moved once
written. A settings record **created under this version** carries it from
the start with `from = today()`: a new user has no legacy rank to keep, the
walk opens at Rookie and confirms every rank from there, and a first day
already past a threshold shows 0/7 rather than a rank it has not held — the
day itself counts once it is past, today never does. A record that
**predates the feature** has no field, and that absence has exactly one
meaning: the ensure step on the next configuration load activates it
prospectively with `from = addDays(today(), 1)`. The activation day is then
legacy in its entirety — whatever the immediate-promotion rule awards on it,
including later that same day, is kept — and the first day the new rule
could count is the day after tomorrow. Days before `from` are walked by
`rankHistory()` verbatim; days from `from` on are walked by
`confirmedRankHistory()`, which continues from the legacy walk's own
terminal state. Existing users keep their rank, peak rank, lifetime XP and
legacy rank history to the byte (`.github/fixtures/stage4/activation.json`).
A restored backup follows the same two rules by its settings record: an old
file has no field and activates from the day after the import; a newer file
keeps the boundary it carries. Nothing infers "new user" heuristically.

**The pending state is persisted, and is not a source of truth.** The
product model asks for the unique qualifying dates to be on record, so the
settings carry `{ from, targetRankId, eligibleDates }` with the dates as a
sorted, deduplicated array and the shown count as its length. Every Boss
replay recomputes the canonical state from stored history, pauses, Boss
points, `from` and today, and writes it back only when the bytes differ.
Editing a counted day inside the edit window simply produces a different
canonical set on the next replay; nothing is patched from the edit itself.
Saving the same day twice, replaying twice and reloading twice write nothing.

**What was not done, and why.** `rankHistory()` was not changed globally —
it is now one fold over a shared step, byte-identical in output, so the
confirmation walk can run the same demotion step rather than a copy. The
`rankEvents` store stays unused: a promotion is a derived `RankChange`,
identified by target and date, and the fold cannot produce the same one
twice. No schema or backup-format version moved: the field is optional on
the settings record, which the backup validator passes through and the
importer stores whole. An old file activates a fresh prospective boundary on
the importing device; a newer file keeps the boundary it carries.

**A consequence to know.** A closed day nobody answered is a scored day with
a real result, and it is eligible. If the rating stays above the threshold
through seven such days — the general cooling-off is gentle and capped — the
promotion confirms through them. That follows from "a missed item on a
closed day is a real result" and is not special-cased.

**Interface.** "Rang bestätigen: n/7 Tage" on the Rank hero and the Today
Boss card, shown as soon as a promotion is pending — the rating has reached
the next threshold, 0/7 included, or qualifying days are on record — and not
merely because a next rank exists. The progress bar is unchanged. Once the
threshold is reached and the rank is waiting, the distance caption says
"Schwelle erreicht" rather than counting to nothing ("Noch 0 bis …" was
true and misleading); below the threshold the numeric distance stays, pending
dates or not, and the top rank keeps its own treatment (Stage 5).

**Product rule for a fresh install.** A profile created under this version
begins at Rookie and needs one separate seven-day confirmation for every
rank transition, in order. A rating already past several thresholds does
not jump to its natural rank; it confirms Challenger, then Contender, then
Elite, seven eligible days each. Pinned by `confirmation.test.ts` and the
fresh-install service test.

## D127 — The week a training domain starts in carries no target

**Decision.** In the **weekly ledger** a week's training targets are those
of the configuration snapshot in force on that week's **Monday**
(`historyService.ts`, `resolveSnapshot(snapshots, monday)`). The week in
which a training domain starts — the install week, or the week Gym or
Running is switched on — therefore has no ledger entry for that domain
whenever the start falls after the Monday: for everything the ledger
drives, the partial week is **no data**, never a met or a missed week. The
ledger stays exactly as it is.

What that means in the replay, precisely:

- **Earned nothing.** The start week earns no attendance (its days have no
  week target, so the training fold does not score them), no Endurance
  week, no session XP and no streak week.
- **Still counted as activity.** Its sessions are stored and shown; they
  start the domain's own timeline, reset the abstinence clock, and their
  sets are evidence for later performance windows.
- **Known divergence: the daily history fold.** The day-level fold resolves
  each *day's* own snapshot (`resolveSnapshot(snapshots, date)`), so the
  start week's days after the switch-on are scored against the new target:
  a Wednesday start with one session shows a Gym day score of 33 in the
  history, and with none, 0. The rating does not read those days (the
  training fold skips them), but the history does — and so does the Boss's
  participation: a domain joins the Boss's weighting from its first scored
  day with a session (`startedByDay` in `bossService.ts`), which can be a
  start-week day, with no movement until its rating moves. Whether the daily
  fold should follow the ledger is an open product question; changing it
  would be a scoring change and a new snapshot era, so it is not done here.
- **Mid-week target change.** For the same reason a target changed during a
  week is scored against Monday's target by the ledger, while Heute and the
  hub's Training card state the week against the target in force today.
- **No target, two readings.** A zero ledger target on a rating board means
  the start week while the domain is switched on, and nothing to aim at
  while it is switched off: the tile says which ("Startwoche · zählt ab
  Montag" or "Ausgeschaltet · kein Wochenziel"), never "0 von 0".

**Why it is written down now (WP3, B4).** The Gym hub read its week line
from the ledger, so a user's first session on a Wednesday showed
"0 Sessions diese Woche · Ziel erreicht": no sessions and a target of zero
from a week with no ledger entry. Heute showed "1 / 3" from the session log
against the user's own target. The two screens answered two different
questions with the same sentence. The fix is presentational: a screen that
states the week against the user's target reads it the way Heute does
(`loadTrainingWeek` in `checkInService.ts`), and a figure that belongs to
the rating — the attendance tile on the Gym and Running boards — shows the
start week as no data ("Startwoche · zählt ab Montag") instead of
"0 von 0".

**What was not done, and why.** Giving the start week the target the user
just chose would make a partial week count — one session on a Saturday
would be a missed week of three, which is exactly the "absence is a zero"
error the product refuses, and it would move every replayed fingerprint.
Prorating a target is a product decision nobody has made. The ledger
already treats the partial week as no data; this records it.

## D128 — A free workout is a draft until its first saved set

**Decision (WP3, P6).** Opening a free session writes nothing. The launcher
opens a *free draft* — no plan, nothing picked — and the workout screen
creates the day's session only when the first set is saved, through
`openSessionForDay`: a **bare** session with no `exercises` snapshot, which
renders from its sets exactly as free sessions always have. A picked
exercise arrives with the pending row, never as a stored 0×0 set, and stays
on the page — held in screen state, in the order it was picked — until the
workout is left; so does an exercise whose last set was removed. Picking an
exercise that is already on the page changes nothing.

**Overrides** HANDOVER's WP2-1 note that a free session "is created when it
is opened, and every exercise arrives with one set" (the B7 finding: opening
and leaving counted as a training).

**History stays history.** Bare sessions already stored — empty ones, and
0×0 sets — are facts of their time and keep counting for the weeks they
are in. Nothing cleans them up.

**Why a bare session rather than a snapshot.** A snapshot on a free session
would mark every exercise "Zusätzlich", blur the line between a plan and a
free workout that P7 needs, and break the model's documented invariant
(`exercises` absent on every free session). The bare session is also what
`planEquivalence.test.ts`'s manual path already writes, so the test stays
both green and a true description of the screen.

**Open.** Removing every set of a session leaves the session row, and an
empty row still counts for attendance. That was already so for a plan
session since WP2-1; whether an emptied session should go is asked at
STOP 2 rather than decided here.

## D129 — "Fertig" records `finishedAt`; a workout without it on record is finished

**Decision (WP3, P7).** `GymSessionRecord.finishedAt` has three states:

- a timestamp — "Fertig" was tapped then (a later "Fertig" overwrites it);
- `null` — the session was started in the app under P7 and not finished;
  `openSessionForDay` writes it on creation;
- **absent** — recorded before the field existed, and treated as finished.
  The absence is the era and is never backfilled — not even by "Fertig":
  tapping it on such a session (opened from Heute's list to look at it)
  leaves the field absent, since a time recorded then would be days after
  the workout (Stage 2 review).

Heute shows today's workout at the top while its session has at least one
saved set and `finishedAt === null`; the Gym hub's Training card states the
same in its own line. A plan session is stated as the share of planned
exercises with a saved set (extras excluded), each exercise once even when
the plan lists it twice, as the workout shows it; anything else as counts.
Reopening a finished session and adding a set does not make it running
again. Outside the session's week "Fertig" leaves the record as it is and
still closes the screen.

**Nothing scores it.** No replay, rating, Boss or history path reads the
field; it decides only whether to offer "continue". The golden fixtures and
`planEquivalence` are untouched by it.

## D130 — The weight unit is a display preference

**Decision (WP3, P4).** `settings.weightUnit` is `kg` or `lb`, set in
Einstellungen, and absent means kg. It is a preference like the language,
never part of a config snapshot: sets stay integer grams and weight entries
kilograms whatever it says (D84 anticipated exactly this: "pounds a later
change to one formatter rather than to the data").

There is one formatter and one parser (`core/gym/weight.ts`, bound to the
preference by `useWeights`): 1 lb = 453.59237 g, typed pounds rounded to
whole grams, pounds shown with at most one decimal, kilograms as before.

**Only a changed value is written.** Pounds are shown rounded, so
re-parsing a field the user only focused would move the stored grams
(60 000 g → 60 010 g) — a fact the rating replays. A set's field writes only
when its **value** changed — "132,3" is the 132.3 lb a 60 000 g set shows,
so typing it again is no edit (Stage 2 review: comparing text missed the
decimal comma) — and an unchanged bodyweight saves the weight in force
exactly.

**An emptied field is not zero.** Clearing a barbell set's load or a set's
reps and leaving is retyping abandoned: the stored value stays and the
field shows it again. A pending row whose load does not read as a number
("." alone) is not a set and creates no session. On a bodyweight or
assisted exercise an empty load is no added weight, as it always was. This
is the parser's own contract — `parseWeight` returns `null` so a caller can
tell an empty field from a typed zero.

The preference is written like the language: the screen follows at once,
and a write that fails puts the screen back on what is stored.

## D131 — Removing in a workout is undoable, by putting back what was removed

*Amended by D133: an undo obeys the one write rule — today and yesterday —
rather than the weekly window.*

**Decision (WP3, P5).** Removing an exercise (a worded control, unlike a
set's minus) and removing a set both offer an undo for about five seconds.
The undo puts back **the rows that were removed** — the same ids, order,
`createdAt`, muscles, roles and load type — and, in a session that owns its
structure, the snapshot line at the place it had (`restoreSet`,
`restoreExercise`). It never re-adds: new rows would mint new ids and copy
today's catalogue roles onto a set logged under older ones, which is the
backfilling CLAUDE.md forbids. An undo obeys the same weekly edit window as
the removal and says so when it is refused. An exercise added to a plan
session stays an extra, and the plan itself never changes.

Writes in the workout run one after another and none is turned away — a
weight typed while the reps are saving waits its turn — while a tapped
action keeps its double-tap guard.

**Every action decides when its turn comes, not when it is tapped**
(Stage 2 review). A tap first takes the focus from the field being typed
in, so that field's write is queued a moment before the tap's action; the
render the finger landed on is one write behind. Reading it removed a set
the same tap had saved and then restored an empty list, restored a set
without the edit its blur had saved, left an exercise on the page under a
toast saying it was gone, and put a draft line back into a draft that had
meanwhile become a session. So the removal services return what they
removed (`removeSet`, `removeExerciseFromSession` → `RemovedExercise`), the
undo restores exactly that, the branch between "stored" and "only on the
page" is taken on `sessionRef` inside the queue, and "+ Satz" copies the
set before it as stored when it runs (`repeatLastSet`, which never stores a
0×0 set). A saved set row compares a blur against what it last sent, not
against props that lag behind a queued write. An exercise's pending
row saves when the focus leaves the row, not a field: a bodyweight set is
otherwise stored without its added load. A new set's `order` follows the
highest, not the count; a set an undo put back may share an order with one
added meanwhile, and such sets sort by `createdAt`.

## D132 — One day back is an era: the window is read per day, and a marker starts it

**Decision (WP3, P8; STOP 3a answer 1).** The edit window decides what counts
as missed, so it is scoring configuration and is read from each day's own
snapshot (`core/config/closure.ts`):

- `scoring.editWindowDays` decides when a day's check-in closes. A snapshot
  without it reads as the legacy 3 — never as today's default (`editWindowOf`).
- One new optional field, `scoring.sessionWindowDays`. Present is the P8 era;
  absent is the era before it — sessions within their ISO week, a week judged
  at Sunday midnight. P8 snapshots carry `editWindowDays: 1` and
  `sessionWindowDays: 1`. Never backfilled.
- A week takes its era from the snapshot in force on its **Monday**, where its
  target already comes from (D127), or — for a profile's first week — from
  the first snapshot inside it. A P8 week stays in progress until its Sunday
  plus the session window: Monday midnight.
- The P8 snapshot is appended on the first load after the update, effective
  that day (`ensureSessionWindowEra`, run by `loadConfiguration` after the
  D126 ensure step): the snapshot in force today again with the two fields,
  and a later-dated snapshot gets the marker too. Idempotent. Appending
  lazily on the first write cannot work: the write guard refuses the backfill
  before it could append.
- **A boundary already written stays where it is, unless the clock was ahead
  when it was written.** Today before the boundary is either a clock that was
  ahead at the first load and has been put right — the era moves to today —
  or a local date that has moved back since, by a time zone or a clock set
  back, onto a day lived under the old rules — the boundary stays, and today
  waits for it. The instant the boundary was written tells them apart: a
  local date can move back, absolute time cannot. A profile set up with the
  clock ahead begins on its first day; moving it back would put days before
  its first day, and its D126 boundary, into its history (Stage 3b review).
- `ensureCurrentSnapshot` measures drift against the snapshot in force on the
  day, not the latest one, and carries the current configuration into a
  snapshot dated later — which exists only where a clock was once ahead, and
  under which no day has been lived yet.

**Why an era.** Measured at STOP 3a (`docs/design/wp3/stage3a-window.md`): one
constant moved values already shown on the update day — a check-in streak
10 → 2, XP −60 per met week for a day, master → champion for a day in a
Gym-only case — and re-pinned seven RC2 continuity values. The era moves
nothing before its boundary, which `p8UpdateDay.test.ts` pins: three profiles
and two left unanswered before the update, replayed with and without the
append, every earlier day and rank change identical, the legacy three-day
window held.

**One-time costs, accepted (answer 5).** On the update day yesterday is
read-only. A week that straddles the update cannot take its Sunday session on
the following Monday, though its check-in can be. For up to two days, days
aged two and three before the update read as open in the history while
already read-only. And in the week the update lands in, its days lived
before the update keep the week's running count they were lived under, so a
session logged later that week still lifts them, as it always did — while
its days lived under P8 follow P8 day by day: an abstinence charge carried
while the day can take a session, attendance met while the week is in
progress, an empty week no data (Stage 3b review).

*Since the review of Stage 4, a kept boundary also survives a configuration change made on the day the date moved back to: `ensureCurrentSnapshot` writes that day without the P8 fields (reproduced before the fix: a question added that day moved the era one day earlier). D139's switch-off is kept the same way.*

## D133 — One write rule: today and yesterday

**Decision (P8).** An answer, a Food rating or entry, a session, a set, a run
or a weight entry may be written for **today or yesterday, on a day of the
P8 era**; a session, set, run or weight entry also only in a week whose
Sunday can still be written — for a week that began before P8, its own ISO
week (`checkInWritable`, `sessionWritable`; the guards `assertEditable` and
`assertSessionWritable`). Every write therefore lands on a day and in a week
that are still open, and a day lived before the update is never reopened.
Older entries are read-only with the closed copy, "Dieser Tag ist
abgeschlossen."

- **A Gym session keeps the day it was logged for** (answer 9): moving one is
  refused, since its sets carry their own date. A run may move between today
  and yesterday, across a week boundary too.
- **A backfill into a day on which its domain was not enabled is refused**
  (answer 10): it would date the domain's start before the user switched it
  on and score a day nothing was asked on.
- **A past day shows what was due on it**: the domains enabled and the
  questions asked in its own snapshot, so a question added today is not
  offered for yesterday and one archived today still is — and a domain
  switched off this morning still shows yesterday, with yesterday's target,
  because the replay still charges yesterday by it. A day before the app was
  set up shows nothing.
- **An answer is the question as the day asked it**: for a past day its type
  comes from the day's snapshot, which is how the replay reads it, and a
  question that day did not ask takes no answer; the live record supplies
  only the wording. Today's answer is read as Heute shows it — the live
  record — after today's snapshot has been brought up to date, so a snapshot
  that lags behind a change is repaired by the answer, never held against it.
- **The retired Sport log takes nothing new**, whatever a snapshot says.
- **The day's snapshot decides, never today's switch**: a run for yesterday
  is accepted after Laufen was switched off this morning, and the guard on a
  session runs before an existing session of the day is handed back to be
  written into (Stage 3b review).

**Overrides** the three-day window for check-ins (§17) and the same-week rule
for sessions and runs, including the run sheet's move to any day of the week.

`closure.test.ts` pins it over both eras with the update on every weekday:
every writable day is open, every session write lands in a week in progress,
only today and yesterday are ever writable, a day before the update never is,
nothing closed reopens, and the rule is live.

## D134 — A weekly target is judged when the week is over

**Decision (STOP 3a answer 2: "A weekly target is judged when the week is
over; performance keeps moving daily").** While a P8 week is in progress and
holds at least one session, the training fold counts its attendance as met
(`sessionsInWeek = max(sessions, target)`) and the day score's weekly item
reads 100; an in-progress P8 week with no session is no data for its domain,
and the Boss gets a neutral day from it. The real count lands once the week's
Sunday can no longer be written — Tuesday 00:00 — and the week's days are
replayed with it, once. The ledger's `inProgress`, the training streak, week
XP and Endurance move at the same moment.

**Why.** Otherwise a week that already had a session entered each new day at
the running count: 572 → 548 at midnight and 636 after a legal backfill
(STOP 3a, path 4). No window rule removes that; judging the week once it is
over does.

**Consequences.** Attendance inside a partly filled week is optimistic until
Tuesday, and a week that ends short is charged in one step when it is judged,
across all its days. A week nobody trained in charges nothing until then
either. The boards' attendance tile still states the week as lived
("1 von 3") — information, not the scoring input.

`p8Reversal.test.ts` pins it: a Sunday session logged on Monday (one short, in
an empty week, beside daily domains) and a partly filled week.

## D135 — An abstinence charge waits for its day to close

**Decision.** A day that would decay — the seventh consecutive day without a
session, the fourteenth, and so on — but can still take a session (today or
yesterday of a P8 week) is **carried**: skipped by the fold, nothing decayed,
the share charged so far reported unchanged (`TrainingRatingDay.open`). Once
the day has closed the replay charges it, once. A session backfilled for that
day cancels the charge; a session on a later day ends the episode but does not
undo a day already passed.

`decayPending` marks a carried day whose closing would charge more than the
episode has charged so far. The rating state names the earliest such day of
the two that can still be carried — `{ day: 'today' | 'yesterday', days }`,
the run's length on it — and it outlives a session logged today, which ends
the run but not yesterday's charge. It is absent before P8 and whenever
nothing waits, so no state before P8 serialises differently. The share the
episode has charged is the episode's: a paused day inside it does not reset
what a carried day reports.

While it is set, the Gym and Laufen break tiles say so (answer 6), and name
the day whose session prevents it: "Abbau ausstehend – eine Session heute
verhindert ihn" or "… eine Session für gestern verhindert ihn" (Laufen: "ein
Lauf"), or "{n} % abgebaut · weiterer Abbau ausstehend" on top of a charge
already made. The detail sheet adds "Ein Tag ohne Session zählt erst, wenn er
nicht mehr nachgetragen werden kann. Trägst du für diesen Tag noch eine
Session nach, entfällt dieser Abbau." (Laufen: "ohne Lauf", "einen Lauf").
Once a session today has ended the run, the tile says "{n} Tage ohne Session
bis gestern" and the sheet no longer says that a session would end the
break.

**Why.** Charged on the seventh day itself, the decay fell at midnight and
came back after a legal backfill: 790.30 → 767.73 → 762.63 (STOP 3a, path 2).

## D136 — D126 counts settled days, for a promotion and for the demotion counter (amends D126)

**Decision (STOP 3a answers 3 and 4).** For a day of the P8 era:

- a promotion counts the day only once it is **settled**: closed, so that
  nothing about it can be written any more, and — if its week carried a
  weekly target on any day up to it — that week judged (D134). "A promotion
  must never count a day before that. A promotion that arrives later is
  better than one that disappears again."
- the demotion counter counts the day only once it is settled, too.

**Q4 said "closed"; the build counts settled days, and why.** A closed day
of a week still in progress is not final: its training domains read the week
as met or as no data until the week is judged, so a session logged later
that week — even today's — rescores every closed day before it. Counted on
closed days, a demotion visible at Monday midnight disappeared after Sunday's
session was logged (Stage 3b review, reproduced). The reasoning of answer 3
applies to a demotion exactly as to a promotion. Settledness is cumulative:
the Boss on a day is the day before's plus that day's movement, so a day
after a training domain was switched off mid-week inherits the week's
unjudged days and waits with them (`weekTargetThrough`).

Days before P8 keep D126 as written: eligible means strictly before today,
scored and unpaused, and demotion counts every point (`daySettled`;
`ConfirmationDay.settled`).

**Consequences.** A promotion arrives later — for a day with a weekly target
up to eight days after it was lived — and is dated on the day it was earned.
"Rang bestätigen: n/7 Tage" advances on settled days. A demotion lands only
on a day that can no longer be corrected.

`p8Reversal.test.ts` pins it: a low day corrected the next day resets
nothing; a seventh eligible day that is yesterday waits a day, then lands
dated on its own day; a demotion visible at a clock survives a correction of
yesterday, a session logged today and one for yesterday, beside a training
week too; a week whose training domain was switched off mid-week dates no
rank change before it is judged.

**Confirmed at STOP 3b (question 2):** settled days for the demotion counter
too, as built — "my answer 4 didn't follow from answer 3".

## D137 — An emptied workout goes; only a new set reopens a finished one; an assisted load is typed

**Decision (STOP 2 answers 1–3, and the Stage 3 reminder).**

- **A session the user empties is deleted** — the last set removed, or the
  last exercise with its sets (`removeIfEmptied`). The workout stays on
  screen, and an undo or the next saved set brings the session back **with
  the same id** and its plan lines (`reinstateSession`; `restoreSet` and
  `restoreExercise` take the removed session). Bare sessions stored before P6
  stay history (D128), which this resolves.
- **Only a new set reopens a finished workout** (`finishedAt` back to
  `null`); correcting an existing set does not.
- **An assisted exercise needs its assistance typed**; an explicit 0 is
  allowed and means no assistance. A bodyweight exercise's empty load still
  reads as no added weight (D130).
- **The Sunday→Monday draft move is gone.** A draft keeps the day it was
  opened for; when that day closes it turns read-only like any closed day.

**Known limitation.** The gym branch of `deleteSession` — the path of the Today
sheet — removes a session without its sets. No screen reaches it: a Gym row
opens the workout, never the sheet.

*The known limitation is resolved by D142: the check-in delete refuses a Gym session.*

## D138 — Heute | Gestern

**Decision (P8).** Heute shows one of the two days a write can reach, through
a two-state switch under the title. The questions, Food, Gym — start or
continue yesterday's session — and Laufen follow it; every write goes to the
day on show, and the date line always names that day. The switch is relative
and follows B3: at midnight "Heute" becomes the new day and "Gestern" the one
that was today, and the screen withholds every control until that day has
loaded. The title, the switch and the date stand on both sides of the load
gate, so the switch does not jump while the other day loads.

- **"Gestern ist noch offen"** (answer 8): a quiet pointer beside the progress
  pill on the Heute side, while yesterday still owes a question or the Food
  rating that can be given. It leads to Gestern, and it is read from storage,
  so it is gone once yesterday is answered.
- On the Gestern side a complete day says "Gestern erledigt". A yesterday the
  rule does not open says "Dieser Tag ist abgeschlossen." once and offers no
  control; the Sunday of a week begun before the update says "Diese Woche ist
  abgeschlossen." in its training card on the Monday after (D132). A training
  card names the week "Letzte Woche" when yesterday was a Sunday.
- **The run sheet offers exactly the writable days**; a run dated on any other
  day opens read-only with the closed copy and no buttons, and a sheet left
  open across midnight follows.
- The running-workout card follows the day on show; yesterday's is offered
  only while yesterday can still be written.
- What speaks of a day speaks of the day on show: the Food card asks "Wie gut
  hast du gestern …", "Gestern noch nicht bewertet", "Gestern gegessen"; a
  paused yesterday says "Gestern war Pause."; a yesterday that asked nothing
  says "An diesem Tag war nichts fällig."; a closed day says it is closed
  once, not again in the Food card. A session logged today for yesterday
  shows its weekday, not the time it was written.
- A run sheet left open across midnight follows: a day it had picked that is
  no longer offered falls back to the run's own; one that turns read-only
  shows the run as stored and only its own day. A load that failed keeps the
  last writable days rather than reading as closed — and never beyond today
  and yesterday, so a Save tapped before the new day has loaded cannot send
  a day that has closed.
- Focus: the pointer to Gestern leaves the focus on the switch's "Gestern";
  a run moved out of the week on show leaves it on its card's log button
  (Stage 3b review).

`TodayScreen.yesterday.test.tsx`, `TodayScreen.midnight.test.tsx`,
`wp3-stage3.mjs` and `wp3-midnight.mjs` 9–10 pin it.

*Since D139 there is no Food card; D141 says what happens to yesterday's Food on the update day. The standard questions' Gestern wording is D144.*

## D139 — Food leaves the product, as an era that begins on the first load

**Decision (WP3 Stage 4, P1).** The product is Mind and Gym, with Laufen
inside Gym. Food is switched off from the update day on every device that
had it, and every day before replays exactly as it did.

- `ensureFoodRetired` (`storage/configService.ts`) is the third ensure step
  of `loadConfiguration`, after D126's and D132's. It is keyed on the data,
  never on a run-once flag: wherever Food is still on — the live record, the
  snapshot in force today, a snapshot dated later — it is switched off. A
  backup from before the update restored later, a second tab still running
  the old build, an old switch-off interrupted between its two writes: each
  ends the same way on the next load.
- The live record goes off first, its settings kept (D140).
  `ensureCurrentSnapshot` compares the live configuration with the snapshot
  in force, so a record left on would switch Food back on with the next
  write, and Rang would keep showing its share.
- The snapshot in force today is carried over, effective today, with Food's
  entry disabled and the Boss weights worked out again over the domains that
  remain by `buildConfigSnapshot`'s rule — the user's parts, or equal shares.
  Rang then shows the shares the Boss uses, and the next write finds nothing
  to append: the carried snapshot is byte-equal to what that write would
  build. Every other field is carried as it was, so this starts no other
  era, and a snapshot without `boss` (RC2) gets none. A snapshot dated later
  takes the same at its own date.
- **A switch-off already written stays where it is, unless the clock was
  ahead when it was written** — D132's boundary rule, for the same reason.
  Unlike D132's, the day the date lands on can be written (it is a P8 day),
  so `ensureCurrentSnapshot` carries Food as it was on any day before a kept
  switch-off: an answer there moves nothing, and a configuration change
  made there reaches both sides (review of Stage 4). A profile with no
  snapshot in force today is left alone for today. Nothing throws — not on
  a snapshot entry that is not an entry either: a throw would stop the app
  from opening, on every retry, with the import that could repair it behind
  that load.

**Days before the switch-off replay byte-identically**, because a day reads
its own snapshot. From that day the Boss moves by the remaining domains
alone: `bossSeries` renormalises over the active domains and adds their
movement, so the level does not jump, and Food's own figures stand where its
last day left them. Parts 4 : 3 : 2 : 1 become 4/9, 3/9 and 2/9. A profile
that had only Food is left with nothing switched on and a Boss that holds
still from that day.

The replay keeps what Food-era days need: `DOMAIN_TYPES` keeps `food` (its
ledger, the Boss eras, the golden files), and so do `DomainType`,
`DOMAIN_DEFINITIONS.food`, `history.food` and D107, D110, D111, D113 and
D118 as they apply to those days. What a user chooses from is
`OFFERED_DOMAIN_TYPES` — `mental`, `gym`, `running`.

**Why an era, and not a deletion.** Configuration is historical: switching
a domain off stops it counting from that day and never rewrites a day
already lived. Taking `food` out of the replay would move every Boss value
since the day Food was switched on.

`foodRetirement.test.ts` pins it: every case of the step; the Boss across
the switch-off on six profiles at five clocks each — every day before it
byte-identical, the remaining domains alone from it, no jump, Food frozen;
and that the golden profile frozen before any Stage 4 code (`db6076a`,
`.github/fixtures/wp3-golden/food-off-from-day-45-*`) is exactly what the
step writes. Those golden files are unchanged.

## D140 — Nothing creates Food data, and nothing deletes it

**Decision (P2).** Food's data is kept; nothing creates more of it.

- The service writers are gone: `saveAdherence`, `clearAdherence`,
  `addFoodEntry`, `removeFoodEntry` and `setFoodFocus`. `enableDomain`
  refuses Food by its parameter type (`OfferedDomainType`) and at run time,
  and onboarding has no field for it. The Heute card, the entry sheet, the
  focus editor and the area went with them.
- The stores, repositories, types and backup collections stay, as the
  dormant stores do (D115, D122). The backup format is unchanged
  (`BACKUP_FORMAT_VERSION` 3, `SCHEMA_VERSION` 5): a file with Food data
  imports and keeps it, and an export carries it. A restore writes every
  store directly, through `replaceAllStores`, and calls no repository; the
  Food repositories keep their writers only for the tests that seed
  Food-era history (`fixtures/legacyFood.ts`). A source scan pins that
  nothing shipped calls one.
- Logged entries and the focus sentence are kept and shown nowhere.

`foodRetirement.test.ts` (the source scan), `backup.test.ts` (the round
trip, and a file from before the update imported, every row kept and Food
off from the import day), `wellbeing.test.ts`, `OnboardingFlow.test.tsx`,
`release.mjs` (no Food row after a day's use) and `wp3-stage4.mjs` pin it.

## D141 — On the update day, yesterday's Food is neither shown, owed nor writable

**Decision (Stage 4).** On the update day, yesterday's own snapshot still
has Food on. Its Food item is not shown on Gestern, not counted in the
day's status (D119 counts Mind's questions now), not a reason for "Gestern
ist noch offen", and not writable.

**The cost, recorded.** A rating that was still to be given for yesterday
can no longer be given. The day stays open while it can be written (D111:
the unanswered item holds it open in the replay), then closes with Food
missed in the history `score`. `recordedScore` and every Boss value are
exactly what they would have been had the rating simply not been given,
since the day reads its own snapshot either way. Food's ledger counts it as
a silent day — after a rated day that is inside D113's two grace days and
costs nothing. Only a device already in P8 — the preview — can be in this
position: a device updating from the released build has no writable day
before the update (D132). A yesterday that had only Food on is not called
empty: Gestern does not say "An diesem Tag war nichts fällig." of a day that
had something due (review of Stage 4).

Not taken: a Food rating on Gestern for the update day only (a screen for
one day), and switching Food off from yesterday or reading its missing
rating as no data — both change yesterday as it reads on the update day.

`foodRetirement.test.ts` ("yesterday's Food unrated, in P8": identical
with and without the switch-off at every clock), `checkIn.test.ts`,
`TodayScreen.yesterday.test.tsx` and `wp3-stage4.mjs` pin it.

## D142 — A Gym session is removed only in its workout

**Decision (STOP 3b, question 4).** `deleteSession('gym', …)` refuses
before it reads or writes anything, on any day. A Gym session goes in its
workout, set by set, every removal undoable and the session back with the
same id (D131, D137). The check-in delete removed the session alone: its
sets stayed and kept counting for performance while attendance forgot the
workout. No screen reached it, and now nothing can. D137's known limitation
is resolved.

Not built: an atomic delete of the session with its sets from the Heute
path — there is no undo there.

`checkIn.test.ts` and `workoutFlow.test.ts` (a workout with two sets
refused with nothing written, and the same on a closed day) pin it.

## D143 — Mind is the one name of the wellbeing domain; the terminal is Mind | Gym

**Decision (P3).** "Mind" wherever the wellbeing domain is named, in German
and English: Heute's section, the Bereiche switch and card, Verlauf's row,
Rang's list and the Boss weights ("Mehr Mind"), the onboarding picker. Every
label reads one key, `domain.mental`, through one map
(`i18n/domainNames.ts`); two sentences spell the name out — the off title
"Mind ist aus" and the onboarding line "Mind und Gym, Laufen inbegriffen".
The three earlier names — "Mental" on the switch, "Mental Wellbeing" over
the questions, "Wellbeing" everywhere else — and their keys are gone, and a
catalogue scan keeps them from coming back.

- Internal ids stay `mental` (D66), the route included (`#/areas/mental`).
  The question category "Mental" (D17) is a different thing and keeps its
  name.
- The terminal is Mind | Gym. An address left by an older build,
  `#/areas/food`, lands on Bereiche, on Mind, with the address corrected.
- Onboarding offers two worlds, "Mind und Gym, Laufen inbegriffen". The
  choice that was "Sport" is "Gym" — "Gym-Sessions und Läufe, je mit
  eigenem Wochenziel." — and still sets two independent targets. The
  attendance explanations no longer say that runs do not count for Gym;
  they say each has its own weekly target.

`catalogue.test.ts`, `DomainSwitch.test.tsx`, `OnboardingFlow.test.tsx`,
`route.test.ts`, `terminal.mjs`, `phase2.mjs` and `wp3-stage4.mjs` pin it.

## D144 — Gestern speaks of yesterday in the standard questions

**Decision (STOP 3b, question 3).** Display only, and only for a standard
question whose stored text is unchanged: on the Gestern side it reads in its
library "gestern" wording, in the stored text's own language — in the
heading, the folded row and the answer group's accessible name alike.

- Every library entry carries its Gestern sentence, required by the type.
- The match is exact, because a stored question keeps no library id and no
  language: a question the user wrote or edited, even by one letter, is
  shown as written, "heute" and all.
- Records, snapshots, answers, Verlauf and Bereiche keep the stored text.
  Nothing is written.
- The sleep question names no day; on Gestern it reads "Wie gut hast du
  in der Nacht auf gestern geschlafen?" — the night it meant when it was
  asked yesterday. Built first as "vorletzte Nacht", reworded at STOP 4
  (question 1); the English "the night before last" already said it.

`questionLibrary.test.ts`, `migration.test.ts` (the real RC2 export:
exactly its five standard questions), `TodayScreen.yesterday.test.tsx` and
`wp3-stage4.mjs` pin it.

## D145 — Two worlds: Mind light, Gym dark, declared by the screen

> **Status note (D148).** The owner chose variant B at STOP 6a. Stage 6b
> removes variant A and the temporary selector.

**Decision (WP3 Stage 6a, P11; the palette is chosen at STOP 6a).** The
app has two token sets in `tokens.css` and nothing else changes between
them: `:root` is Mind, light, and the shell every shared screen — Heute,
Verlauf, Rang — is drawn in; `[data-world="gym"]` is Gym, dark, with one
neon accent. The Gym block redefines colours and shadows, and sets
`color-scheme: dark`; type, spacing, radii and motion are one system, and
`contrast.test.ts` holds each set against its own ground.

- **A screen declares its world; the document carries it.** `useWorld('gym')`
  (`app/world.ts`) counts a claim while the screen is mounted and puts
  `data-world="gym"` on `<html>`. The root, not the screen, because the Gym
  screens are not one subtree: the workout and the exercise detail are
  overlays mounted by whichever host opened them (Heute or the hub), a sheet
  is a portal into `<body>`, and the tab bar, a toast and a banner belong to
  the display, not to a screen. Bereiche declares the world of the area it
  shows, so the switch Mind | Gym is the door: the whole screen turns,
  "Weiteres" with it. Muskelgruppen, the workout and the exercise detail
  declare Gym wherever they were opened from. A sheet follows the screen
  that opened it: the plan chooser and the run sheet opened from Heute are
  light, and the workout turns dark the moment it opens — whether those two
  should be Gym is a STOP 6a question.
- **The status bar follows.** The `theme-color` meta is rewritten from the
  `--status-bar` token of the world in force, never from a literal. What the
  real iPhone does with it is listed at STOP 6a as open.
- **A Gym element on a shared screen is a tile.** `data-tile="gym"` on the
  card itself (never on the section, whose label stays in the screen's
  world) carries the same token set locally, solid rather than glass: dark
  glass over a light ground is mud, a dark card is a window. This is the
  design variant A's answer to "how the shared screens carry Gym"; variant B
  keeps the tile light and names Gym by its accent. One of the two is chosen
  at STOP 6a.
- **A world scope restarts the inherited colour.** Custom properties cascade
  into the scope, but `color` is inherited as a computed value from `body`;
  the scope sets `color: var(--text-primary)` again, or a row title inside a
  tile would keep the other world's ink.
- The status fills keep their one definition (D123); the dark block moves
  only their companions — ink, tint, the `-on` label, the track and the
  empty cell — and `statusPalette.ts` still reads the light set first, which
  is what the WebGL body wants: the body's state colours are the fills, which
  do not change.

`contrast.test.ts` (four sets while 6a is open), `world.ts`, `wp3-stage6a.mjs`
(the attribute follows the screen, the status-bar colour with it, a sheet
from a Gym screen is drawn in Gym, Heute is light again after Gym).

## D146 — Glass: one blur per card, a solid where glass cannot be

**Decision (WP3 Stage 6a, P11).** A card is a translucent fill over the
ground, blurred behind (`backdrop-filter`, with the `-webkit-` prefix), a
hairline light border drawn as an inset shadow so the box does not change,
and the soft shadow it always had. The sheet is the strong glass. Five
tokens describe it per world — `--glass-fill`, `--glass-fill-strong`,
`--glass-border`, `--glass-blur`, `--glass-solid` — and the ground it shows
against is one layer (`--ground`), painted by the shell, by `body` for the
overscroll and by a full-screen overlay that covers the shell; a header
never paints it again.

- **Few blur layers.** One per card, none inside a card; the sheet over the
  cards is the one stacked case, and the tab bar is the other.
- **Solid where glass cannot be:** a browser without backdrop blur
  (`@supports`), a person who asked for less transparency
  (`prefers-reduced-transparency`), and a Gym tile on a light screen. The
  solid is `--glass-solid`, which is also the ground every token promise is
  held against.
- **Nothing blurs over or under the 3D canvas while it can move.** Measured
  before deciding (`stage6-blur-cost.mjs`, SwiftShader, so relative only,
  two interleaved rounds of three seconds after a warm-up): the body's card
  solid, as built, 100 ms a frame at the median and 117 ms at the 95th
  percentile; the same card as glass, 117 ms and 233 ms — a sixth more at
  the median, double at the tail; the view pills blurred as well, 117 ms
  and 150 ms; a blurred layer over the lower half of the body, 117 ms and
  200 ms. The tail rests on a handful of frames and is the noisiest figure;
  the medians agree that one blur over a turning body costs a frame in six
  here. So the body's card and its view pills are solid, as built.
  The one blur that may stand over the body today is a sheet's scrim, when a
  metric tile on Muskelgruppen opens its sheet: the body does not move under
  a scrim and its demand loop sleeps, so that costs one frame, not every
  frame. Stage 7's tall sheet over the body pauses the render loop while it
  is open. A layer that is cheap here is not proven cheap on the phone; one
  that is expensive here is proven worth avoiding.
- The glass_kit reference's frosted noise is not kept: it has no CSS
  property, a tiled image would be a second layer over every card, and the
  look holds without it.

`ui.css`, `appShell.css`, `gym.css` (the workout's bar), `tokens.css`,
`stage6-blur-cost.mjs`, `wp3-stage6a.mjs`.

## D147 — Text on the ground is measured, and the ground is bounded by it

> **Status note (D149).** Captions are held at 4.5:1 from Stage 6b on, no
> longer only reported.

**Decision (WP3 Stage 6a).** Glass has no one colour behind text, so the
token test is not the last word: `wp3-stage6a.mjs` reads the rendered
pixels of every visible run of text on every screen it shows, in both
worlds and both variants, and holds body text at 4.5:1 and large text at
3:1 against what the glyphs actually sit on (`textContrast` in
`scripts/verify/lib.mjs`).

- The ground's washes are bounded by that measurement: a section label, the
  date line and the subtitle are `--text-secondary` on the ground, and at
  the centre of the lilac wash they must still clear 4.5:1. The light
  secondary moved from #72727c to #65656f for it (4.34:1 on #f4f4f8 before,
  5.25:1 now, and 4.65:1 at the lilac wash's centre — a computed bound, the
  centre lies just above the viewport; the lowest measured run of secondary
  text on the ground is 4.98:1); the washes sit at 0.14 and below.
- Captions (`--text-tertiary`) are reported, not held: the light theme
  carries them at about 2.5:1 by an earlier choice, and whether they rise to
  4.5:1 — which makes them a lighter secondary — is a question at STOP 6a,
  not a regression of this stage.

`contrast.test.ts` (secondary on the ground), `wp3-stage6a.mjs`
(`text-contrast.json` beside the screenshots).

## D148 — Variant B is the look, and Stage 6b makes it the only one

**Decision (owner, STOP 6a, 2026-10-28).** Of the two variants Stage 6a built
(D145), B stands as built: graphite and neon violet for Gym, the glass_kit
glass with its 1.5px gradient edge, the stronger wash on Mind, the Gym card
on Heute light.

- Stage 6b folds B's values into `tokens.css`; variant A, the temporary
  `:root:not([data-variant="b"])` selector and the `@import` of
  `stage6-variant-b.css` go.
- In Bereiche the whole screen turns when the area changes, as built.
- The plan chooser and the run sheet stay light when opened from Heute.
- The status bar stays `default` with a `theme-color` per world. The owner
  accepts it on the iPhone, the only place it can be judged.
- `body-preview.webp` is not re-rendered in 6b. Whether it is re-rendered
  with the reworked body is decided at the STOP of block 7A; HANDOVER asks
  for it whenever the model changes.
- The Gym label on Heute in B's mint ink does not survive D154.

## D149 — The smallest text clears 4.5:1 in both worlds

**Decision (owner, STOP 6a, 2026-10-28).** `--text-tertiary` rises to 4.5:1
in both worlds; captions are held, no longer only reported (amends D147).

The values are proposed in `docs/wp3/vertrag.md` §3 — #64646f on light,
#9896a6 on dark — measured against the card, the ground and the darkest
ground any text was measured on in the Stage 6a screenshots. On light the
tertiary lands within a few points of the secondary, so the order of the two
is carried by size from here on. Built in Stage 6b, with the token in
`contrast.test.ts` and the captions held by the browser suite.

## D150 — The exercise-day value is the best working set by a strength score

**Decision (owner, STOP 5a, 2026-10-28 and 2026-11-11).** From the first load
of the update, an exercise-day is worth its best working set, scored as
`effective load × (1 + reps ÷ 30)`. It supersedes D84 for every day from that
boundary on. The mean of the working sets, decided on 2026-10-28, is replaced
by this.

- **The factor is a deliberate, documented exception** to "no population
  norms" (D90, CLAUDE.md). The owner's reason, in his words: it only converts
  my own sets into one another and compares me with nobody. One constant,
  carried in the snapshot; never a table.
- **An era**, as D132 and D139 are: an ensure step appends the marker on the
  first load. A snapshot without it is the best set by `reps × load`, and
  every day before the boundary replays byte-identically.
- **Across the boundary** each scored day computes its whole window in that
  day's metric. Days before it see only old values; days after it re-read
  the older sets in their window under the new score. No two units are mixed
  and no window is left without a baseline.
- **The set order becomes deterministic** in the same era. Gate G measured
  it: one Gym golden file changes its row order and no value.
- **To be confirmed with numbers at the STOP of Stage 5b:** the window
  comparison by the median of the last and the first exercise-days.
  *Confirmed by the owner at STOP 5b, 2026-11-15 (D175).*

Why not the mean, with the worked cases: `docs/wp3/review-2026-11.md`,
section E. Built in Stage 5b.

## D151 — Warm-up sets are marked by hand, set by set

**Decision (owner, STOP 5a, 2026-10-28; kept on 2026-11-11).** A warm-up is a
fact on the set: off by default, set by the user, editable wherever the set
is. A set without the field is a working set — never backfilled, never
detected.

An exercise-day with only warm-up sets is no data, never a zero. A warm-up
set opens the session and counts for attendance exactly as any set does
today (D128). Drop sets and back-off sets are working sets. Built in
Stage 5b.

## D152 — Work volume is shown, never scored

**Decision (owner, 2026-11-11).** The work volume per muscle group and week —
the sum of `reps × load` over the working sets — appears in the muscle sheet
as a second figure, marked as not scored. It answers "the app should read
all my sets" without entering the rating, the Boss or a colour. Built in
block 7C.

## D153 — The muscle status has a tolerance band and a minimum of evidence

**Decision (owner, 2026-11-11).** A group is *held* inside ±2.5 %, in a
neutral tone and no longer the `mixed` yellow. It needs at least three
exercise-days in the range before it shows a direction; below that it reads
"Zu wenig Vergleichsdaten". The muscle trend is offered over 30 and 90 days.

The contract (§7) states the band on the shown whole number — −2 to +2 % is
held — so that the figure and the state cannot disagree, which is the B6
rule.

Presentation only: no rating moves. The Gym golden file carries the display
state and is re-frozen deliberately when this lands. Built in a block of its
own, before Stage 5b.

## D154 — Colour has three jobs; the muscle colour is a dot, and mint leaves Gym

**Decision (owner, 2026-11-11).** The accent means *operable*, the status
palette means *the state of the data*, everything else is neutral. From
that:

- a muscle group's identity colour remains only as a small dot in its row
  (amends D123, which kept it on the swatch, the ring and the sparkline);
- a trend line is neutral and carries the status colour at its end point
  only;
- mint is no longer Gym's second colour.

What replaces mint at each of its 41 uses, and the proposal that areas carry
no colour of their own at all, is `docs/wp3/vertrag.md` §2.5. Built in
Stage 6b.

## D155 — The body is a single-colour anatomical figure

**Decision (owner, 2026-11-11).** Supersedes D89. The body is one 3D figure
in white or black with no anatomy colours, a little more anatomical than
today — recognisable muscle shapes, clean borders between the groups — and
its colour comes from the training data alone.

- Its movement is dynamic, fluid, organic. A tap never turns it; a selection
  in the list may (decided at STOP 3b, restated).
- The hands belong to the inert zone, as HANDOFF.txt always said and the
  shipped GLB does not. The forearms get a hit tolerance in exchange.
- While the muscle sheet covers the body, the render loop is paused
  (STOP 6a).

Built in blocks 7A and 7B. The target is `docs/wp3/vertrag.md` §8 and §9.

## D156 — The body model: stage 1 now, a BodyParts3D proof gate, scripts only

**Decision (owner, 2026-11-11).** The original model (615,940 triangles) can
no longer be found, so nothing can be re-derived from it. Block 7A therefore
takes stage 1 — `refine-body.mjs`: borders along the grooves, stray patches
returned, a baked shade — together with light, material and tone mapping.

Beside it stands one proof gate: BodyParts3D as a white muscle figure, five
renderings, half a day at most, then the owner decides.

There is no Blender on the owner's machine; 3D work runs only as a script in
a cloud session. The licence, as the owner checked it on 2026-11-11: the
official licence page (updated 2025-02-27) names CC BY 4.0. The GitHub mirror
declares its converted files CC BY-SA 2.1 Japan, so it serves the proof and
nothing that ships.

*Status (2026-11-11, D165):* the proof gate with BodyParts3D is replaced by a
gate on a new base model from MakeHuman. Stage 1 on today's model stays the
fallback if that gate fails.

## D157 — The public repository is tidied without rewriting history; the app is all rights reserved

**Decision (owner, 2026-11-11).** `momentumpreview 2.zip`,
`.github/Claude I6 backup request` and the three iPad screenshots under
`docs/design/muscle-map/qa/device/` leave the tree. History is not
rewritten. `.github/fixtures/rc2-export.json` stays, deliberately public.

The app gets an explicit licence file: all rights reserved. The 3D model
keeps its own licence (CC BY 4.0), and the owner's drawings are excluded.

A block of its own. The block that recorded this removed nothing.

## D158 — `recordedScore` in the Boss's daily fold is its own gate, after WP3

**Reserved (owner, 2026-11-11).** `bossService.ts:217` fills `recordedScore`
with `entry.score` for the domains that fold daily — the divergence STOP 3a
recorded as Q11. It is not touched inside WP3. It is a scoring gate of its
own, as its own era.

## D159 — How WP3 is finished: function first, one block per session

**Decision (owner, 2026-11-11).** In the first week the working whole counts
for more than the best model.

The remaining work runs as blocks — the contract, 6b, the colour rules, 5b,
7A, 7B, 7C, 9 — each in a fresh cloud session started from its prompt under
`docs/wp3/prompts/`, each ending at a STOP. One model does all of it
(Fable 5.2); subagents only for pure search runs, on Sonnet.

*Status (2026-11-15, D171):* the contract, 6b, the colour rules and 7A are
done and accepted — 7A was pulled before 5b. A block 7D, the exercise
catalogue and its search, is added. The order from here: 5b, 7B, 7C, 7D, 9,
and the tidy-up of D157 last.

*Status (2026-11-15, D175):* 5b is accepted. A block "Kurve" — the
performance curve and the colour strength on the body, fitted to the new
metric — is added between 5b and 7B. The order from here: Kurve, 7B, 7C,
7D, 9, and the tidy-up last.

## D160 — The visual contract is approved; areas carry no colour, and a met weekly target is the one coloured bar

**Decision (owner, STOP 0, 2026-11-11).** `docs/wp3/vertrag.md` is approved
as written, with every value it proposed: the figure steps, the density, the
shared scale of the trend lines, the tertiary greys of D149, graphite for
the two navy leftovers of variant A, one wash on Gym's ground and two on
Mind's.

- **Areas carry no colour of their own.** The `--domain-*` aliases go, and
  with them the pastel families lilac, mint, peach, rose and sand (D14). A
  selection takes the accent; a destructive or failing thing takes the
  `weak` companions, a positive message the `strong` ones. Sky stays as the
  information colour.
- **A bar that shows a value is neutral** — `--data-ink` on `--data-track`
  — with one exception the owner added: a weekly target that has been met
  carries the status colour `strong`. In Gym that is the fill (5.4:1 on the
  track). On light it is the status's ink (4.8:1), because the fill reaches
  only 2.1:1 on the light track and a bar needs 3:1. "Ziel erreicht" stays
  beside it as a word.
- **The four status fills stay the same in both worlds**; D123 stands. The
  review had called them too loud on graphite. Measured as the small marks
  they are in Gym, they hold, and a muted set was shown and not chosen.

Built in Stage 6b.

## D161 — The body's neutral tones, its stage, the way to it, and the sheet

**Decision (owner, STOP 0, 2026-11-11).**

- White is *held*: the tone of a trained muscle with nothing to report. What
  says nothing is dimmed — a muscle not trained in the range, and the inert
  zone of head, hands and feet. A body without data is one calm grey
  figure, and training makes it light.
- The body takes at least 55 % of the screen's height and stands on the
  ground without a card. A compact header, the range control and a strip of
  three figures sit above it.
- The Gym tile on Heute leads straight to the muscle screen. The Gym hub
  stays the place for training, plans and Laufen.
- The muscle sheet opens at two thirds of the height and can be drawn to
  92 %. The body above it turns to the chosen group and then stands still.
- The owner has no Mac, so frame rate and load time are measured by a
  readout in the app itself.

Built in blocks 7A, 7B and 7C; the target is `docs/wp3/vertrag.md` §8
and §9.

*Status (2026-11-12, D166):* the first point is changed for the inert zone.
Head, hands and feet no longer share the dimmed tone; they have a tone of
their own. White for held and dimmed for untrained stand.

## D162 — Stage 6b: what the contract left open, and the two values the pixels overruled

**Accepted at STOP 6b on 2026-11-11 with one change** — the bars of the
exercise detail start at zero, D163. Stage 6b applied `docs/wp3/vertrag.md` to every existing screen.
Where the contract fixes a value, that value is built. This entry records
the two places where a measured result overruled a value variant B was
built with, and the small choices made where the contract is silent — each
made in the sense of its model (D154), each a line in the STOP 6b report.

**Two deviations, both by measurement.** The contract's table gives the light sheet's fill
(`--glass-fill-strong`) as variant B built it, `rgba(255, 255, 255, 0.78)`.
B's light sheets were never shown at STOP 6a — the screenshots held one
sheet, a Gym one — and the new browser suite measured what 0.78 does over
a dimmed screen: a text button in the accent's ink read at 4.38:1, and the
screen behind showed through as ghost text. The contract's own §12 and §14
hold every text at 4.5:1 on the rendered pixels, so the fill is 0.92: the
value at which every text on a sheet still clears 4.5:1 over the darkest
thing a light sheet can cover, the Boss's stage. D147 had settled the same
conflict the same way: the measurement bounds the surface.

The second is the strength of the Gym ground's violet wash, which the
contract keeps "as built" without naming a number: `0.28` in variant B. A
glass card deepens the violet beneath it (its backdrop is saturated), and
the wash is widest on the widest phone. On the exercise detail the 11px
labels of the first card under the header — second text level, not the
caption grey — read at 4.94:1 at 320px, 4.65:1 at 393px and 4.44:1 at
430px. None of the thirteen Stage 6a screens stood a small label there at
430px. The wash is `0.24`: the same label reads 4.79:1 at 430px and 4.78:1
at 440px, the widest iPhone. It is the smallest step that holds with room,
and it is the wash that moved, not the text: every small label near the
top of every Gym screen stands on the same violet.

What the same measurement says about the caption grey is recorded rather
than acted on: `--text-tertiary` clears its promise on a Gym card
(`contrast.test.ts`), but in a glass card's lightest corner under the wash
it does not — 4.29:1 at 440px for the bar chart's upper label. The labels
that stand there (the exercise detail's figure labels, its axis and its
dates) therefore take the second text level, and the browser suite holds
every caption on every screen where it is actually drawn. Making the
caption grey safe everywhere on glass would mean a wash of about half its
strength or a lighter grey than the contract fixes; that is the owner's
call, not a cleanup.

**Where the contract is silent.**

- *A bar is a value, on the stage too.* The Boss's progress bar on Heute
  and Rang was a lilac-to-sky gradient. Lilac is gone and sky is the
  information colour, so the gradient was a colour without one of the three
  jobs: the bar is the stage's neutral data ink. The stage itself (D16) and
  the badge (D48) are untouched; the stage's text greys are opaque values,
  so `contrast.test.ts` can hold them.
- *The app mark* on the welcome screen keeps the icon's own gradient, as
  the token `--brand-mark`: it is the icon, a fixed graphic like the badge.
  The onboarding paints the app's one ground instead of a stronger wash of
  its own (D146).
- *A chosen muscle row* is marked by the accent — a ring round its dot —
  and a semibold name. The ring in the muscle's own colour went with D154.
- *"Gehalten" keeps its yellow* in a row's number and chip until the
  colour-rules block (D153), which turns it neutral on the body, in the
  legend and in the rows at once; turning the rows alone would make the
  body and its list disagree. The chart's end point is already neutral for
  a held group, as §6 says.
- *Neutral chips.* The question-type badges, the pause's "Läuft" and the
  ladder's "Erreicht" are neutral chips told apart by their words: none of
  them is a state of the data.
- *One primary action per screen* made two buttons step back to the tinted
  second step: the pause form's "Pause sichern" and the legacy-Sport
  confirmation, both on Bereiche, where Gym already has "Training
  erfassen". The archive confirmation's box is calm and only its button
  carries the warning colour.
- *Figure steps.* The one tile that carries its screen's main number takes
  `--type-figure-xl` (the Gym rating on the hub, Mind's rating, the overall
  trend on Muskelgruppen); every other tile takes `-l`. The rank's name on
  the hero is `-l` (30px before, 28px now); the onboarding's two display
  sizes (32 and 36px) are the large title (34px).
- *A row of a value table* — a day and its figure, in the exercise and the
  question detail — keeps 40px (`--row-height-compact`). The 54px row is a
  row that names a thing or can be tapped.
- *Charts.* On Verlauf the fine line marks where the range began: the zero
  the direction is read against. *(The rest of this paragraph, as far as it
  concerns the bars' scale, was overruled at STOP 6b: they start at zero —
  D163. The dense mode and the overflow rule stand.)* The exercise detail's scale runs from its
  smallest day to its largest, and names both as the sets that produced
  them, the way the screen prints a day's value everywhere else. Each of
  the two labels stands at the height of the bar it names, on a fine line
  across the plot; the smallest day keeps a foot of 30 % beneath its line,
  so that it is a bar and not nothing. The bars are a ranking of days, not
  a ratio to zero — with strength figures a tenth apart, bars from zero
  would be twelve equal columns. From 24 days the bars stand closer, so a
  season of one exercise fits 320px; beyond what fits, the oldest leave
  the plot, never the latest. A single observation in a muscle row stands
  at the height of its value on the shared scale.
- *The muscle row wraps at 360px and below*, not only at 320px as §6 says:
  at 360px an 80px chart beside the number leaves "Beinbeuger und Gesäss"
  about 100px, three lines. The chart is 64px wide wherever the row wraps.
- *A figure that is words.* "Noch keine Serie" on Rang stood at figure
  size; it is set like every other "nothing to show yet" — a step smaller,
  second text level.
- *A scroll port scrolls one way.* A sheet's body and the onboarding's
  list clip sideways (`overflow-x: clip`), as the tab screens already did:
  no box in the app scrolls sideways on purpose, and the suite now fails
  one that could.
- *The reveal* of a promotion's badge (900ms) is named
  `--duration-reveal`, so that no duration is written outside the tokens.
- *The body's material and light colours* moved into `tokens.css` with
  their values unchanged, so that the rule "no colour outside the token
  file" has only the two exceptions the contract names. Block 7A owns the
  values.
- *The Stage 6b screenshots* are JPEG at twice the CSS size: about 150
  lossless phone screenshots of glass and gradients would weigh some 100 MB.

**Left as it is, on purpose.** A fall is still printed with a hyphen-minus
("-3 %"), not a minus sign: the string is asserted by tests and suites and
belongs to the colour-rules block, which rewrites these words anyway. The
3D body, its stage and the muscle sheet are blocks 7A to 7C.

`tokens.css`, `designRules.test.ts`, `contrast.test.ts`,
`scripts/verify/design-system.mjs`.

## D163 — STOP 6b: accepted on the iPhone; bars from zero, an empty range that says why, three text rules

> **Status note (D175).** The exercise detail, whose bars this entry set
> on zero, draws a line since STOP 5b. What the bars from zero were for — a
> small change must look small — is kept by the line's scale, which reaches
> 12 % at the least. The rule for bars stands for any bar chart to come.

**Decided by the owner on 2026-11-11**, after going through the published
preview on his iPhone. Nine of the ten points of the checklist were in
order; the tenth was a finding (below). His answers to the five questions
of the STOP 6b report, and the work that followed in the same session:

**1. The two measured values stay.** The light sheet's fill is 0.92 and
the Gym wash 0.24 (D162).

**2. Captions on glass under the Gym wash stay as built.** Where the
caption grey does not hold 4.5:1 the label takes the second text level,
and the browser suite measures every screen. `--text-tertiary` keeps the
contract's value; the wash is not halved.

**3. The status bar is `default` for the rest of WP3** (D149, now seen on
the device): painted from `theme-color`, which the app sets per world. An
edge-to-edge status bar is a backlog item, with its catch recorded there.

**4. The exercise detail's bars start at zero.** D162 had built a scale
from the smallest day to the largest. That makes a small fall look like a
collapse — the very thing the shared scale of the muscle rows ended
(D160) — so a bar is its day's share of the largest day again, as before
Stage 6b, with the old floor of 8 %. Zero and the largest value are named
on the left. The contract's §6 says so. Whether a line suits better than
bars is settled in block 5b, with the new metric.

**5. The offline check is the tidy-up block's.** `release-proof.mjs`'s
"offline, Gym still shows the 3D body" was red before Stage 6b and is red
after it. In the tidy-up block the test server is made to answer as
GitHub Pages does — without `Vary: Origin` — and the owner checks once in
flight mode after go-live.

**The finding: after importing a backup of the live app, Gym showed the
year's figure, Muskelgruppen nothing, and the body stayed white.**
Reproduced with a backup made by the live build (`e30becd`) through its own
interface and imported with the real clock, before and after a reload:

- with training up to today, everything is there — rows, lines, numbers,
  the body tinted;
- with the last session 40 days back, the hub shows "Leistung seit
  Jahresbeginn +30 %" and Muskelgruppen ten untrained rows and a white body
  under "Noch nicht trainiert — nach deiner ersten Session …";
- the live build shows exactly the same for the same file.

So it is neither Stage 6b nor the import nor the replay. The schema and the
backup format are the same on both branches (5 and 3), the import replaces
every store in one transaction and raises the change signal, and the
history loader is unchanged. Muskelgruppen reads the selected 7 or 30 days;
the rating and the year's figure read the whole history. What was wrong is
the sentence: the first-session text for someone with months of sessions.

*An empty state says why, and what is missing* (contract §11).
`features/gym/muscleGap.ts` tells four absences apart: never trained; the
last session before the range, with its day and how long ago; a session in
the range without a set that can be scored, the missing bodyweight named
when that is the reason; trained, but no exercise with a second day. The
hub's card says the same in short. With nothing in the range the screen
offers the one action, "Training erfassen", as the contract's mock-up has
it, and a load that failed uses the existing "could not load" block
instead of leaving the screen empty. `src/core` and `src/storage` are
untouched; the day of the latest session is the newest date in the session
store up to today — the latest *day*, not the session created last, since
one can be entered for yesterday after today's (D133). The hub's card says
nothing while the history loads and names a failed load; it used to answer
both with "Noch nicht trainiert". If the owner's own file shows something else
than an empty range, the screen now names the reason, and the file is the
next thing to look at.

**Three text rules** (the text lock was lifted for exactly these):

- A fall is printed with the minus sign, U+2212, never the hyphen.
- A number and its percent sign never part at a line end: a no-break
  space stands between them.
- "1 Distanzbereich gewertet" has a singular.

They live in `i18n/typography.ts`; `translate()` prints a negative
parameter with the minus sign; `typography.test.ts` holds both catalogues
and the source to them.

**The seven target bubbles never wrap.** D10 let them wrap so that none
fell under 44px, which left a lone "7" beneath six from 320 to 393px. The
row is a grid of equal columns. Seven targets of 44px need 308px and a
card on a 320px phone has 256px, so there a bubble is a 33px circle; its
target stays 44px high and as wide as its share of the row. From 375px it
is 44px both ways. This is the one place a target is narrower than 44px,
and only its width.

*The cell is the target and the circle is drawn inside it.* The first
version kept the button round and reached the target with a `::before`
offset by the gap and the border. A browser snaps a 1.5px border to whole
device pixels, differently per device, so neighbouring targets overlapped
by a pixel in one renderer and would have left a dead strip in another —
found by the review, confirmed by measuring. The button's own box is the
target now, the cells touch, and nothing is computed from a border.

**The toast check is bound to the sheet.** `wp3-stage1.mjs` waits for the
toast to go at most `--duration-sheet` (320 ms), read from the page — not
the second STOP 6b had proposed. It measured 4–8 ms. The time is taken
straight after the wait, with no other call to the page in between.

**The follow-up was reviewed like the stage:** five read-only reviewers,
each finding checked by a refuter — seven confirmed, four refuted. Six
were fixed (the bubbles' target, the hub card while loading and after a
failed load, the latest day, a negative share printed with the locale's
hyphen, a source scan that could not see the line it was written for, the
toast check's timing). One is left: "Pläne verwalten" in the chooser
opened from the empty Muskelgruppen screen goes back to the hub without
scrolling to the plans.

**Backlog, recorded here and not built in WP3:**

- *kg or lb per exercise.* Some machines are marked in pounds only. The
  unit becomes switchable per exercise; progress is always converted to
  and compared in kilograms. Today the unit is one display preference for
  the whole app (D130) and sets stay grams, which this keeps.
- *An edge-to-edge status bar, like a native app:* the content runs under
  the clock and the battery, and only the camera island covers it. The
  catch: with `black-translucent` the status bar's own text is always
  white for an app on the Home Screen, so the light Mind world then needs
  a dark gradient at the top for the clock to read.

`features/gym/muscleGap.ts`, `features/gym/ExerciseDetail.tsx`,
`i18n/typography.ts`, `components/ui.css` (`.bubble-row`),
`scripts/verify/design-system.mjs`, `docs/wp3/vertrag.md` §6.

## D164 — The colour rules of the muscle status: what the contract left open, and that no golden file moved

**Built on 2026-11-11** from contract §7 (D153, D160, D161), in the block
"Farbregeln". The rule itself is the owner's; these are the readings the
build needed, each kept small. Those marked *open* are put to him at the
STOP of the block.

*Status (2026-11-13):* accepted by the owner on his iPhone, on the preview
build `0414126`, without findings ("alles ok"). The readings marked *open*
stand as built; "an exercise day is an entry" he had confirmed at the gate
of block 7A.

**The owner's decisions at the start of the block.** A preview build opens
a database of its own (`VITE_MOMENTUM_DB`, `storage/db.ts`): the live app
is at `hnd7k02.github.io/Momentum-App/`, the same origin as the preview,
and pages of one origin share their databases. It is the one change the
block made under `src/storage`. The licence names the owner, 2026 (D157,
tidy-up block). *(His name stood here; replaced by «the owner» at his word
on 2026-11-18, D203. The licence itself names the account, D202.)* Block 9 checks which address the installed app comes from
and plans the move by backup.

**No golden file changed — the prompt expected one to.** The block's
prompt foresaw that the Gym golden file of the profile with sets would
change in the column of the shown state, and asked for it to be frozen
anew in a commit of its own. It did not change: in that profile every
rated group lies between −14 % and +50 % and has three exercise days in
the 7-day window, twelve at 30 and thirty-five at 90, so neither the band
nor the minimum moves a single state. `git diff af89fd9 -- .github/fixtures`
is empty, every fingerprint is the one it was, and there is nothing to
freeze. The proof that no calculation moved is therefore the stronger
one: `domainOutputs.test.ts` and `stage2Baseline.test.ts` pass untouched
in their expectations, with the golden test calling the same
`muscleStateOf()` and the same count of exercise days the screen uses.
What the golden profile cannot show — a state that does change — is held
by `muscleState.test.ts` at every edge and by `farbregeln.mjs` on the
production build. The file's windows stay 7, 30 and 90 days.

**An exercise day is an entry, not a calendar day** (*open*). One
exercise on one day, counted for every group that exercise gives a weight
above zero — bench press and incline press on Monday and bench press on
Thursday are three exercise days for the chest, on two calendar days.
Which groups an exercise belongs to is the domain's answer:
`musclePerformance()` reads an exercise's groups and roles from its latest
day in the range, and the count follows it. The prompt named both "on
that day" and "the membership `musclePerformance` computes with"; they are
the same number until an exercise's mapping changes inside a range, and
there the count by each day's own roles would have left a group untrained
in the domain with three exercise days, or a figure resting on days that
were not counted for it (found by the review of the block). The other reading, three different calendar days, is
stricter. In the test profile with sets the two readings differ in no
group and no window (18 group-windows, each on as many calendar days as
exercise days); the owner's own data has not been counted — his backup
comes with block 5b.

**"Gewertet" is a statement of the display.** A group is rated when its
row prints a figure. The counter "n von 10" and the trend above read only
those groups; the trend is their mean, each with equal weight, as
`gymPerformance()` forms its own. The domain's `measured` list and
`ratio` stay what they were and the rating reads its own windows; the two
can differ by exactly the groups that have a ratio on fewer than three
exercise days. The year-to-date tile on the hub is the rating's figure
and keeps the rating's count; only rounding and band apply to it.

**Where a figure stands alone on a line, a held change is the word.** The
muscle rows and the trend above them print figure and word — "+2 %
Gehalten". The exercise list, the exercise detail, the year-to-date tile
and the hub's card have one line: there a change inside the band reads
"Gehalten", as an exact 0 % always did. A bare "+2 %" in the text colour
would read as a rise.

**The band holds for every change that is coloured as a state; the
minimum only for a group** and for the trend above the groups. An
exercise's own change — the list, the detail, the latest bar — follows
rounding and band, so that list and group cannot contradict each other in
kind; one exercise needs no three exercise days. (They can still differ
in number: a group's row compares the last day of the range with the
first, the exercise list the last day with the one before. That is the
comparison, not the colour rule, and stays as it is.)

**Rounding carries an epsilon of 1e-9.** `(41/40 − 1) × 100` is
2.4999999999999911 in floating point; it is +2.5 %, which is +3 %.

**The sentence for too little to compare stands with the group's
exercises**, shown when its row is chosen, and the row itself says how
many exercise days there are, on a line of its own under the recency
("2 Übungstage"). The muscle
sheet, where the contract places the sentence (§9), is block 7C's. With
three exercise days and no exercise on two of them the sentence says that
instead of "ab dem dritten".

**The body.** Two tokens, `--body-held` `#e9e9ee` and `--body-dimmed`
`#7d7d8a`, the tones the mock-ups were coloured with; `--body-base` is
gone. A tint is mixed from white: three quarters of the way to the status
colour at full strength, three eighths at the weakest. The mock-ups' tool
had a quarter; it is raised because under today's light and tone mapping
green arrives much weaker than red. Measured on the rendered body at
393px, as the median difference of every lit pixel of the chest at +3 %
from the same chest held: 4.1 ΔE at a quarter, 4.8 at three tenths, 6.5 at
three eighths; the quadriceps at −3 % 9.0, 10.8 and 14.7. From the back
the same strength reads far stronger (21 and 25). `farbregeln.mjs` holds
both at 5 or more, read zone by zone from the pictures it saves, against
a figure in which the same groups are held. Too little to compare is the sky fill at
half strength. With tinting off the body is the dimmed figure. Light,
roughness and tone mapping are untouched; block 7A may retune the two
tones and the numbers of the strength, never which state takes which
tone or that the strength grows evenly from 2.5 % to 12 %.

**The legend sentence says "bester Arbeitssatz" already**, word for word
from the contract, although the metric is the best set until block 5b.
One line beneath the five states says what an exercise day is — an
addition, because the rule for "Zu wenig Vergleichsdaten" uses the word.

**The flat figure's selection is the accent.** Held fills with the data
ink, and the text colour that outlined a chosen group was that fill's own
colour in the Gym world. The chosen group is outlined in `--accent`, like
every selection and like the neutral cue of the 3D body.

**Seen by the review and not changed here: the offline cache is named
without its base.** `sw/serviceWorker.js` names its cache
`momentum-<revision>` and, on activation, deletes every other cache that
begins with `momentum-`. Cache Storage is shared by an origin as the
database is. Today that touches nothing — the preview deliberately
publishes no worker — but a preview that ever did would delete the live
app's offline cache and the live app the preview's. The cache name should
carry the base before that happens; it is block 9's or the tidy-up
block's, with the offline check.

**The block was reviewed twice** by read-only readers, one lens each, and
each finding by a refuter. First pass, five readers: fifteen findings,
nine confirmed. Fixed: the membership the exercise days are counted with;
the hub's "Leistungstrend Gehalten" running under the chevron at 320px;
the flat figure's selection on a held group; four places where
`farbregeln.mjs` could pass on nothing (contrast with no named run, the
body's colours unread, the yellow scan blind to pseudo-elements, gradients
and the sheet); two sentences of HANDOVER. Left as recorded above: the
cache name. Second pass, three readers over those fixes: eight findings,
six confirmed, all fixed — the rows' recency, the trend's days and the
exercise list of a chosen group read the same membership as the count
(`exerciseGroups`), so a row can no longer say "Noch nicht trainiert"
over "Vor 3 Tagen" across an edit of an exercise's mapping, which it
could before the block as well; the test of that membership compares
counts and not only presence; the body's pictures are taken once two
frames in a row are the same and are read zone by zone against a held
figure; the yellow scan compares colours by channel at any transparency;
a named contrast run is named by its element.

**Words left alone.** "Leistungsentwicklung" and "Tempoentwicklung" name
the 60 % of a rating and stay; the contract's "nie Entwicklung" is about
the muscle trend. Running keeps "Noch kein Vergleich". The Gym hub's
"Noch kein Vergleich möglich" became "Zu wenig Vergleichsdaten", so that
the replaced phrase is gone from the Gym area.

`features/gym/muscleState.ts`, `features/gym/changeWords.ts`,
`features/gym/muscleGap.ts`, `features/body/tokens.ts`,
`styles/tokens.css`, `core/config/constants.ts` (`MUSCLE_TREND_RANGES`),
`storage/db.ts` (`databaseName`), `scripts/verify/farbregeln.mjs`.

## D165 — The body's new base model comes from MakeHuman, behind a gate

**Decision (owner, 2026-11-11), supplements D156.** The new base model is
built from MakeHuman — the base mesh, targets and default rig as MPFB2
ships them, CC0 1.0 — by script: shaped with the macro and local targets,
posed with the rig, divided into the ten regions and the inert zone, given
relief, and then passed through `refine-body.mjs` (borders along the
grooves, a baked shade, quantization). No Blender by hand; everything is a
script in a cloud session and reproducible: the same input gives a
byte-identical GLB.

This replaces D156's proof gate with BodyParts3D. BodyParts3D stays only as
a possible source of relief (the guide's "way B"), only from its official
source, and with attribution.

**There is a gate, and nothing is swapped in the app before it.** The owner
is shown candidates — at most three body types and two heads, as chosen
pairs — against today's body, with the measurements of the guide
(`koerper-anleitung-7a.md` on his reference page, section 3), and chooses a
pair, a pair with at most three corrections, or none. The gate is boxed to
one session and holds no other block up (D159).

**If the gate fails,** stage 1 on today's model stands as D156 has it, and
the body moves behind WP3.

**The owner's points on the first proof** (2026-11-11, at the start of the
block): none — build by the guide. The proof is not a target and its
parameters are not a specification.

**The data.** The MakeHuman data are taken from the PyPI wheel
`anny==0.6.2` (sha256 `bad70bdc…27b8d2`), and from it only the folder
`anny/data/mpfb2/`, never the package's code. Its `LICENSE.md` was read in
full on 2026-11-11: it is the text of Creative Commons CC0 1.0 Universal.

*Found on 2026-11-12, during production:* the folder holds MakeHuman's
assets **as the Anny project adapted them from MPFB2** — the package's own
words — and one of the files used is that project's own work: the default
skinning weights, "Copyright (C) 2025 NAVER Corp.", "license": "CC0". All
of it is CC0, so nothing is owed and nothing had to stop; but "MPFB2's data,
unchanged" was not accurate. `tools/body/README.md`,
`THIRD-PARTY-NOTICES.md` and the notice inside the model say it as it is,
and name Anny beside MakeHuman.

**The outcome of the gate (2026-11-12).** The owner chose **`athletisch-a`**
— the athletic body type with head A — **with three corrections**, and
production without a second sheet:

1. the inert zone (head, hands, feet) is to be lighter than a muscle that
   is "not trained yet" — its own tone, about halfway between dimmed and
   white. Beside a white body and a real face, the dimmed head and hands
   read as another skin colour, not as neutral. That departs from D161 and
   is its own decision, D166;
2. the borders: at the base of the neck a calm, nearly level cut without a
   V and without waves; at wrist and ankle a straight cut; the border of
   chest, shoulder and trapezius along the collarbone redrawn;
3. the key light taken back until white no longer burns out on the
   shoulders.

His answers to the sheet's questions: the still on the Gym card is rendered
anew with the chosen body; no tone mapping; the relief stays as it is
(bounded at 9 mm); the window for the shoulder breadth becomes 27–32 % of
the body height **once it is checked at the source**, and knee and crotch
height enter the validator only after the same check.

**What was built (2026-11-12).** `public/models/momentum-body.glb` is
`athletisch-a` with the three corrections: 49,988 triangles, a third of them
in the inert zone, 704,044 bytes (688 KB; 475 KB compressed, for 345 KB
before), closed, built byte for byte by `python3 tools/body/build.py
momentum-body --install`. It meets thirteen of the fourteen measures of the
guide — the report of STOP 7A said fourteen; the crotch height reads 49.1 %
for a window of 45–49 % once it is measured between the script's cuts
instead of at the cut below it (`tools/body/MEASURES.md`). That measure is
not held by the validator and its window is not checked at its source.

- *The cuts.* The build cuts the mesh itself along five planes — the neck
  6 mm below its joint and tilted 5°, wrists and ankles across the limb —
  and `refine-body.mjs` leaves those borders where they are. The pit of the
  throat goes with the chest; the trapezius begins at the side of the neck.
- *The light.* The key is 1.1 for the 1.9 of the gate: on the white body
  0.1 % of the pixels are burnt out for 5.0 %. Every value of the look is a
  token (`--body-light-*`, `--body-roughness*`, `--body-environment`,
  `--body-tone-mapping: none`).
- *The height is 1.75 m,* not the 1.78 m the candidates were shown at: the
  height of the model it replaces, so the body stands in the viewer's frame
  where that one stood and the frame did not have to move. Every measure is
  a share of the height.
- *The numbers of the tint strength are unchanged.* The prompt allowed them
  to follow the light if +3 % no longer read as a colour or ±12 % glared.
  Neither is so: without a tone mapping +3 % stands 34 ΔE from the same
  chest held where it stood 6.5, and green and red now arrive alike. That
  +3 % is a clear colour rather than a hint is put to the owner at STOP 7A.
- *The validator* (`tools/validate-body-glb.mjs`, first in `npm run build`)
  holds the structure, an envelope per group from the measured body, the
  five straight cuts, 33 check points of the regions — 59, and the knee's
  cuts, since D167 — (contract §14: hand,
  foot, head and neck inert; the outside of the thigh the leg's; the upper
  trapezius the back's; each group met at a fixed place), eleven of the
  fourteen measures, the ceiling of 700 KB and the licence notice. Knee
  height, crotch height and shoulder breadth are measured and reported but
  not held: their targets could not be checked at their sources from this
  session (the ANSUR II report and the Penn State tables are not reachable
  through its network rules). The shoulder window therefore still reads
  25–30 %, and the body's 29.6 % meets both that and the owner's 27–32 %.
- *The attribution.* The shipped model owes none (CC0 1.0); Einstellungen
  names MakeHuman and Anny all the same. The model of D156 is no longer
  shipped; its credit stays in `THIRD-PARTY-NOTICES.md` for as long as the
  files derived from it stay under `docs/design/muscle-map/`. D157's
  sentence for the licence file — "the 3D model keeps its own licence
  (CC BY 4.0)" — is true of that kept model only; the tidy-up block words
  it for a shipped model that is CC0.
- *What it cost in the suites.* The body's pixel checks in
  `farbregeln.mjs` had the old light built in (a share of pixels above a
  fixed lightness) and read tones by zone now; the tap grid of `body.mjs`
  had run its front pass on a body standing at 57° since before this block
  — one tap of its top row presses "Seite" — and puts the body back now.
  Neither is a change to the product.

**After the gate: two more corrections, a second sheet, production
paused (owner, 2026-11-12).** The owner's message reached the session after
production and STOP 7A were done. He stops production and adds:

- *2b, the surface.* The crumples and specks must go — folds at the
  collarbone, under the chest, on the belly and in the groin, rings at wrist
  and ankle. The relief in multiples is to be smoothed softly, so that the
  muscles' forms stay and no folds do; the baked shade is to be dosed so
  that it brings out forms and paints neither lines nor specks; in the
  neutral state no border between two regions is to be seen. The depth of
  the relief may stay if the folds are gone.
- *3, the arms.* They measure normal (44.3 % of the height) and look too
  long: the forearm to the mean, 14.6 % for 15.2 %; the forearms a little
  stronger; the fingers bent a little more; the upper arms a little closer
  to the trunk, about 17° for 21°.

All corrections are to be shown as a new sheet with close-ups before and
after — chest, belly and groin, shoulder, the arm, in the stage at 393 px.
Production goes on only after his word, and what is built is then brought
along.

What was done: **nothing in the app.** `public/models/momentum-body.glb`,
the table, the still, the validator and the preview are as STOP 7A left
them, and the shipped body still builds to its recorded bytes. The two
corrections are a candidate, `gate-2`, built beside it
(`tools/body/README.md`, "After the gate").

- *Where the folds came from* was measured before anything was changed: the
  relief, not the base body and not first of all the shade. Its narrowest
  lines are creases in multiples; at the waist it ran into its bound of
  9 mm from both sides, a step of 13 mm round the body; the nipples and the
  navel, modelled in millimetre rings, became spikes. The shade then
  painted every groove against the body's own deepest. The rings at wrist
  and ankle were the subdivision's rounding ending in a step.
- *The depth of the relief did not stay.* The owner allowed it to stay if
  the folds went; the fold at the waist is the relief at its bound, and it
  goes only with the bound. `gate-2` bounds the relief at 4 mm for 9 mm,
  inside the guide's 2–6 mm — the depth the block had left "because it does
  not read at the size of the app" (step 4). What is the size of a muscle
  reads as strongly as before on the white body in the stage, and what is
  the size of a wrinkle half as strongly. `gate-2-b`, at 6 mm, is on the
  sheet as the alternative: more drawing, a trace of the waist.
- *The nipples are gone and the navel is a soft hollow.* Not asked for in
  those words; they were the specks.
- *The arms* use MakeHuman's own targets, three files more from the same
  folder under the same CC0 text, and the pose: forearm 14.6 %, 88 mm
  across for 84, upper arm 17.0° from the trunk, fingers 28° for 20°.
- *Two readings of the measuring script were wrong* and are corrected: the
  crotch (49.1 %, not 49.0 %, for the shipped body as for every candidate —
  see above) and the hand's reach with the arm held close.

**The outcome of the second sheet (2026-11-13).** The sheet was reported in
the night; the owner answered that he was going to sleep and that the
session was not to stop until the task was done, and left the sheet's
three questions unanswered. That was read as his go-ahead, and production
ran with the sheet's recommendations: the relief bounded at 4 mm, the
nipples smoothed away and the navel a soft hollow, the arms as shown.
`gate-2` became `momentum-body` — 49,964 triangles, 703,760 bytes; the
validator passes as it stood. It is a reading of his words, not his answer
to the questions, so nothing was burnt: the alternative (`gate-2-b`, the
relief at 6 mm) and the body of STOP 7A (`stop-7a`) were kept in
`candidates.json` until he had accepted the body, built to recorded bytes
and could be installed with one command each (they left with D167; commit
`8537f79` has them), and the commit before production is `2215a51`. His
acceptance on the iPhone at STOP 7A decides whether it stands.

**Accepted (owner, 2026-11-13).** He checked block 7A on his iPhone, on the
preview build `0414126`: "alles ok". The body of the second sheet stands as
built — the relief at 4 mm, the nipples smoothed away and the navel a soft
hollow, the arms — and so do the answers the build had given to the other
questions of STOP 7A: the inert zone keeps its one tone on an untrained
body too (D166), the still on the Gym card is drawn in that tone, and the
strength of a small change is unchanged. The three targets that could not
be checked at their sources stay open for block 9.

## D166 — The inert zone has a tone of its own

**Decision (owner, at the gate of block 7A, 2026-11-12). Departs from D161.**

D161 gave the body two neutral tones: white for a trained muscle with no
change, and dimmed for everything that says nothing — an untrained muscle,
and the inert zone of head, hands and feet. On the body the owner chose at
the gate (D165) that no longer holds. The new head has a real face, and a
dimmed head, dimmed hands and dimmed feet beside a white body read as
another skin colour, not as "neutral".

- **The inert zone — head with neck, hands, feet — takes its own tone,
  `--body-inert`, about halfway between dimmed and white** (`#b3b3bc`
  between `#7d7d8a` and `#e9e9ee`). It is no state: it never takes a tint,
  is never chosen, and no row, legend or figure refers to it.
- **"Noch nicht trainiert" stays dimmed** and stays clearly apart from
  "Gehalten", white. Which state takes which tone is unchanged
  (`muscleState.ts`, contract §7).
- **A body without data is therefore no longer one grey figure**: its
  muscles are dimmed and its head, hands and feet are a step lighter. The
  owner asked to be shown both — the white body and the untrained one — at
  STOP 7A, and judges the second there. Measured on the screen (L*, the
  median of a zone at 393 px, on the body shipped since the second sheet):
  the feet 73 in both figures; chest, thighs and calves 52, 37 and 39
  untrained, 89, 68 and 71 held.
- **With the data colours switched off** the body says nothing at all — not
  even "not trained yet" — and is one figure in the inert zone's tone. Only
  the still on the Gym card is drawn that way; the app never switches the
  colours off.

`tokens.test.ts` holds the tone halfway between the two and at a distance
from both. The flat fallback figure draws no head, hands or feet of its own
and is unchanged.

## D167 — The owner's addendum to block 7A: the weakest tint is 0.3, and the body's borders are lines

**Decision (owner, 2026-11-13, right after he had accepted the colour rules
and block 7A; built 2026-11-13 to 2026-11-15). Completes D164 and D165.**

Three things were to go in before Stage 5b starts.

**The weakest tint is 0.3.** `TINT_STRENGTH.min` was 0.5 since the block of
the colour rules, where it made up for the tone mapping: under it +3 % stood
6.5 ΔE from the same muscle held. Block 7A took the tone mapping away and
left the number (D165), and a small change then stood too close to a large
one. Measured on the rendered body at 393 px, as the median difference from
the same zone held:

| | at 0.5 | at 0.3 |
|---|---|---|
| chest at +3 % | 34.2 ΔE, a* −30 | 22.2 ΔE, a* −20 |
| chest at +9 % | 51.4 ΔE, a* −45 | 48.1 ΔE, a* −42 |
| quadriceps at −3 % | 30.2 ΔE, a* +27 | 19.3 ΔE, a* +17 |
| quadriceps at −8 % | 44.6 ΔE, a* +40 | 40.2 ΔE, a* +36 |

+9 % was one and a half times as green as +3 %; it is twice as green now.
The limit in `farbregeln.mjs` — ±3 % at least 5 ΔE from held — stays as it
is and is met about four times over. "Zu wenig Vergleichsdaten" keeps its own
0.5. This was his fourth question at STOP 7A, which D165 had recorded as
answered "as built"; he meant this.

**The pectoral's lower edge is level.** The rule drew it flat only as far
as 6.5 cm beside the middle and let it rise from there, so that it ran to a
point at the lower end of the breastbone, at 66.1 % of the height. It is
lowest now where the muscle's fold lies on the body, under the nipple, at
71.1 %; from there to the middle it runs level, 6 mm higher over the
breastbone (71.5 %); to the side it rises in an arc to the fold of the
armpit.

**The borders at the knee and at the outer end of the collarbone are
smooth.** The app never turns its colours off (D166): as soon as two
neighbours stand in different states, their border is a line on the screen.
A region belonged to a vertex of MakeHuman's base mesh, so a border ran
along the edges of its quads, two centimetres each, and `refine-body.mjs`
could smooth that staircase but not straighten it — pulled hard to its
place it kept the teeth, pulled loosely it wandered and, at the collarbone,
ate the trapezius. The build therefore draws these borders itself, on the
fine mesh, the way it already drew the inert zone's:

- **the knee** is a plane through the joint, like neck, wrist and ankle;
- **the pectoral's lower edge, the collarbone, the pit of the throat and
  the deltoid's edge against the trunk** are lines, each a field over the
  posed body (`regionrules.Lines`); `bodylib.cut_field` splits every
  triangle a line crosses, and each triangle near a line is given to the
  side it lies on;
- every vertex on a cut is **marked** (`_EXACT` in the raw file), and
  `refine-body.mjs` leaves a border through marked vertices on its edges.
  A line of marked vertices is a wall: no region is handed a vertex across
  it. The first build had the calf take five millimetres of the thigh at
  the outside of the right knee, where front and back of the thigh part —
  the validator's new check found it.

No vertex of the body moved. The cuts between muscles come after the last
step of the build that moves one, and the file is vertex for vertex the body
he accepted; what differs is where the regions end.

**What was decided on the way, and is put to him at the STOP:**

- *The deltoid's edge is one plane, all round the shoulder.* He named the
  outer end of the collarbone. The corner there is where the deltoid's edge
  meets the collarbone, and an edge drawn clean only in front would have
  left its other half, down the back, in steps. In front it lies within a
  centimetre and a half of where the accepted body had it, where that
  border wandered between 15.5 and 18 cm from the middle.
- *Above the collarbone the trapezius reaches out to the deltoid's edge.*
  The accepted body had a tongue of the shoulder there, three centimetres
  inward along the collarbone; it was a quad of the base mesh, not anatomy.
- *The other borders are `refine-body.mjs`'s as before*: along the arm, at
  the elbow, the deltoid's lower edge, the waistband, the groin, the sides
  of trunk and thigh. Measured by the same rule they are as smooth as a
  loop cut on a plane (0.2 to 0.4 mm from themselves smoothed over 14 mm;
  the knee was 0.5, the chest's edges 0.4 to 0.5, with steps of up to
  2.7 mm). The elbow and the deltoid's lower edge are lines of the rules
  too and could be cut the same way; it was not asked for and is left.
- *`gate-2-b` and `stop-7a` are gone* from `candidates.json`, as the
  handover had it for the next change to the pipeline. Commit `8537f79`
  has both.

**What holds it.** The validator: the chest must end between 69 and 73 %
of the height; each lower leg ends in two straight cuts, within a
millimetre of their planes (0.2 mm); 59 check points for 33 — the
pectoral's edge at the breastbone and under the nipple, both sides of the
knee's cut and of the deltoid's edge, front, top and back. The build: it
stops if a cut has left an edge that is not shared by two triangles, or if
after `refine-body.mjs` an edge of a cut line no longer parts two regions
(with the script as it was, 509 of 1,064 did not). `refine-body.test.mjs`
holds a marked border to the vertex, and the wall with a vertex whose every
neighbour lies on the line.

**Untouched:** `src/core`, `src/storage`, `muscleState.ts`, every golden
file and fingerprint; the contract between the file and the app; the body's
interaction, the stage's size and frame, the flat fallback figure. The
measures of the body read as before; the knee's height, which is read from
the border of calf and thigh, reads 29.8 % for 30.0 %.

**Reviewed** by five read-only readers with a refuter each. The two that
read the cuts and the rules found nothing; eight findings stood, all small
— a test that passed without the rule it was named for, a figure in a
comment, passages in four documents that still gave the old file's numbers
— and all are fixed. Checking the sentence "no vertex moved" found four
that had, by a tenth of a millimetre, which is why the cuts come last.

*Accepted (owner, 2026-11-15).* He checked the addendum on his iPhone, on
the preview build `c80b61d`, and accepted it — the straight edge of the
shoulder included, which was the first of the two things put to him at the
STOP (the deltoid's edge as one plane all round). The second is answered
too: **the elbow and the deltoid's lower edge stay as they are**, borders
`refine-body.mjs` draws and not cuts of the build. Block 7A is closed with
that.

## D168 — The Muskelgruppen card on the Gym hub holds its height while it loads

**Finding (owner, 2026-11-15, on his iPhone; built in block 7C).** On
Bereiche › Gym the card's title "Muskelgruppen" now and then stands there
twice, one copy offset above the other: the upper copy is half cut off and
the lines of text are missing. A moment later everything is right.

*His reading:* while it loads, `MuscleEntryCard.tsx` holds two one-line
placeholders; once loaded, "Kein Training in den letzten 30 Tagen" wraps
onto two lines; the centred block of text jumps by half a line, and iOS
does not fully repaint the old title under the glass surface.

*Read in the code, not reproduced* (the session has no iPhone, and no
browser suite shows it):

- The card is a flex row with `align-items: center` (`.gym-hub__muscles`
  in `gymHub.css`); its text column is centred against the 128px still.
- While the history loads the column holds the title and two no-break
  spaces — `summary` and the range line. Loaded, it holds up to four
  lines: the summary, the trend line `gymHub.muscles.overall`, **which has
  no placeholder at all**, and the range. The summary of an empty range
  (`gymHub.muscles.outside`) is the card's longest string and wraps in the
  column beside the picture.
- So the block changes its height with the load in every state of the
  card, not only in the empty one, and the title moves up by half the
  difference each time. That much is certain. The stale copy fits a
  repaint that misses text which moved under a `backdrop-filter` layer;
  that half is his observation and can only be confirmed on the device.

**What is to hold.** The card has the same height and its title the same
place before and after the load, in every state it has — rated, trained
without a figure, an empty range, nothing to evaluate, never trained, a
failed load — at 320, 360, 393 and 430px (`CLAUDE.md`: "A screen that
loads holds its layout"). A browser check measures the title's position
before and after the load; the repaint itself is looked at on the iPhone
at STOP 7C.

## D169 — The trend lines of the muscle rows stand in one column

**Finding (owner, 2026-11-15, on his iPhone; built in block 7C).** In the
list of Muskelgruppen the line in the row "Trizeps" sits further left than
in the other rows.

*His reading:* `.muscle-row__right` (`muscleModule.css:162`) has no fixed
width (62–172px), and "Zurückgegangen" is wider than "Verbessert".

*Read in the code:* that is what it is. The right column is `flex: none`
with `min-width: 62px` and `max-width: 172px`, so it is as wide as what it
holds — the figure over the state's word — and the chart
(`.muscle-row__chart`, 80px, `flex: none`) stands directly left of it. The
chart's place is therefore the row's right edge less the width of that
row's word, and the three words under a figure have three widths:
"Zurückgegangen", "Verbessert", "Gehalten" ("Declined", "Improved",
"Held").

**What is to hold.** In every row that draws a line, the line stands in the
same column: equal left and right edges across the ten rows, in both
languages, at 320, 360, 393 and 430px, with the longest word and a
three-digit figure. A row without a line (the chip) keeps its room for the
words. A browser check compares the charts' edges.

## D170 — A single observation as a dot on a line reads as an error; block 7C proposes a better form

**Finding and commission (owner, 2026-11-15; proposed and built in block
7C).** With only one measurement a row shows a single dot on a line. It
reads as an error. A better form is to be proposed.

*Read in the code:* this is the rule as written, not a defect of the build.
`Sparkline.tsx` always draws the zero line and, for one observation, the
end point in the middle of the chart and no line — contract §6 ("Ein
einzelner Messwert ist ein Punkt") and `CLAUDE.md` ("one value draws a
dot"). It is reached more often than its name suggests: a group states a
trend from three exercise days with one exercise on two of them (D153), and
its series has one point per training day that already had something to
compare. Bench press on the first and the third day and an incline press on
the second are three exercise days and **one** point. `muscleAnalytics.ts`
already names the case (`single-observation`).

**Commissioned:** a better form for one observation — in the row and in
the muscle sheet's chart, which must agree. Block 7C draws the candidates
with real data, recommends one, puts them to him at STOP 7C and builds what
he chooses; contract §6 and the sentence in `CLAUDE.md` follow his choice.
Until then the dot stays as built. The 7C prompt lists the candidates to
weigh; none is decided here.

## D171 — The exercise catalogue grows to at least ten per group, with a keyword search: block 7D

> **Status note (D175).** The order named below gains a block "Kurve"
> between 5b and 7B.

**Decision (owner, 2026-11-15). Amends the order of D159.**

The catalogue has 49 exercises, five of them loaded by bodyweight and two
assisted. Counted by primary group: back 11, shoulders 7, chest 6,
triceps 6, biceps 5, hamstrings and glutes 5, quadriceps 3, core 3,
calves 2, forearms 2 (the deadlift counts for both of its primaries).

- **The aim** is a really large choice of machine, cable and bodyweight
  exercises for all ten groups, at least ten per group.
- **Existing ids stay as they are** — ids, roles, load types and the
  English record names of the 49, as `catalogue.test.ts` pins them.
- **Every new exercise** gets a name in German and English, a detail, its
  roles, its equipment and its load type; its roles are pinned in
  `catalogue.test.ts`.
- **A keyword search**, in the workout and where a plan is put together.
  It searches the name, the detail, the muscle group with synonyms (Bauch,
  Rumpf, Core, Abs; Po, Gesäss; Beine), the movement (drücken, ziehen,
  rudern, beugen, strecken, heben) and the equipment (Maschine, Kabel,
  Kurzhantel, Langhantel, Eigengewicht). Case and umlauts do not matter and
  the beginning of a word is enough: "zieh" finds every pulling exercise.
  Tests for "bauch", "ziehen", "maschine" and "eigengewicht".
- **The list of exercises is shown to him on the STOP page** of the block.
- **A block of its own, 7D**, after 7C and before 9, from
  `docs/wp3/prompts/prompt-7d-uebungskatalog.md`. The order from here:
  **5b, 7B, 7C, 7D, 9, and the tidy-up last.**

Two things this does not change, said here because the request touches
them. `CLAUDE.md` lists "no exercise database" among what the app does not
do: the catalogue stays what its header says — code that ships with the
app, no external database, no API, no pictures, no instructions — and 7D
words that line so that it says so. And nothing is inferred from a name
(the catalogue's second property): the movement and the search words of an
exercise are written down per entry, like its muscles.

## D172 — Stage 5b: how the metric's era is carried and read, and that no golden file moved

**Decisions of the block (2026-11-15), within D150.** The design, with every
case, is `docs/design/wp3/stage5b-kennzahl.md`; these are the choices it made
that D150 left open.

- **The marker is `scoring.gymMetric = { id, repsDivisor, comparison }`.**
  One field for the whole metric rather than a flag and a constant apart:
  the divisor a day was scored with and the rule its window was compared by
  travel with the day, so a later build that changes either starts an era of
  its own and cannot reach a day already scored. `gymMetricOf()`
  (`core/gym/metric.ts`) is its one reader.
- **A field that is present but unreadable still marks the era.** A restored
  file is not validated field by field: a divisor that is not a positive
  number reads as 30, a comparison that is not `firstLast` as `median`, and
  nothing throws — a throw in a load step would stop the app from opening on
  every retry. A value that is not an object is no marker, and the
  activation step then writes a real one.
- **The median is a switch inside the field, not an era of its own**, and it
  is built and on. `GYM_COMPARISON_CONFIRMED` in `core/config/constants.ts`
  stays `false` until the owner confirms the median at STOP 5b.
  `exerciseSpans()` is the one place that reads the switch, and tests hold
  that the rule a snapshot names is the rule that runs — in the pure
  function and through the rating replay (CLAUDE.md, "wire the shape to the
  thing it governs"). If he declines, the constant's `comparison` becomes
  `firstLast`, the new golden files are frozen again, and a device that has
  already loaded the preview needs a freshly imported backup, because its
  snapshot carries the switch it was written with.
- **The score is computed as an integer**, `load × (repsDivisor + reps)`. It
  orders exactly as `load × (1 + reps ÷ repsDivisor)` and every ratio of two
  scores is the same, so two identical sets compare equal without a float
  deciding.
- **The fixed order is bound to the era, so no golden file was frozen
  again.** D150 allowed one Gym golden file to change its row order. It did
  not have to: the old metric's list is still built by the old function from
  the sets in index order, and only the new metric sorts — the exercise-days
  by date and exercise id (code-unit order, the same on every device), a
  day's sets by set order, creation time and id. The roles of an
  exercise-day are those of its first set in that order; of two sets with
  the same score the earlier is named, then the heavier.
- **The existing profiles were already pinned to the old metric.** The
  prompt expected `currentProfile` to pick the field up from
  `buildConfigSnapshot()`. The fixture profiles write their snapshots by
  hand and never go through it, so the first proof needed no change to any
  fixture: `git diff 16c520c -- .github/fixtures` shows additions only, and
  every fingerprint in `domainOutputs.test.ts` is the one it was.
- **The rating replay keeps one track per metric** — the exercise-days under
  that metric, the three pointers, the cache — and a day reads only the
  track of its own snapshot's metric. A history has one track before the
  update and two after it, never one per day;
  `replayPerformance.test.ts` holds its four bounds unchanged.
- **The service reads the sets once and hands them out per metric**
  (`ExerciseDaySource.under(metric)`), and a history says which metric it
  was built under (`GymHistory.metric`). No screen chooses one.
- **Eight assertions in `gym.test.ts` and `gymScoring.test.ts` were
  restated, none loosened.** They build a device through the services, and
  such a device now carries the field from its first snapshot. Each states
  the strength score for that device, and the old value for the same
  history with the field taken off, the way a device before the update
  holds it (`fixtures/legacyGymMetric.ts`).
- **`planEquivalence.test.ts` runs in both eras**: the old one within the
  bounds it had, the new one exact to the last bit — the fixed order is what
  lets a planned and a free workout with the same sets replay to identical
  floats.

**Why the screens show the new figures for the whole range from the update
day.** It is D150's "each scored day computes its whole window in that day's
metric" applied to today, and it is neither stored nor scored. The rating's
days before the boundary never read it.

## D173 — Stage 5b: the warm-up mark in the set row, and what a marked set is left out of

> **Status note (D175).** The set's number stays the control. Since STOP 5b
> a hint under the sets says where it is, until a set has been marked once.

**Decisions of the block (2026-11-15), within D151.**

- **The set's number is the control.** Tapping the "1" of a row marks set 1
  as a warm-up set: the number is a button with a name ("Aufwärmsatz: Satz 1
  von Bankdrücken"), a pressed state and a 44px target. A row already
  carries two fields and the remove control; a fourth control beside them
  does not fit at 320px in pounds, and a switch on a line of its own would
  have made every set — the unmarked ones included — a line taller. Marked,
  the row says **"Aufwärmsatz"** in a word above its fields, so colour is
  not the only carrier, and the number takes the tint of a chosen option
  (contract §5).
- **Under 360px the number's cell stays 20px wide**, as it was before the
  stage, and the target grows to the left instead, so "181.9" still fits
  the weight field in pounds. Measured by `wp3-stage5b.mjs` at 320, 360, 393
  and 430.
- **The field is `warmUp: true` or absent, never `false`.** Taking the mark
  off removes the field, so a set that was never marked and one that was
  unmarked are the same record, and so is their backup.
- **"Satz hinzufügen" copies reps and weight and not the mark**: the set
  after a warm-up is usually the work.
- **"Zuletzt" names working sets only**, and passes over a day on which the
  exercise had warm-up sets only — the line is the suggestion for the next
  working set, and a warm-up weight is not one.
- **"Bester Arbeitssatz" in the workout is the service's answer**
  (`SessionExercise.bestSetId`), in the metric the screens read today — the
  one the exercise detail and Muskelgruppen name the same day by, so a
  workout of yesterday opened on the update day never names a marked set
  either. The screen used to compare `reps × the number typed`, which for a
  bodyweight exercise was not the set the score took. With warm-up sets only
  it reads "Noch kein Arbeitssatz."
- **An exercise with warm-up sets only is no data, never a zero**, and
  Muskelgruppen says why: a range whose sessions hold warm-up sets only
  reads "In den letzten 30 Tagen sind nur Aufwärmsätze eingetragen. Gewertet
  wird der beste Arbeitssatz." — the `unscored` absence of
  `muscleGap.ts` with the reason named, not a sixth absence.
- **Read as the owner meant them.** "Ohne dass sie zählen": a warm-up set
  does not count for the metric and will not count for the work volume
  (7C); it opens the session and counts for the week like any set (D128).
  "Pyramiden — eigene Entscheidung": no rule and no detection. The sets of a
  pyramid are working sets unless he marks the light ones by hand, and the
  one with the highest score is the day's value — under the strength score
  that is the heavy set, where `reps × load` named the light one.
- **Words.** "Bester Arbeitssatz" wherever the best set was named, and the
  sentence that explains the value carries no formula: "Der Wert einer
  Übung ist ihr bester Arbeitssatz des Tages. Mehr Gewicht und mehr
  Wiederholungen zählen beide."
- **What still counts every set**: the week's attendance, the share of a
  plan that is done ("Training läuft, 67 % erledigt") and the number of
  sets a session shows. They say what was done, not what is scored.

## D174 — Stage 5b: a backup made by the live build is the trial run and the owner's import file; what the numbers showed

**Decisions of the block (2026-11-15).**

- **No data with Gym sets exists in either repository**, on any branch or in
  the history: three files of the RC2 era
  (`.github/fixtures/rc2-export.json`, its copy and `rc2-synthetic.json`)
  hold sport sessions and not one set, and `Momentum-preview` holds build
  output only. The owner attached no backup. **The run with his own data is
  missing**, and STOP 5b says so.
- **The trial run's backup is made by the live build itself.**
  `scripts/verify/stage5b-live-backup.mjs` drives `e30becd` — built in a
  worktree, served on a port of its own — through its onboarding, its
  workout screen and its export, on a clock that moves day by day. Nothing
  is written to its database from outside, so the file is what a device
  before the update really holds: one snapshot without the one-day window,
  without the end of Food and without the metric, and sets without a
  warm-up mark. Seeding the stores directly would have tested this build's
  idea of the live build's data.
- **The same file is the owner's import file**, as he asked for one:
  `docs/wp3/stage5b/momentum-pruefdaten-5b.json`. Five weeks of push, pull
  and legs, 12 October to 15 November 2026, 194 sets, written as double
  progression in 6 to 12 reps, with the cases the metric was changed for —
  the weight increase after rising reps (Bankdrücken), a light day
  (Kniebeuge), a pyramid (Latzug), a drop set (Pushdown Seil), a bodyweight
  exercise over two weight entries (Klimmzüge), and a light first set
  before the bench and the squat, unmarked, for him to mark. Every figure
  is invented. The last session is on the day the file was made, so that
  his check does not run into a training break.
- **What he will read is pinned twice.** `stage5bImportFile.test.ts` holds
  the file's shape, that its import followed by one load writes exactly one
  snapshot with all three eras, and the figures of the checklist.
  `scripts/verify/stage5b-import-check.mjs` imports the file into the live
  build and into this one through their own "Backup importieren", day by
  day from 15 to 21 November, and reads the screens. The live build offers
  7 and 30 days and this build 30 and 90 (D164), so 30 days is the range
  the two are compared on.
- **The step is larger than the review estimated** (about 50 points in the
  target at most, about −26 in the rating after a week). The replay: −197
  in the target and −42 in the Gym rating after a week for the trial run's
  strict double progression; −123 to +14 and −37 to +9 over seven update
  days of the sixteen-week profile. The cause is the curve, which the stage
  may not touch (review risk 10): under `reps × load` every added rep read
  as +8 to +17 %, under the strength score it reads as +2 to +3 %, and the
  same curve turns the smaller change into a lower performance level. The
  rating then settles where the new target stands. **Whether the curve is
  set anew is put to the owner at STOP 5b, for a block of its own**;
  nothing under `src/core/scoring/` was changed.
- **A break after the update can cost a tier.** Abstinence decay removes
  the progress inside the tier held when the episode began, and the lower
  rating may hold the lower tier at that moment — 700 against 560 in the
  trial run. Existing behaviour, recorded because the stage makes it
  visible; not changed.
- **The median, in numbers.** It keeps one light day at the end of a window
  from deciding the window (chest, sixteen-week profile, 30 days: −8.0 % by
  last against first, +1.0 % by the median), and it shows a steady rise at
  two thirds to three quarters of its size (trial run, 30 days: +4.6 %
  against +7.2 %). With four or five exercise-days in a window k is 2 and
  the "median" is the mean of two days: a light day among the first two
  lowers the baseline and makes a rise look larger (quadriceps, trial run,
  read on 17 November: +7 % against +5 %). The owner decides at STOP 5b
  (D150).
- **Line or bars.** The exercise detail keeps its bars in the build. The
  line by the contract's §6 is `ExerciseLineChart.tsx`, loaded only on the
  dev server under `?chart=line` and absent from the production bundle:
  each day as its change since the first day shown, the zero line that day,
  the shared scale of 12 % widened in steps of six where a series goes
  further, the end value right of the plot. Three series at 393 and 320:
  `docs/design/wp3/stage5b/linie-oder-balken-*.png`. The recommendation at
  the STOP is the line: under the new metric a week's change is two or
  three percent, and bars from zero stand almost level.

## D175 — STOP 5b: accepted on the iPhone; the median stands, the exercise detail draws a line, a hint says where the mark is, and the curve gets a block of its own

**Decision (owner, STOP 5b, 2026-11-15).** He checked the preview
(`Momentum-preview` `7e0572f`) on his iPhone with the import file — points
3 to 9 of the checklist, the preview only — and found nothing: "alles ok".
His four answers, and what each became:

1. **The median stands.** `GYM_COMPARISON_CONFIRMED` is `true`. The switch
   stays wired, and changing the comparison again is a decision and an era
   of its own (D150, D172).
2. **The exercise detail draws a line, not bars** (contract §6). Built in
   the same session: each day as its change since the first day shown, the
   zero line that day; the scale of the muscle rows, 12 % to the edge,
   widened in steps of six where a series goes further and never cut off;
   the end point in the state of the end value, the value right of the
   plot; one day a dot and no value. The table a screen reader gets gains
   the change since the first day. It replaces D163's bars for this chart
   and keeps their reason — a small change must look small.
3. **The curve is set anew in a block of its own, "Kurve", directly after
   5b and before 7B** — if possible inside the era of 5b, because nothing
   of that era is released yet. There is no backup with real data to
   measure on. The aim, in his words: whoever manages one rep more every
   week and then more weight, as in the import file, does not stand lower
   after the update than before. **The colour scale on the body belongs to
   the same block**: full strength comes at 12 % today, and under the new
   metric the import file's groups all lie between +3 and +7 %. A design
   with the numbers old against new comes first, then the code:
   `docs/wp3/prompts/prompt-kurve.md`. The order from here: **5b, Kurve,
   7B, 7C, 7D, 9, and the tidy-up last** (amends D159 and D171).
4. **The set's number stays the control, and a hint says where it is**
   until a set has been marked once: "Tippe auf die Satznummer, um einen
   Satz als Aufwärmsatz zu markieren." Whether he would have found the mark
   unaided he could no longer judge, having read the report.

**How the hint is built.**

- It stands once in a workout, under the sets of the first exercise that
  has one — not beneath every exercise — as an 11px caption, and only where
  a set can be marked: not on a draft, not on a closed day.
- "Until I have marked a set once" is an event, not a state: a mark taken
  off again must not bring the hint back. So the first mark is recorded,
  `settings.warmUpMarkUsed`, the way `acknowledgedRankId` records that a
  promotion was seen — a fact about what happened, read by nothing that is
  scored, and no config snapshot. Deriving it from "some set carries the
  mark" would have shown the hint again to someone who tried the mark and
  took it off.
- It travels with a backup like the rest of the settings record; an older
  build keeps the field and never reads it. `SCHEMA_VERSION` 5 and
  `BACKUP_FORMAT_VERSION` 3 are unchanged.
- A device that marked a set before this build — the owner's preview —
  shows the hint until its next mark.

**Two things about the line, said to him rather than decided for him.**

- The figures above the chart compare the last day with the one before;
  the chart's end value compares the last day with the first day shown. So
  the two can differ, even in sign: a day that fell back from a peak still
  stands above its first day. Both are true statements about named days.
- One day is a dot. D170 asks block 7C for a better form of a single
  observation in the row and the sheet; the exercise detail is now a third
  place it applies to.

**What the prompt for "Kurve" fixes, so that the block cannot drift.** The
two constants of the curve are read when the module loads, not from the
day's snapshot, so changing them would revalue every past day: the block
may not touch them and has to carry Gym's value in the snapshot, in the era
of 5b. The five properties of D101 stay as they are, for every domain;
what becomes Gym's own, in its era, is the one value D99 allows to be
tuned — an amendment to D101 the block records. Running may not move on
any day. The weakest tint stays 0.3 (D167) and the band stays where it is
(D153). The scale of the rows and of the exercise detail is shown and
asked about, not changed.

## D176 — The exercise detail states two changes under one word; block 7C makes it one figure, or two that are each named, the same in the sheet

**Finding and commission (owner, 2026-11-15, at the start of block "Kurve";
built in block 7C).** The exercise detail shows two changes: at the top the
last day against the one before, at the line the last day against the first
of the range — for the import file's bench press "+3 %" and "+4 %". Either
a single figure, or two that are unambiguously named, and the same in the
muscle sheet and in the exercise detail.

*Read in the code:* that is what it is, and D175 had said it to him rather
than decided it ("Two things about the line").

- `ExerciseDetail.tsx` prints `comparison` — `history.comparisons`, the
  latest day against the previous day of the same exercise — under
  `gym.detail.change`, "Veränderung", beside "Zuletzt" and "Davor". The
  exercise list under the muscle rows prints the same figure.
- `ExerciseLineChart.tsx` draws each day as its change since the first day
  shown and prints the last of them beside the end point, with no name of
  its own; only the table a screen reader gets names its column,
  "Veränderung seit dem ersten Tag".
- Bench press in the import file, the 30 days to 15 November: 9 × 60,
  10 × 60, 8 × 62.5 and 9 × 62.5 kg. Against the day before that is +2.6 %,
  shown "+3 %"; against the first day of the range +4.2 %, shown "+4 %".
  Both are true statements about named days, and nothing on the screen says
  which is which. They can differ in sign: a day that fell back from a peak
  still stands above its first day.
- **A third figure is on its way to the screen.** The muscle sheet lists a
  group's exercises with "their change", which the 7C prompt defines as the
  change in the chosen range that enters the group's figure — the median of
  the exercise's last days against the median of its first (`exerciseSpans`).
  For the same bench press and range that is +1.5 %, shown "+2 %", and
  therefore "Gehalten". Left alone, one exercise would read +3 %, +4 % and
  "Gehalten" in three places.

**What is to hold.** Wherever the change of one exercise is printed — the
head of the exercise detail and the end of its line, the exercises of a
group in the muscle sheet, the exercise list under the rows while it exists
— either **one** figure, the same in each place and resting on the same
comparison, or **two that each say what they compare** (the day before; the
range), under the same two names in the sheet and in the detail. No figure
stands under the bare word "Veränderung" beside another that means
something else, and state and colour follow the figure they stand with.

Block 7C decides which of the three figures remain, draws both forms with
real data, builds the one it recommends in the sheet and the detail
together, and puts the choice to the owner at STOP 7C; contract §6 and §9
follow. Until then the exercise detail stays as built.
`docs/wp3/prompts/prompt-7c-muskel-sheet.md` carries it: section 5, "Ein
vierter Befund", and step 6, point 4.

## D177 — Block "Kurve": in the Stage 5b era the curve's one value is Gym's own — every three points multiply the odds by four — and "not lower than before" is read on every day

**The aim (owner, STOP 5b, D175).** Whoever trains as in the import file — a
rep more every week and then more weight — does not stand lower after the
update than before. Stage 5b had left him lower: the metric reads a week's
progress as two or three percent where `reps × load` read ten and more, and
the curve of the constants calls +2.5 % a level of 586. The block re-tunes
the one value D99 allows — how many percentage points of change multiply
the odds by four — for Gym, inside the era of Stage 5b, and nothing else.
Design and every number: `docs/design/wp3/kurve.md`.

**How "not lower than before" is read.** *Before* is the same history had
Stage 5b never been: the best set by `reps × load`, the last day against
the first, the curve at ten. *After* is the Stage 5b metric and the
candidate, from the same update day. Three readings were weighed — on every
day from the update, on average over the days after it, and where the
rating settles — and **the first is the one held**: on no day of the ninety
after the update may the Gym rating stand lower. It is the strictest of the
three and the only one a person can check on a phone: he looks at a number
on a day, not at a mean. The old metric is a saw-tooth with a peak on the
day before a weight goes up; the reading takes those peaks as they are.

It is held for **a history of five weeks or more**, which is what the
import file is. With the update inside the first five weeks both windows
are two to five weeks old and the "before" is the old metric's first peak;
no candidate meets the aim there (the steepest weighed, 2, stands up to
2.4 points lower; 3 up to 14.4, for at most seventeen days). The number is
a test, so that the reading is not taken for more than it is.

**What it is measured on.** The import file
(`docs/wp3/stage5b/momentum-pruefdaten-5b.json`, five weeks) and the same
diary continued by its own rule for forty weeks
(`fixtures/progressionProfile.ts`, typed from
`scripts/verify/pruefdaten-plan.mjs`), with the update on each of the 155
days from the sixth week to the twenty-seventh. Lowest difference new − old
on any day, update days with a day half a point or more lower, and where
the rating settles (old: 930.7):

| Value | Lowest on any day | Updates with a lower day | Settles at |
|---|---|---|---|
| 10 (Stage 5b) | −54.2 | 155 of 155 | 915.1 |
| 8 | −32.8 | 155 | 931.1 |
| 6 | −18.2 | 105 | 949.3 |
| 5 | −10.9 | 64 | 958.5 |
| 4 | −4.5 | 14 | 966.9 |
| 3.5 | −1.9 | 8 | 970.6 |
| **3** | **0.0** (+0.0002) | **0** | **973.7** |
| 2.5 | +0.1 | 0 | 976.3 |
| 2 | +0.1 | 0 | 978.2 |

**The value: 3.** The flattest of the candidates that meets the aim in that
reading. +3 % is the 800 that +10 % was. On the import file's own day,
imported and loaded once: level 952 for 884, target 971 for 930, Gym rating
833.1 for 831.7, Boss 759.5 for 758.8 — where Stage 5b's curve gave 711,
826 and 828.0. One rep more at ten reps multiplies the odds by 3.2, where
the old metric and curve made 4.0 of it: a rep is worth a little less than
it was, and the rating is nevertheless never lower because the day a weight
goes up no longer reads as a fall of a sixth.

**What comes with it, said plainly.**

- In the long run he stands higher than before, not level: 974 where the
  old rules settled at 931. Level would be 8, which leaves him up to 33
  points lower for three months first.
- Weight is worth what reps are worth: 2.5 kg more at 100 kg is +2.5 %
  under either metric, odds × 1.4 on the old curve and × 3.2 at three.
- The other side, on the same diary without progress: the same sets every
  week stay at level 500 and rating 700.0; an ordinary up and down of one
  rep moves the rating between 682 and 734 (old: 675 to 716); a single
  light day and a whole light week move nothing, where the old rules fell
  to 636.6 and 581.9; one rep less for good goes down to 543.5 (old:
  526.0).
- The scale has little room at the top: strict double progression reads
  +9 to +13 % in its windows and scores about 990.

**Amendment to D101.** The five properties stay shared and are not
negotiable per domain. **The one value D99 allows to be tuned may be a
domain's own, in an era of its own, carried in that domain's snapshot.**
Gym's is `scoring.gymMetric.curveDecadePercent` from the Stage 5b era on
(D178). Running's is the constant, ten, on every day, and would need a
decision and an era of its own to become anything else. The curve is still
one function: `mapPerformanceChangeToScore(change, decadePercent?)`, one
expression, no table, no branch, no cap; without the argument it computes
with the constant's rate, bit for bit as before.
`TRAINING_RATING.CURVE_ODDS_PER_DECADE` and `CURVE_DECADE_PERCENT` are not
touched: they are read when the module loads, and changing them would
revalue every day ever scored.

*One wording of D101 put right:* it calls the symmetry exact. In algebra it
is; in the stable floating-point form the two sides agree to within one
unit in the last place of a double (2⁻⁴³ at 1000). That was so before this
block, and the tests now hold exactly that for every candidate.

**Not confirmed yet.** `GYM_CURVE_CONFIRMED` is `false` until the owner
confirms the value at STOP Kurve; 4 and 2.5 are laid beside it with their
numbers. If he chooses another, the constant changes, the seven golden
files below are frozen again, and a device that has loaded this preview
needs the import file again (D178).

**What moved.** No day before the boundary of the era, on any device, and
no day of Running — held by `gymCurveEra.test.ts` over four seeded
histories, five update days and three builds side by side. The aim itself
is `gymCurveGoal.test.ts`. Under `.github/fixtures` seven `stage5b-*.boss.json`
were frozen again; `scripts/verify/kurve-golden-diff.mjs` holds that only
the level and what follows from it moved, and
`docs/design/wp3/kurve-golden.md` is the record. In the profile under the
metric from day one the promotion to master is confirmed eight days
earlier; no rank is gained or lost.

**Seen and left as it is** (D174): a break after the import file still ends
at 700.0 on its fourteenth day, as under the old rules, because the rating
at three holds the same tier when the break begins. Under Stage 5b's curve
it had ended at 560.0, a tier lower. That abstinence decay can cost a whole
tier is existing behaviour and not this block's.

## D178 — Block "Kurve": the value travels in the marker of Stage 5b; a marker without it is the curve as it was, and nothing backfills it

**Where the value stands.** `scoring.gymMetric.curveDecadePercent`, a field
of the marker of Stage 5b beside `repsDivisor` and `comparison`. Not a field
of its own beside the marker: the curve is set anew *because* the metric
reads progress smaller, the two are released together, and inside one
object no snapshot can carry the new curve without the new metric. One
field means one boundary on every device the live build left, written by
the step that already exists. Everything a Gym day of the era was scored
with — what a set is worth, how a window compares, how a change becomes a
level — travels in one object with that day (D172 argued the same).

**Two readers, one module** (`core/gym/metric.ts`). `gymMetricOf()` stays
what it was, `{ repsDivisor, comparison }`: the screens read it, and no
screen has any business with the curve. `gymCurveOf()` beside it returns
the value or `null`. A value that is not a positive finite number — a
restored file is not validated — is no value. Nothing throws.

**Where it is read.** `buildGymRating()` asks `gymCurveOf()` of each day's
own snapshot and hands the value to `performanceScore()`. The track of the
replay — the exercise-days, the three pointers, the cache — is keyed by the
metric **and** the curve (`gymScoringKey()`), so a window computed under
one curve is never handed to a day of another. The reference day and a day
outside the history take the track of that day's snapshot, so the level and
the target on the Gym screen come out of the same calculation. The value in
the snapshot is what runs: a test writes values this build does not ship
into a snapshot and the replay follows them day for day; the constant
beside `GYM_METRIC` is only what the step writes.

**A snapshot is in one of three states**: *before* (no marker), *metric
only* (the marker without the value), *complete*. **A missing value is the
earlier state — the curve at ten — never today's.** A marker without the
value exists in one place, a database a Stage 5b preview has loaded: the
owner's preview. Its days were scored with the new metric and the curve at
ten, and replay so.

**The activation step** is the one of Stage 5b, `ensureGymMetricEra()`,
keyed on the data as before — now on whether the snapshot in force carries
the whole marker:

- a device the live build left gets metric and curve in **one** snapshot,
  the same one the P8 and Food steps of that load wrote; one boundary;
- a device a preview left gets the value **added to the marker it has**,
  effective today, its divisor and comparison carried as they were; the
  days between its two boundaries keep the curve at ten;
- a second load writes nothing, on either;
- a snapshot dated later is completed at its own date; a boundary written
  on a clock that was ahead moves to today; one the local date has merely
  moved back across is kept, and `ensureCurrentSnapshot()` writes such a
  day with the field **as the stored snapshot in force on that day has
  it** — absent, or without the value — where before it only knew "absent".

**Why the value is not written into the preview's snapshots**, although
that would leave every device with one boundary: a snapshot says what its
days were scored with, and those days were scored with the curve at ten —
on a preview, but scored. "Never backfill" has no exception for a database
only the owner holds. Importing the block's file gives him a device with
one boundary, which is what his check compares anyway.

**A snapshot that names another value than this build's is complete.** The
step leaves it alone. The next configuration write compares the live
configuration with the snapshot in force, as it does for every field, and
carries this build's value from that day on. That is the forward-only rule
with nothing added — and it is why, if the owner chooses another value at
the STOP, a device that has already loaded this preview keeps the first
value for the days it was written for and should import the file afresh.

**What did not change.** `SCHEMA_VERSION` and `BACKUP_FORMAT_VERSION`: the
field is optional inside an object that already travels. The three reports
of Stage 5b regenerate byte for byte from a device with the marker without
the value (`stage5bReport.test.ts` is pinned to it), and the four tables of
the Kurve report came out byte for byte the same with the candidate written
into the snapshot as they had with it handed in from outside, before the
mechanism existed.

**Tests restated, none removed or weakened.** `metric.test.ts` (the
snapshot's marker has four fields), `gymScoring.test.ts` (+10 % in both
windows is 800 before the era and for a marker without the value, 990
under the complete marker), `gymMetricEra.test.ts` (the update day's level
and each day of the era are the pure windows mapped by the value the
snapshot names; the preview device keeps the curve as it was). And one
browser suite, found by the closing run of all of them:
`scripts/verify/wp3-stage5b.mjs` compared the update's marker with the
three fields Stage 5b wrote — the three are held as they were, and the
fourth in a check of its own (357 checks where there were 356).

## D179 — Block "Kurve": a tint on the body is full from 8 %

**Why it moves.** A tint starts at three tenths of its full strength where
the held band ends, at 2.5 % (D153, D167 — neither is touched), grew evenly
and was full at 12 %. Under the metric of Stage 5b a month of training
reads +3 to +7 % in a group, where the best set by `reps × load` read
+10 % and more. On the scale to 12 % all of that stood in the pale lower
half: with the import file at 30 days the chest at +3 % stood 20.7 ΔE from
the same chest held and the calves at +7 % 36.9 — less than twice as far,
and to the eye one shade of pale green over the whole body.

**The value: full strength from 8 %.** Five upper ends were measured on the
dev harness (`#/dev/body?tintTo=`, `scripts/verify/kurve-tint-shots.mjs`),
the chest against the same chest held, in ΔE:

| Upper end | +3 % | +5 % | +7 % | +10 % |
|---|---|---|---|---|
| 12 % (until now) | 21.8 | 30.7 | 39.9 | 51.9 |
| 10 % | 22.2 | 33.7 | 45.0 | 58.5 |
| **8 %** | **23.6** | **38.7** | **52.8** | **58.5** |
| 7 % | 24.3 | 43.1 | 58.5 | 58.5 |
| 6 % | 25.5 | 49.1 | 58.5 | 58.5 |

At 8 % the changes the metric produces span the scale and +7 % is still
below full, so +7 % and +10 % can be told apart; at 7 % and 6 % they
cannot. The strengths are 0.36 at 3 %, 0.62 at 5 %, 0.87 at 7 % and 1 from
8 %. On the screen itself, the import file at 30 days: the chest at +3 %
stands 21.3 ΔE from held and the calves at +7 % 49.1.

**What stays.** `TINT_STRENGTH.min` 0.3 and `fromPercent` 2.5; the three
neutral tones, the light, the model, the still on the Gym card. A strength
still comes from one place: `stateIntensity()` takes the scale's upper end
as an argument, which no screen hands in — the dev harness does, to try
other upper ends on the same formula instead of a copy of it.
`farbregeln.mjs` passes with its rules and its examples as they were
(322 of 322): the chest at +3 % stands 23.9 ΔE from held, the quadriceps at
−3 % 20.4, and +7 % is greener than +3 % (a* −45.2 against −21.3).
Contract §7 and `CLAUDE.md` carry the new number.

**Asked at the STOP, not changed.** The scale of the rows and of the
exercise detail (`SPARK_SCALE`, `LINE_SCALE`, 12 %) and the held band
(−2 to +2 %), with the owner's aim that one rep more at the same weight
reads as progress up to twelve reps and what either way of meeting it does
to small falls (`docs/design/wp3/kurve.md`, sections 10 and 11).

## D180 — STOP Kurve: accepted on the iPhone; three stands, the tint is full from 8 %, the rows and the exercise detail go to 8 %, and the held band becomes one-sided

**Decision (owner, 2026-11-15, at STOP Kurve).** He accepted the block
("STOP Kurve: abgenommen") and answered its four questions. His line on the
check reads "iPhone (Vorschau, Datei vom [16./17.]11.): [alles ok" — the
brackets as he sent them; it is read as nothing found, and he was told so.

**1. The curve's value is three.** `GYM_CURVE_CONFIRMED` is `true` (D177).
Nothing computed changes: the value was built and on. A snapshot written
with three keeps three for the days it covers; changing it again would be a
decision and an era of its own.

**2. A tint on the body is full from 8 %.** As built (D179).

**3. The scale of the rows and of the exercise detail goes to 8 % with it.**
`SPARK_SCALE` and `LINE_SCALE` are 8 where they were 12, and the exercise
detail widens in steps of four where it widened in steps of six. 8 % is the
change at which a tint is full, so the body and the rows speak on one
scale. A row's line stands 3.4 pixels above its zero line at +3 % and 7.9
at +7 %, where it stood 2¼ and 5¼ — its half height is nine pixels, not
the twelve the design and the STOP report had counted with; the shares
they named, a quarter to somewhat over a half, were right. What it costs:
at 90 days more rows stand at the edge, where the number beside the line
says how far they went. The sheet's chart of block 7C takes the same scale
(contract §6).

**4. The held band is one-sided, and the legend says so.** His aim at the
start of the block: one rep more at the same weight reads as progress,
always, up to twelve reps. Under the strength score one rep more is
`1 ÷ (30 + reps)`: +2.50 % from ten to eleven, shown "+3 %", and +2.44 %
from eleven to twelve, shown "+2 %" — which the band of D153 called
"Gehalten". Of the two ways the design laid out (section 11) he chose the
one-sided one:

| | Held | A rise counts from | A fall counts from |
|---|---|---|---|
| D153, until now | −2 % … +2 % | +3 % | −3 % |
| **D180** | **−2 % … +1 %** | **+2 %** | **−3 %**, as before |

- One rep more is then progress at every rep count (+1.5 % or more up to
  thirty-six reps). One rep less is a decline up to ten reps and held from
  eleven, exactly as before. A symmetric ±1 would have made every missed
  rep a decline, which is the twitchiness the band exists against.
- It is still the one place: `trendOfShown()` in
  `features/gym/muscleState.ts`, read by the body, the flat figure, the
  rows, the hub's card, the trend above the rows, the exercise list and
  detail and the golden test. The state still follows the shown whole
  percent, so figure and colour cannot part.
- **The legend explains it at the two figures that differ**: "Ab +2 %.
  Schon eine Wiederholung mehr zählt als Fortschritt." and "Ab −3 %. Eine
  kleine Schwankung nach unten zählt noch nicht als Rückgang." A sentence
  of its own under the five states was tried first and slid below the
  visible part of the sheet on a 320-pixel phone; at the rule it is read
  where the question arises. On that phone the sheet's last line — what an
  exercise day is — now stands below the fold and is reached by scrolling
  the sheet; `farbregeln.mjs` measures it there.
- **The tint's scale does not move for it** — a reading of mine, and a
  departure from what the design expected. The design said the start of
  the scale would move from 2.5 % to 1.5 %. That would have made +3 % a
  strength of 0.46 where the owner had just accepted 0.36, and every small
  rise greener. Instead a rise shown as "+2 %" takes the weakest strength,
  0.3 (D167), as +2.5 % does, and the scale from 2.5 % to 8 % is the one he
  saw. The strength stays a matter of the size of a change alone; which
  side counts from where is the band's. A fall still begins at −2.5 %.

**What moved.** No rating, no Boss point, no fingerprint: the band is
presentation and `src/core` knows none of it. In the golden files the one
column a change to the colour rules may move did move (D164 had foreseen
it): 24 states in seven `stage5b-*.gym.json` went from "unchanged" to
"improved", each at a shown +2 %, and nothing else — held by
`scripts/verify/band-golden-diff.mjs`, which also holds that in all eleven
golden Gym files every rated group's state is the one-sided band's reading
of its figure (358 groups). `kurve-golden-diff.mjs` compares its own two
commits from now on, so it stays the proof of the curve's re-freeze.

**On the import file of the check** the ten group figures and their states
are what they were — every group stands at +3 % or more. In the exercise
list three exercises that read "Gehalten" read "+2 %" in green: Kniebeuge,
Wadenheben and Bizeps-Curls. Langhantelrudern (0 %) and Latzug (+1 %) stay
"Gehalten". In the profiles counted for the design three of twelve
exercises change in the long profile too, and two groups of the
sixteen-week profile under the metric from day one at 30 days.

**Tests restated, none removed or weakened.** `metric.test.ts` and
`gymCurveGoal.test.ts` (the flag is true); `muscleState.test.ts` (the
band's table with both of its edges, the two constants, and one rep more
and less at every rep count from 1 to 20); `gymHub.test.tsx` (held at
+1 %, a rise at +2 %, held at −2 %); `Sparkline.test.ts`,
`ExerciseLineChart.test.ts`, `ExerciseDetail.test.ts` and
`exerciseDetailChart.test.tsx` (every statement held on the scale of 8 and
the step of four); `bodyVisuals.test.ts` (a rise shown as +2 % takes the
weakest strength, and the accepted scale is where it was). Three browser
suites state the new rule where they stated the old one, none with a check
fewer: `farbregeln.mjs` (the fixture's rising edge at +2 % and +1 %, the
held figure within −2 to +1, the smallest rise on the body at +2 %, the
legend's words), `gym-muscles.mjs` and `design-system.mjs` (the band, and
the line's scale and step).

**For 7C** (D176): the third figure of the bench press in the import file,
the change in the range that enters the group's figure, is +1.5 %, shown
"+2 %" — "Gehalten" when D176 was written, "Verbessert" now. The finding
stands: one exercise would still read +3 %, +4 % and +2 % in three places.
`prompt-7c-muskel-sheet.md` carries the scale and the band as decided.

## D181 — Block 7B: the measuring display — a tool in the app, switched on in the settings, outside the app's data

**Decision (2026-11-16, block 7B; whether it stays in the release is the
owner's, asked at STOP 7B).** Every statement about "smooth" and "fast" is
to be measured on the owner's phone (D155, D161). He has no Mac, so there
is no remote inspector: the only way to those numbers is a display in the
app itself. It was built before anything else in the block, and every later
change was measured with it.

**What it shows.** The load from opening Muskelgruppen to the first picture
with the model, as one figure and in three legs that add up to it — the
viewer's code, the model, the first picture — and for code and model where
the browser says the file came from (the network, a cache, the app's own
offline store, or "already loaded" when this visit fetched nothing) with
its size and the request's own time. While turning: the mean frame rate,
the share of frames under 25 ms, the longest frame, the number measured.
The frames of the last idle second. From the renderer: draw calls,
triangles, textures with their sizes, the pixel ratio used beside the one
the screen reports, the drawing buffer, the graphics chip. The display's
rate as the frames show it. Device, system and whether the app runs from
the home screen, from the user agent. The screen, the visible area and the
stage with its share of the height. The build, by the name of its entry
file. One button copies all of it as plain text.

**It falsifies nothing.** It asks for no frame and keeps no loop awake. The
viewer tells a recorder about frames that happen anyway; the recorder tells
the panel that something changed at three moments — the first picture, the
end of a motion, and a second later, for the idle count. That last one is
a timer of the display's own and my reading of "after the end of a
gesture": it draws nothing on the canvas, and without it the idle line
could only be read by copying. The timer looks a second on and decides
from what happened meanwhile: something still moved — it says nothing and
looks again, which is also how a motion is told that no frame follows (a
finger that lifts without throwing the body draws nothing afterwards);
nothing moved — the panel is told, and if a frame was drawn meanwhile it
looks once more, so that the line ends on a nought and a body that keeps
drawing while nothing moves keeps being shown. With nothing moving and
nothing drawn it holds no timer. While the body turns the recorder writes
numbers into arrays it already owns and the panel is not touched. The
panel stands under the stage, beside the canvas, never over it, on a solid
surface. Switched off — every device's state until its user switches it on
— nothing runs but one boolean test per frame, and the probe that reports
frames still tells the viewer when the body rests, which the pause needs.

**It is not data.** The switch lives in the browser's local storage, under
one key that names the place the app is served from
(`momentum.bodyMeasure:<base>`), so that the preview build, which shares
its origin with the live app, does not switch the live app's display on.
**This is the first and only use of local storage in the app.** No field in
the schema, nothing in a backup, nothing in IndexedDB. Where the browser
will not store the key the switch falls back and says so: a display that
would be gone after the reload it exists for is not switched on.

**The one named exception to "no technical word in the interface".** The
switch — "Messanzeige beim Körper" — and its hint — "Zeigt bei den
Muskelgruppen, wie schnell der Körper lädt und wie flüssig er sich dreht."
— are everyday language. The display itself is a tool its user asked for
and may carry technical words (frames per second, draw calls, texture),
every number with its unit. Its strings stand in both catalogues like all
others.

**What counts.**

- *A frame of a rotation* is an interval between two consecutive frames
  drawn while the camera was being turned — by a finger, a coast, a travel
  or a zoom — where the second followed the first: the first asked for it,
  or a finger did that had not paused. A finger resting on the body asks
  for nothing, and the gap until it moves again is a pause, not a slow
  frame. **Whether a finger paused is read from its own events, by the
  times they were made**: no more than 50 ms between two of them — or
  between the end of the last frame and the next event. A browser that
  needs a tenth of a second for a frame hands the finger's events over a
  tenth of a second apart, but says when each was made
  (`getCoalescedEvents`), and a finger that kept moving made one every few
  milliseconds. The first form of the rule asked whether the request came
  within 50 ms of the last frame, and so left out exactly the slow frames
  — found in the closing run, where the software renderer's frames take a
  tenth of a second and the display said "noch nicht gedreht" after a
  turn. Where a browser does not say when the events were made, a frame
  slower than 50 ms that the browser lines its events up with cannot be
  told from a pause and is not counted — the display then reads better
  than the truth, which is a limit of the display and is named here.
  Frames that only ease a colour show the display's rate and are no
  rotation.
- *The display's rate* is read off the lower quartile of the intervals:
  frames arrive a whole number of refreshes apart, so the shortest regular
  interval is one refresh, whatever was dropped.
- *A source* is the browser's own record of the request (Resource Timing):
  bytes over the wire are the network, none are a cache, and a browser that
  does not report the field leaves the source unknown. It is never guessed
  from how long a request took. One case reads less plainly than it could:
  a file the browser only checked over the network and then took from its
  own cache crossed the wire with its headers alone, and the display calls
  it "aus dem Netz" with those few bytes beside it — recognisable, not yet
  named. Left for the next touch of the display.
- *Device and system* are what the user agent says: "iPhone", never which
  one, and a system number that Apple's browsers may keep fixed. The copy
  ends with the whole string. The owner names his device and iOS at the
  STOP; the display's line is the browser's word, and says so.

**Where it lives.** `src/features/measure/` — recorder, lines, panel,
switch — a feature of its own beside the body, knowing nothing of
three.js, so that the screen that opens the measurement and the settings
that show the switch never reach behind the body's lazy boundary
(`gymHub.test.tsx` holds that boundary and was not touched). The viewer
reports to it: the lazy boundary when the code arrived, the model when it
was there and after its first render, the camera and the materials what
each frame is for.

**What it costs.** 17 kB in the main bundle, 5 kB compressed: the two
catalogues' strings, the recorder, the lines and the panel.

**What it found before any other step** — on the build as it stood, in the
headless browser, which draws with a software renderer and says nothing
about an iPhone:

- 1.8 s from opening to the first picture, of which 1.4 s start the canvas
  and generate the studio's environment in software; the files themselves
  come out of the app's offline store in a few milliseconds.
- Eleven frames a second while turning — and two seconds after letting go
  the body was still coasting: the old inertia counted frames, and at
  eleven a second it ran five times as long as at sixty.
- **Every drawn frame cost two display refreshes.** The camera and the
  materials asked for the next frame through
  `requestAnimationFrame(() => invalidate())` — a workaround for a
  renderer that swallowed a request made inside a frame. The renderer in
  use (R3F 8.18) keeps the loop alive when asked from inside a frame, and
  the detour put every request one refresh late. On a canvas small enough
  for the software renderer to keep up, the live build draws a frame every
  33.4 ms on a 60 Hz display and block 7B every 16.7 ms. On a phone that
  is the difference between 30 and 60 frames a second while turning. Fixed
  with the motion (D182).

**What it found at the end of the block**, when its idle line read "1"
where it should read nought — three causes, each one frame nobody asked
for, none of them visible without it:

- *A render of the viewer drew a frame.* The ground under the feet, new in
  this block, was given a new function on every render. To the renderer a
  new value is a changed prop, and a changed prop on anything in the scene
  draws a frame. It has one function now, and `body.mjs` renders the dev
  page again with nothing changed and holds the viewer to no frame.
- *So did every render of the canvas element.* The renderer's root (R3F
  8.18) writes "pointer missed" into its store on every render as long as
  there is none, and any change to that store draws a frame. The canvas is
  given a handler that does nothing.
- *And every scroll of the page.* The renderer measured the canvas again
  after each scroll, for an event system this viewer does not use — the
  rig reads the canvas's place when a finger lands — and a new place is a
  new size to it. It measures size only; `gym-muscles.mjs` scrolls the
  page with the body in view and holds it to no frame.

The display itself was wrong in two places and is right now: it took a
slow frame for a pausing finger (above, "What counts"), and it called a
body that drew while nothing moved "waiting for a second of rest" for as
long as the frames kept coming — at rest counts from the last motion, not
from the last frame.

## D182 — Block 7B: the body's stage and how it is operated

**Decision (2026-11-16, block 7B; contract §8 and §10, mock-up 1, D155,
D161).** What the contract fixed is built as written; what it left open is
decided here, small, and named at STOP 7B.

**1. The stage.** The body stands on the ground of the screen, without a
card, in a box as wide as the screen and as tall as 55 % of the *dynamic
viewport* (`55dvh`, `55vh` where a browser does not know it): 55 % of what
the device really shows — the whole screen for the app from the home
screen, the area between the bars in the browser. Above it stand the header
in 17px with back, title and the legend's button, the range, and the
metrics strip; beneath it the five states and the ten rows, on the ground
as well. *My reading:* "the body takes at least 55 % of the screen's
height" is the stage, as mock-up 1 has it (`.stage { height: 55vh }`); the
body itself fills 84 % of the stage, 46 % of the screen on an iPhone 15
Pro (394 of 852 points). A body of 55 % would need a stage of 65 % and
push the strip or the rows off the first screen.

**2. One framing for every stage.** The camera's angle of view is fixed
(29.6°) where it followed the height of a card (27° at 400px). The body
then takes the same share of every stage, and its still can stand in the
same place while it loads. The room above the head is the row of buttons —
44px, a ninth of the stage on a 320px phone, where the crown stands two
pixels under them (twelve on an iPhone 15 Pro) — and the room under the
feet is the ground.

**3. The metrics strip** (contract §4): three cells, 1.35 : 1 : 1 — the
trend with its state, "Gewertet" n / 10 Gruppen, "Stärkster". It counts
nothing: trend, state and rated groups are `shownPerformance()`'s. Two
things are mine:

- *The third cell prints the change as its figure and the group beneath
  it* — the mock-up has the group as the figure. Of the ten names only
  "Brust" fits the cell at the figure's size on a phone; the mock-up
  itself cuts the cell's label at 320px, and nothing in this app may be
  cut. A number in the figure's place also makes the three cells alike.
- *With no improved group the cell says "–" over "keine Verbesserung".*
  "Stärkster" is the improved group with the largest change; the least
  decline is not called the strongest. The alternative — always the
  highest change, whatever its state — is one line to switch.

With nothing rated the strip is not shown at all (contract §11): a sentence
says what is missing, with the one action where a session is what is
missing. The strip takes the place of the tile that carried the trend; its
first cell is a button and opens the sheet that tile opened.

**4. It is there before its history.** The viewer mounts with the screen's
first render, so its code and the model load beside the history and not
after it. Until the first picture the body's still stands where the body
will stand: a second still, rendered in the stage's own frame by
`tools/render-body-preview.mjs` (26 kB), the whole height of the frame, so
head and feet are where the canvas draws them on every phone —
`gym-muscles.mjs` holds the two to within two pixels. The region materials
are compiled before the body is shown; until now they were made after the
compile and their program was compiled inside the first visible frame. The
body starts in the tone of its still and the states ease in from there.
While the still stands in — before the first picture, and while a lost
context is away — a finger moves nothing: a drag would turn a body nobody
sees turning, and a tap has nothing to meet. The three views stay live;
the body then arrives in the view that was asked for.

**5. The motion counts time** (contract §10, `motion.ts`). A coast is a
speed that decays exponentially — it falls to 1/e in 0.28 s (the old rule,
on a 60 Hz display, 0.23 s) — and ends at the exact moment it reaches 3°
a second, so the angle it ends on does not depend on the frames it was
drawn in. A travel — to a view, to a group chosen in the list, back to the
start — is a critically damped spring (15 per second) that takes over the
speed the body has: it starts gently, never overshoots and runs out
softly. A frame that comes late counts for a tenth of a second and no
more: the body carries on after a pause instead of jumping. The speed a
finger lets go with is read from the events' own times over its last 90
ms; a finger that rested before lifting throws nothing. The values stand
in one place, by name (`MOTION`). And the next frame is asked for from
inside the frame, which doubles the frame rate of every motion (D181).

**6. A tap never turns the body.** The viewer knows which selection is its
own: a group it reported from a tap leaves the angle alone; one the host
made — a row — turns the body to the group when it faces more than 70°
away, as before.

**7. What a tap means** (`picking.ts`). The surface that is seen where it
landed, and failing that the nearest group whose visible surface lies
within twelve CSS pixels, probed in rings of four, eight and twelve. *The
neutral zone is never chosen and is no longer see-through* — the prompt
asked what a tap on a hand in front of a thigh does. Until now it selected
the thigh, because a neutral hit was skipped. What you see is what you
tap: the hand is a surface, and selects nothing by itself. The tolerance
holds at its edge like anywhere else: a tap on the hand a few pixels below
the wrist means the forearm, and where a narrow hand stands in front of a
thigh the thigh seen beside it is within reach. One consequence, said
plainly: the same holds for a foot — a tap on the instep within twelve
pixels of the calf selects the calf; the toes select nothing.

**8. A drag that begins up or down is the page's.** The canvas lets the
browser scroll it (`touch-action: pan-y`), so the rows under a body that
fills half the screen are reached with one thumb. Sideways turns; a drag
that began sideways also tilts. To be checked on the device.

**9. Zoom** (`framing.ts`). Two fingers, 1.0 to 1.8, on the body only; the
page's own zoom is never locked. A zoom is a window on the picture — the
camera does not come closer, its perspective does not change — placed by
three rules in this order: it never leaves the picture; **a chosen group
stays inside it**, which is the answer to "which part of the body stays in
the window"; otherwise what was under the fingers stays under them. Every
group fits the window at 1.8 from the front and the back. Two fingers are
never a tap and never a turn, not even after one has lifted. A double tap
(two taps within 320 ms and 28 pixels, by the events' own times) and the
button reset — front, zoom 1.0, the first tilt — and leave the selection;
the first tap of the pair selects like any tap, without waiting. Under
reduced motion every travel and the reset jump.

**10. The pause.** A host can hold the viewer: a coast ends at once, a
travel in flight is finished first, then no frame arises by itself and the
last one stays. Held, the viewer draws exactly one frame when what it shows
changes — a colour, the selection, the model arriving, the stage's size,
the screen coming back — and that frame is the whole change, not the start
of an easing, and advances no travel: one asked for meanwhile starts when
the pause ends. A finger moves nothing on a held body; a tap is still a
tap. Block 7C needs exactly these properties.

**11. A sheet stands over a still body** (D146, `app/stillness.ts`). Every
sheet asks whatever can draw by itself to stop and stands once it has; the
viewer joins as the one mover. A gate rather than a prop on two sheets, so
the rule also holds for the plan chooser that opens from the empty state
and for whatever opens later. On every other screen nothing can move and a
sheet stands in the render that opened it, as before.

**12. A lost graphics context** is not a blank canvas. The viewer waits
1.5 s for the browser to give it back — and rebuilds its environment,
which went with it — replaces the canvas when it does not, twice at most,
and then stands the flat figure in. While the canvas has nothing to show
the body's still stands in the stage. The still shows the body from the
front, and a canvas that replaces a lost one starts there in any case: so
a context lost while the body was turned or zoomed sets the view back to
the start at once, and the body returns where its still stood, whichever
way it returns. The flat figure stands in the stage at the body's size,
front and back side by side — it was 132px wide in a card.

**13. The ground.** A contact shadow and a faint glow under the feet, as
one disc in the scene whose colour fades to nothing: a gradient the
graphics chip interpolates, never a blur (D146) and never a texture, so it
turns, tilts and zooms with the body. Twelve draw calls, 50,488 triangles.
It is smaller than the mock-up's wide, flat halo: the camera looks down on
the floor at twenty degrees, where a disc is a rounder ellipse, and a
wider one would be cut by the stage's edge.

**14. From Heute** (D161). The Gym label on Heute opens Muskelgruppen
directly and is named for it. It pushes, so back — the button and the
browser's own — returns to Heute; from the hub's card back returns to the
hub, and after a link straight to the address it leads to the hub. The hub
is one tap from Muskelgruppen whichever way the user came — a row at the
foot of the screen — and "Pläne verwalten" in the plan chooser leads to
the hub even when back would lead to Heute. Heute loads neither the viewer
nor the model.

**Not changed:** `src/core`, `src/storage`, the schema, the backup format,
every golden file and fingerprint, `muscleState.ts`, the body's colours,
the model, its light and its material, the content of the ten rows.

## D183 — For the rest of WP3: check data is generated, a STOP report opens with one line, nothing is merged

**Decision (owner, 2026-11-15, with the order to continue WP3 after STOP
Kurve).** His words: "Ein Backup mit echten Daten gibt es nicht. Erzeug die
Prüfdaten selbst und leg sie am STOP für den Tag bei, an dem ich prüfe, und
für den Tag danach." — "Beginn jeden STOP-Bericht mit einer Zeile: was ich
entscheiden und was ich auf dem iPhone prüfen muss." — "Kein Merge."

- **There is no backup with real data.** A block that asks for one is
  checked on generated data, and its STOP report says that the run with
  real data is missing. The check files are made by the live build's own
  generator (`scripts/verify/stage5b-live-backup.mjs`), one for the day of
  the check and one for the day after: a file loaded on a later day than
  its last session shows a different week (D174, block "Kurve").
- **Every STOP report begins with one line**: what he has to decide and
  what he has to check on the iPhone.
- **Nothing is merged.** Work is pushed to `claude/momentum-wp3` and the
  preview is published; no pull request, no merge, no push to the default
  branch.
- **Block 7B ran in the session of the block before it**, at his
  instruction ("Mach mit WP3 weiter … Nach dem run direkt ohne meine neue
  Anweisung"), where D159 has each block start in a fresh session. The
  model was the one D159 names.

## D184 — STOP 7B: accepted, five answers, and the first measurements from a phone

**Decision (owner, 2026-11-16, at STOP 7B).** His words: "STOP 7B:
abgenommen. 1 A, 2 A, 3 A, 4 A, 5 A. iPhone: alles ok, keine Befunde." He
checked the `Momentum-preview` build `275cfbc`, built from `c24c8d4` — the
measuring display names its build, `index-DQBEJ-V9`, and that is the file
of that publish. Block 7B is accepted as built; nothing was changed after
his check.

**His five answers — each the first option, which is what was built.**

1. **The measuring display stays in the release**: a switch in the
   settings, off until its user switches it on (D181). It costs 5 kB
   compressed and nothing while off, and it is the only way to numbers
   from a phone without a Mac.
2. **The strip's third cell prints the change as its figure and the group
   beneath it.** Mock-up 1 has the group as the figure; at that size only
   "Brust" of the ten names fits the cell.
3. **With no improved group "Stärkster" says "–" over "keine
   Verbesserung".** The least decline is not called the strongest.
4. **A drag that begins up or down on the body scrolls the page.**
   Sideways it turns the body.
5. **The 55 % are the stage.** The body fills 84 % of it, 46 % of the
   screen. The contract's sentence "the body takes at least 55 % of the
   screen's height" (§8) is read as the stage, as mock-up 1 draws it, and
   now says so.

The contract carries all five (§4, §8, §13).

**The first measured values from an iPhone in this project** — two copies
of the measuring display, pasted by the owner. Device: iPhone, the app
from the home screen; he named an iPhone 15 Pro on 2026-11-11. The browser
is Safari 26.3 by its own string, which reports "iPhone OS 18_7" — a
number Apple's browsers keep fixed (D181), so the exact iOS version is not
in the copy and is asked of him. Visible area 393 × 793 points; the stage
393 × 436, 55 % of it; pixel ratio 2 of 3; drawing buffer 786 × 872;
"Apple GPU"; the display's rate as the frames show it, 63 a second.

| | first copy | second copy | target |
|---|---|---|---|
| to the first picture | 142 ms | 193 ms | 1 s from the cache |
| code | 2 ms, already loaded | 44 ms, from the cache | |
| model | 108 ms, already loaded | 107 ms, from the cache | |
| first picture | 32 ms | 42 ms | |
| draw calls | 12 | 12 | 12 |
| triangles | 50,488 | 50,488 | 80,000 |
| textures | 1 · 768 × 1024 | 1 · 768 × 1024 | one of 1024² |
| turning: frames measured | 1 (14 ms) | none | 55 a second, 95 % under 25 ms |
| idle: frames in the last second | 2 | not yet at rest for a second | 0 |

What they show:

- **Loading meets its target by a factor of five.** The second copy is a
  fresh start of the app with code and model out of the browser's cache:
  193 ms from opening Muskelgruppen to the first picture, where the
  headless browser's software renderer needed 1.5 s. The first copy is a
  visit in a page that had both in memory. The first load over the network
  (target 2.5 s) is in neither.
- **What is drawn meets its targets on the device**: twelve draw calls,
  50,488 triangles, one texture.

What they do not show, said plainly:

- **The turning is not measured.** The first copy counted one frame, the
  second none ("noch nicht gedreht"). Read by their own lines, the copies
  were not taken after ten seconds of turning: the second was taken within
  a second of the body appearing ("wartet auf eine Sekunde Ruhe"), the
  first in a visit without a restart ("schon geladen"). But that is a
  reading. Whether the display counts the turn of a real finger on iOS is
  **not shown by these copies either**, and no WebKit run exists (block
  9). One more copy, taken after ten seconds of turning without lifting
  the finger and three seconds of rest, decides both: hundreds of frames
  are the measurement; a handful or none is a fault of the display on iOS.
  Asked of the owner; it does not hold up block 7C.
- **The idle reading is not clean.** Two frames in the last second is
  what one touch on the body that changes nothing draws — the rig asks
  for a frame when a finger lands and when it lifts — and not a loop. A
  reading after three seconds without a touch is part of the same copy.
- **The hits of ten taps** ("Treffer [x]/10") were left open.

**The third copy** (owner, the same day, after "10 s seitlich gezogen,
ohne Absetzen"; iOS 26.3.1 by his word, which the browser's string does
not say; "Sieht alles gut aus"):

| | third copy | target |
|---|---|---|
| to the first picture | 864 ms | 2.5 s over the network, 1 s from the cache |
| code | 211 ms — "aus dem Netz, 0 kB", request 181 ms | |
| model | 598 ms — "aus dem Netz, 0 kB", request 467 ms | |
| first picture | 55 ms | |
| turning: frames a second | 60.2 on average | 55 |
| turning: frames under 25 ms | 100 % | 95 % |
| turning: longest frame | 19 ms | |
| turning: frames measured | 154 | |
| idle: frames in the last second | 1 | 0 |

- **The display counts the turn of a real finger on iOS**, which the first
  two copies had left open, and **the turning meets its targets on the
  device**: sixty frames a second — the rate at which the browser hands
  out animation frames on this phone, 63 by the display's own reading —
  every measured frame under 25 ms, the longest 19 ms.
- **What the 154 are, said plainly.** At sixty a second they are 2.6
  seconds of counted motion, where ten seconds of unbroken motion would be
  about six hundred. The display counts a frame of a finger's turn only
  if the finger made an event within 50 ms before it; while a finger
  rests, nothing is drawn and nothing is counted. No counted interval was
  longer than 19 ms, so none of the 154 followed a dropped frame. How much
  of his ten seconds was motion the copy cannot say, and so it cannot say
  either whether a frame was left out that should have counted (the limit
  named in D181, under "What counts"). The remedy is for the display to
  print beside the measured frames how many it drew in all since the
  screen was opened — **a point for block 9**, whose measurement protocol
  is release evidence and which runs WebKit.
- **The load of this copy is the case D181 named**: both files read "aus
  dem Netz, 0 kB". The browser checked each over the network — 181 and 467
  ms for the round trips — and took it from its cache. 864 ms to the first
  picture, inside both targets; the preview has no offline store, and the
  live app's answers such a request without the network (the second copy,
  193 ms, is what that looks like). The display should say "checked, from
  the cache" where it says "aus dem Netz, 0 kB" — **the same point for
  block 9**.
- **Idle read 1**, as the first copy read 2: one touch on the body before
  the copy is enough for either — the point for 7C below. A reading of
  nought on the device is still owed and will come with that point built.
- **A thing ruled out here, in the headless browser**: that a finger
  making more than one event a frame leaves frames behind which the
  renderer goes on drawing after it has stopped. With two and with four
  events dispatched in every animation frame for two seconds, nothing was
  drawn once the finger rested.
- **The hits of ten taps** were left open a second time ("Treffer: [?
  ]/10"). Not asked again: `body-reach.mjs` holds 10 of 10 at four widths
  and no tap turning the body, and he found nothing.

**Seen in his copy and left, with what the code shows:** a touch on the
body draws two frames even when nothing changes — `onDown` and `onUp` in
`CameraRig.tsx` each ask for one, the first so that a coast stops where
the finger landed, the second so that the body shows where it was let go.
Both are needed only when something was moving or was moved. Two frames a
touch cost nothing, but they are frames nobody needed and they make the
display's idle line read "2" after a tap. A point for block 7C, which
rebuilds what a touch on the body does while a sheet is open.

## D185 — Block 7C: the muscle sheet — two heights, a finger, a Back that closes it, and the body above it

**Decision (block 7C, 2026-11-16).** A tap on a muscle of the body or on a
group's row opens the group's sheet (contract §9, D152, D155, D161). This
entry holds how the sheet behaves; what it shows is D186. The block ran in
the session of block 7B, at the owner's instruction ("Mach mit WP3 weiter
…"), where D159 has each block start in a fresh session; the model was the
one D159 names.

### Two heights and a finger

- **The sheet opens at two thirds of the screen and is dragged to 92 %**;
  dragged down, it closes. The two shares are tokens
  (`--sheet-detent-lower`, `--sheet-detent-upper`), and the sheet is one box
  as tall as the upper height that stands on the screen's bottom and is
  moved down by an offset — a drag writes that offset and nothing is laid
  out again while a finger moves (`components/sheetDetents.ts`). It travels
  with the sheet's one duration and the one curve; under reduced motion
  both take no time.
- **Who a drag belongs to is decided once, with its first movement**, the
  way a phone decides it. On the lower height every vertical drag is the
  sheet's — up raises it, and what the finger goes on after the upper
  height scrolls the content, in the same gesture. On the upper height a
  drag on the content scrolls the content; only at the content's very
  start does a drag down take the sheet with it, back to the lower height
  and from there away. The grabber and the header always move the sheet. A
  drag that begins sideways is nobody's. The page behind never moves.
- **Letting go**: a flick — faster than half a pixel a millisecond — goes
  one step in its direction from where the sheet is; let go slowly, the
  sheet takes the nearer height and goes away only once it was pulled 35 %
  of the way from the lower height to gone. These three numbers are
  behaviour, like the body's motion, and live in `SHEET_DRAG`, not in the
  tokens.
- **The grabber is a control with a name** — "Ansicht vergrössern" /
  "Ansicht verkleinern" — that changes the height by a tap or a key, on a
  target of 88 × 44; the cross and Escape stay.
- **Only this sheet is dragged, and so only this sheet has a grabber.**
  Every other sheet is as tall as its content, and most of them carry
  fields: a header that can be dragged beside a keyboard is one more way
  to lose what was typed, and nobody asked for it. A grabber that cannot
  be dragged promises what the sheet does not do, so it is gone from
  those sheets; their header keeps the room it took and nothing on them
  moved (`wp3-sheets.mjs` unchanged, 330 of 330).

### Back closes the sheet, and the address knows nothing of it

- `route.ts` said "sheets … are not places and never enter the URL", and
  the contract wants the browser's Back to close this sheet instead of
  leaving the screen. Both hold: **an open layer owns one history entry
  with the very address of the screen it lies on**, marked in its state
  with how many layers lie there (`app/backLayer.ts`). Back pops the
  entry, the address does not change, and the layer's owner is told to
  close it. Closing it any other way takes the entry along. The history is
  made to follow the layers by counting, in one step after the render that
  changed them — so a layer that closes while another opens reuses the
  entry, two that close at once go back two, and a step back this module
  took for a layer closed by hand is never mistaken for the user's.
- **Two layers use it: the muscle sheet and the exercise detail opened
  from it.** Back walks step by step — exercise, sheet of the same group,
  Muskelgruppen — by the button and by the browser alike. Every other
  sheet is as before: Back leaves the screen under it. Making Back close
  every sheet is one line per sheet and a question for the owner (STOP
  7C); it was not done unasked because it changes what a gesture does on
  every screen of the app.
- A move made while a layer's entry is on top (`navigate`) takes that
  entry over instead of adding one, so no entry without a place is left
  behind; and a Back that only closed a layer renders nothing in the
  shell — the place did not change.

### The selection is the open sheet

- Until this block a row was a toggle that filtered a list of every
  exercise under the ten rows, and a tap on the body selected without
  opening anything. Now **one group is chosen while its sheet stands, and
  none once it has gone**. A row is a button that opens a dialog
  (`aria-haspopup="dialog"`), no longer a toggle with a pressed state; it
  is marked while its sheet stands.
- **Nothing stands under the ten rows but the way to the hub.** The
  exercises of a group are in its sheet, each with the figure that enters
  the group's; a list of every exercise beside that would be the same
  exercises a second time with nothing to say about a group. The
  catalogue of all exercises is block 7D's.
- **The exercise detail lies on top of Muskelgruppen instead of replacing
  it.** The body beneath is never taken down, stays held, and draws
  nothing; the sheet is out of sight and out of reach while the exercise
  is open (`suspended`) and stands again at the height and the place it
  was left. Focus goes to the detail and returns to the exercise's row;
  from a sheet it returns to the group's row, whichever way the sheet was
  opened — a tap on the body has no opener to go back to.

### The body above the sheet

- **The page brings the stage under the header** when the sheet opens, and
  returns to where the user had it when the sheet goes. What is left of
  the stage above the sheet's lower height — about 190px on an iPhone — is
  a strip, and the camera travels to the window of the picture that shows
  the group in the middle of that strip, as large as it fits with 8 % of
  room and never larger than 2.6 (`framing.focusOn`). A group at the feet
  is lifted into the strip: the window may run past the picture's edge,
  where only the sheet is.
- **The angle is not the camera's business here.** After a tap on the body
  it does not change — a tap never turns the body (contract §8). Opened
  from the list, the body has turned to the group first when it faced
  away, by the rule of block 7B. Whatever zoom the fingers had left is
  replaced by the travel; when the sheet goes, the stage is at 1.0 again
  and the angle stays.
- **The order**: the sheet rises, the camera travels, and the screen holds
  the viewer from the moment the strip is known — so the hold takes hold
  when the camera has arrived and not a frame before. From then on no
  frame arises under the sheet; a change of the range draws exactly one;
  an exercise opened on top draws none. On closing, the hold ends first
  and the camera travels back. Under reduced motion the camera jumps.
- **Nothing blurs over the body while a frame is drawn** (D146). The
  prompt named two ways: both surfaces solid until the camera rests, or
  the camera at its goal before the sheet reaches the body. Built is the
  first, and for good: the muscle sheet is a solid surface and its scrim
  neither dims nor blurs, at every moment — not only until the camera
  rests. The second way keeps the sheet back for the length of a camera
  travel after the tap, which is what a tap must not feel like; and glass
  switched on once the camera rests would be a surface that changes its
  look a second after it has risen. Measured with the measuring display
  (`scripts/verify/stage7c-travel-cost.mjs`: three travels there and back
  at 393 × 852, 3×, in the headless browser's software renderer — a
  comparison between ways, not a phone's numbers): solid as built, 7.4
  frames a second and a longest frame of 190 ms; with nothing at all over
  the body while it travels, the least the second way can cost, 7.9 and
  197 ms; and the forbidden glass over a blurred scrim, 5.8 and 328 ms.
  The two permitted ways draw alike; the blur is the dear one. The frame
  rate decides nothing between them, so the tap does: the sheet answers
  at once.
- **The stage's own buttons are out of sight under the sheet**: they stand
  in the strip, and nobody can reach them through the scrim.
- **A tap on the body above the sheet closes it and chooses nothing.**

### Found on the way

- **Every region had the box of the whole body.** The regions share one
  vertex buffer and each draws its own triangles of it;
  `Box3.setFromObject` reads a geometry's whole position attribute. Block
  7B's "a zoom keeps the chosen group in its window" therefore kept the
  body's middle in the window. A region's box is now built from the
  vertices its own indices name (`BodyModel.regionBox`). Nothing of 7B's
  checks changed for it: a group is chosen only while its sheet stands,
  and fingers do not reach the body then.
- **A touch that changes nothing draws nothing** (the point D184 left for
  this block): a finger that lands on a body at rest and lifts again asks
  for no frame; one that stops a motion or moves the camera asks for the
  one that shows it.

**Checks.** `muscle-sheet.mjs` (new, run alone) and `gym-muscles.mjs` hold
all of the above in the browser; `sheetDetents.test.ts`, `sheet.test.tsx`,
`backLayer.test.tsx` and `framing.test.ts` hold the rules without one.
Every rewritten check is listed with its old and its new rule in
`scripts/verify/README.md`.

## D186 — Block 7C: what the sheet shows — one change for one exercise (D176), the work volume (D152), and the three findings from the iPhone (D168–D170)

**Decision (block 7C, 2026-11-16).**

### The same number, from the same place

- The sheet's state and figure are the very `ShownMuscle` the row and the
  body read (`shownPerformance`); its line is `muscleTrend()` without the
  row's cap of twelve points, whose last point is that figure by
  construction; an exercise's change is `exerciseSpans()`. The sheet
  computes nothing (`features/gym/muscleSheet.ts`). The body says what it
  draws for each group on its element, read back from the colours its
  materials are given (`drawnState`), and a check compares the three for
  all ten groups on a device with all five states.
- **The chart** stands on the rows' scale: 8 % reaches the edge and what
  goes beyond stays there, with the figure beside the end point saying how
  far it went. A series that only rises stands above its zero line, one
  that only falls below it, and **one that does both has the zero line in
  the middle and three labels** — the contract names two ("0 %" and "+8 %"
  or "−8 %"); a group's line begins at its first comparable day and often
  crosses zero, and a line cut off at zero would be wrong. The figure
  stands right of the line, on its height, as in the rows and the exercise
  detail — in mock-up 2 it stands above the end point, where a falling
  line runs through it.
- **"uneinheitlich"** is said where the exercises of a group lie more than
  ten points apart **as their figures are shown**: +8 % and −2 % are ten
  and are not, +9 % and −2 % are. The word must be what the figures beside
  it say, for the reason the band reads the shown figure (`isUneven` in
  `muscleState.ts`). It stands as a neutral chip beside the state, with one
  sentence above the exercises; it is a word, not a state, and colours
  nothing. It is said only beside a figure: a group with too little to
  compare states no mean to qualify.
- **Too little to compare**: no chart; the sentence the row's group always
  had; and under "Erfasst" every exercise-day of the group in the range,
  newest first. A recorded day leads to its exercise, as a row of the
  exercises does — with the list under the rows gone it is the only way to
  an exercise whose groups all have too little.
- **Not trained in the range**: a sentence, and when the group was last
  trained before the range (`lastTrainedBefore`, read with the history in
  one load) — or that it never was, where that was read and nothing
  found — and the one action, "Training erfassen". Not trained in the
  range is not "never".
- **The range in the sheet is the screen's own.**

### One change for one exercise (D176)

- **Built is the form with one figure**: an exercise's change is the one
  in the range — the comparison its groups' figures are the mean of, the
  median of its last days against the median of its first — and that
  figure stands in the exercise's row in the sheet and at the head of the
  exercise detail, with its state and under the same words, "Bester
  Arbeitssatz · letzte N Tage" (`exerciseChanges`).
- On the exercise detail **"Zuletzt" and "Davor" are two sets, and no
  percentage stands between them** — the comparison with the day before is
  there as what it is, two sets with what they were. **The line still draws
  each day at its change since the first day shown, and its end carries no
  figure**; a sentence under the chart says what the line draws. The end
  point carries the state of the exercise's one figure.
- Of the three numbers D176 names, one is left on the screen. The change
  since the first day stays in the table that reads the line out, column
  by column, under its own name.
- **Why one and not two named ones**: body, row and sheet say one number
  for a group, and the sheet answers "why does this group stand as it
  does" — with one number an exercise, the group's figure can be read off
  its exercises. Two named figures would have to stand in every row of the
  sheet as well (D176: the same in both places), and an exercise could be
  green and "Gehalten" in one row. The other form is drawn beside the
  built one in `docs/design/wp3/stage7c/`, and the question goes to the
  owner at STOP 7C.

### The work volume (D152)

- **Σ reps × effective load over the working sets, per group and week**
  (`core/gym/volume.ts`). A set marked as a warm-up is out, and so is a
  set that describes no work; the load is the one the metric reads; a week
  belongs to its Monday.
- **A group's share of an exercise is the share the rating spreads the
  exercise's change by** (`muscleWeights`): primaries 70 %, secondaries
  30 %, a single group all of it. One exercise is worth one exercise
  (D92): counted in full for every group it names, a compound movement
  would make the body's volume grow with the number of groups. **By the
  roles the day was logged under**, not by today's catalogue: a volume is
  a sum of what was done.
- **The weeks of a range are whole weeks**: every week that lies wholly
  inside it, and the running one. A week only partly inside the range at
  its start is left out — its bar would stand for less than the week held.
  30 days are four or five weeks, 90 days twelve or thirteen.
- **Neutral bars from zero, and none of them in a state's colour** — not
  the last one either, where contract §6 gives the last bar the state of
  its change: by D152 the volume enters no colour. A week without a
  working set is a gap with its week's name, never a bar of no height.
  Up to five weeks each bar carries its value; from six on the bars stand
  on the contract's axis.
- **Nothing that rates reads it**: `volumeUnscored.test.ts` walks the
  sources. The sets reach the screen through `loadGymRange`, which hands
  on the read the history is built from; nothing is stored.

### The three findings (D168–D170)

- **D168, built.** The card's text begins at its picture's top and grows
  downwards only; the card is as tall as its picture in every state. With
  the load held back, `muscle-card.mjs` measures each of the card's six
  states at four widths, and English at the narrowest: before the change
  the title moved by 10 to 30px in 18 of 24 cases, the height never. Whether
  the doubled title is gone is the owner's to see on the iPhone; if he
  still sees it with a title that no longer moves, the cause is another.
- **D169, built.** Beside a chart the figure's column has one width in
  every row. `muscle-sheet.mjs` compares the charts' edges in both
  languages at four widths, with "Zurückgegangen" and "+100 %" among the
  rows.
- **D170, drawn, not built.** The candidates are drawn with real data for
  the row, the sheet's chart and the exercise detail
  (`docs/design/wp3/stage7c/`), with a recommendation; the build keeps the
  dot until the owner has chosen (he chose A at STOP 7C, D187). Recommended is one rule for all three
  places — a series is drawn from the baseline of its first day, so a
  single observation is the line between its two days — and with it the
  contract's own rule that no chart stands without a value: an exercise
  with one recorded day gets a sentence in place of a dot on the zero
  line.

### The check files of this STOP

- D183 has the check files made by the live build's generator: the diary
  of the earlier STOPs. In that diary every group is rated and improved,
  and it would show one of the five things the sheet says. **The files of
  STOP 7C are therefore the device the block's checks and pictures run
  on** (`seedSheetProfile`), set for each day from 16 to 18 November 2026
  and exported by the block's build through its own "Backup exportieren"
  (`scripts/verify/stage7c-check-files.mjs`). Each is read back on an
  empty device on its day, through "Backup importieren", and must show the
  same ten rows.
- **Their rows are written into the database by the script, not typed
  through the interface**, and the README beside them says so: they are
  for Muskelgruppen, the sheets, the exercise details and the hub's card,
  and Heute, Verlauf and Rang show a device nobody lived on. The diary
  files of STOP 7B stay right on the same days — nothing that computes or
  stores changed — and stand beside them for a realistic diary.
- The standing rule itself is unchanged: there is no backup with real
  data, the files are laid beside the STOP for the day of the check and
  the day after, and the report says that the run with real data is
  missing.

## D187 — STOP 7C: accepted but for the Dips; a line begins on its baseline, an exercise's line is its change day by day, Back for every sheet goes to the tidy-up, and the session runs on Opus

**Decision (owner, 2026-11-16).** His words: "STOP 7C: abgenommen bis auf
die Dips (Bild anbei). Antworten: 1 A. 2 A, eine Zahl. Dazu eine
Korrektur: Bei Trizeps › Dips steht «+5 % Verbessert», die Linie endet
aber grün unter der Nulllinie, und zuletzt stehen 5 × 96 kg nach 5 × 104
kg. Die Linie einer Übung soll nach derselben Regel rechnen wie die Zahl:
Jeder Punkt ist die Veränderung im Zeitraum bis zu diesem Tag, so wie bei
der Linie einer Gruppe. Dann endet sie immer bei der Zahl, und ein grüner
Endpunkt liegt nie unter null. Pass den Satz unter dem Diagramm an. Die
Liste «Letzte Trainingstage» zeigt weiter die echten Sätze. Geht das
nicht sauber, sag mir warum, bevor du es baust. 3 B, als Punkt für den
Aufräum-Block, unter der Bedingung, dass ein Sheet mit Eingaben dabei
nichts Getipptes verliert. 4 A. 5 A. iPhone (Datei vom 16.11.): sonst
alles ok. Ab hier läuft die Session auf Opus, damit Fable für Block 9
reicht. Halte das als Abweichung von D159 fest." And then: close 7C with
its checks, HANDOVER and a new preview, and go straight on with 7D to its
first STOP, with the list of exercises.

### 1 A — a line begins on the baseline of its first day (D170)

- **Every line**, not only a single observation: the group's line in the
  row and in the sheet begins at nought on the group's first training day
  in the range, then follows its observations (`fromBaseline`,
  `MuscleAnalyticsView.line`, `MuscleSheetView.line`); the exercise's line
  begins at nought on its first day (`exerciseLine`). This is the rule the
  recommendation named ("a series is drawn from the baseline of its first
  day"), read as one rule on purpose: applied to a single observation
  alone, a line would lose its baseline the day a second observation
  arrived — two days from nought, three days from somewhere else.
- A single observation is therefore the shortest line there is, from the
  zero line to its value; until STOP 7C it was a dot floating over the
  zero line. The nought is the reference itself, which has not changed
  against itself — not an absence read as a zero. `trend` and
  `observations` stay the observations, and `dataState` still says
  "single-observation" for one of them.
- **In the exercise detail one recorded day draws no chart but a
  sentence** (candidate B there): "Ein Trainingstag erfasst. Ab dem zweiten
  zeigt Momentum den Verlauf."
- A row shows at most the twelve latest points of a line; a long line
  therefore no longer begins on the baseline in the row. The sheet shows
  the whole line.

### 2 A — one figure, and the correction: an exercise's line is its change day by day

- **It goes cleanly**, so it was built without asking again. The figure is
  `exerciseSpans()` over the exercise's days in the range — the median of
  its last days against the median of its first under the Stage 5b
  metric. The line takes the very same function on the days up to each
  day: as if the range had ended that day (`exerciseLine`, beside
  `exerciseChanges` in `features/gym/muscleSheet.ts`). Its last point is
  computed from the same days in the same order as the figure and is
  therefore the figure, to the bit; a unit test holds that for every
  exercise under both comparisons. Before the Stage 5b era (`firstLast`)
  the rule is the old one — each day against the first — so no line of
  that era moves. Nothing of it is scored or stored.
- The Dips of the check data: 100, 90, 104 and 96 kg at five reps read
  0, −10, +4 and +5 %, and end on the +5 % at the head, above the zero
  line. Until now the line drew −10, +4 and −4 and ended green under it.
- The sentence under the chart: "Jeder Punkt ist die Veränderung im
  Zeitraum bis zu diesem Tag; der letzte ist die Zahl oben." The table
  for a screen reader reads the same values under "Veränderung im Zeitraum
  bis zu diesem Tag". "Zuletzt", "Davor" and "Letzte Trainingstage" still
  show the real sets.

### 3 B — Back closes every sheet, in the tidy-up block

Added to `docs/wp3/prompts/prompt-aufraeumen.md` as step 4b, with the
owner's condition: a sheet with fields loses nothing typed when Back
closes it. Until then Back closes the muscle sheet and the exercise detail
only (D185). The contract (§9) says so.

### 4 A, 5 A

As built: no list of every exercise under the rows until block 7D, and
the muscle sheet solid at every moment (D185).

### The model, and the session

- **From this message on the session runs on Opus 5.5, not on the model
  D159 names (Fable 5.2)**, at the owner's instruction, so that Fable's
  allowance suffices for block 9. A deviation from D159, recorded as he
  asked. The commits of this session say which model wrote them.
- Block 7D follows in the same session, at his instruction, where D159
  has each block start in a fresh one — as for 7B (D183) and 7C (D185).
  The rule of the 7D prompt on subagents holds: search and reading runs
  only, on Sonnet; every assignment and every change is made here.

**Checks restated** (old rule → new, each in `scripts/verify/README.md`):
`exerciseDetailChart.test.tsx` (the table and the end of the line follow
the change in the range up to each day; one day draws a sentence, where
it was a dot), `gym-muscles.mjs` and `release-proof.mjs` (a single
observation is the line from the zero line to its value, where it was a
dot), `design-system.mjs` (every point of the exercise's line is its change
in the range up to its day, where it was its change since the first day,
and the line ends on the figure at the head). Added: the first point of
every line in the sheet stands on the zero line (`muscle-sheet.mjs`), the
detail's line ends on its figure on the side of the zero line its colour
says, and one day draws a sentence.

## D188 — Block 7D: the catalogue grows to 134, every entry names its movement and its equipment, and the picker searches all of it

**Decision (block 7D, 2026-11-16).** D171 asked for a really large choice
— machine, cable and bodyweight first, at least ten per group — and a
keyword search, in the workout and in the plan editor. The block ran in
the session of 7C, on the model D187 names. The whole list is in
`docs/design/wp3/stage7d-katalog.md`, with every assignment hesitated over
and what was left out; **the new ids may still change until the owner has
accepted the list** (STOP 7D).

### The catalogue

- **134 entries, 85 of them new** — 133 and 84 at STOP 7D, and the one
  the owner added after it (below). By primary group (before → after):
  chest 6 → 15, back 11 → 20, shoulders 7 → 15, biceps 5 → 11, triceps
  6 → 14, core 3 → 15, quadriceps 3 → 11, hamstrings and glutes 5 → 14,
  calves 2 → 10, forearms 2 → 10 (the deadlift counts for two). By
  equipment: barbell 21, dumbbell 26, cable 27, machine 26, Smith 4,
  bodyweight 26, SZ bar 2, kettlebell 1, wrist roller 1. By load type:
  external 106, bodyweight 26, assisted 2.
- **The 49 entries before stand as they were**: id, roles, load type,
  English record name, German name and detail. The three tables of
  `catalogue.test.ts` pass unchanged; a fourth pins the 85. An existing
  device gets the new entries the next time Gym opens, and its stored
  entries — a renamed one included — stay byte for byte (a test holds it).
  Nothing that computes or stores changed: no golden file, no fingerprint,
  no schema or backup version.
- **Where a group is by nature one movement** — the calves are calf
  raises, the forearms wrist curls and reverse curls — the list reaches ten
  through the equipment and the stance, as the catalogue already did for
  the lateral raise. The STOP report says so and asks which of them are
  not wanted.
- **Lunges, Bulgarian split squats and step-ups are loaded by body
  weight**, with dumbbells as added weight, the way push-ups are: most are
  done unloaded, and logged as dumbbell weight only an unloaded set had no
  load at all. A bodyweight squat and a bodyweight calf raise exist for the
  same reason. Every entry loaded by body weight is equipment "Eigengewicht"
  and no other is.
- **Left out**: exercises measured in time or distance (side plank, dead
  hang, wall sit, plate pinch, skipping) — the app measures repetitions ×
  load, and a new measure is not this block's; the adductor machine — none
  of the ten groups is the adductors; grip variants that are not exercises
  of their own.

### Movement and equipment

- **Every entry names its movement** from a fixed list: the six of D171 —
  `push` drücken, `pull` ziehen, `row` rudern, `bend` beugen, `extend`
  strecken, `raise` heben — and four the six do not describe: `fly` (the
  arms round the chest, and the rear-delt flys), `rotate` (the core's
  rotation), `hold` (the core holding against a force: plank, Pallof press,
  ab wheel) and `carry` (the farmer's walk). An entry may name several: a
  row is also a pull, so "zieh" finds every row. The deadlift is a lift
  (Kreuzheben), found by "heben" and not by "ziehen".
- **`equipment` is now required, and three values are new**: `ezBar`
  (SZ-Stange), `kettlebell` and `wristRoller` (Unterarmroller), each with
  its words in both languages.
- Both are description, written down per entry like the muscles and never
  read from a name; nothing that rates reads them.

### The search (`core/gym/search.ts`)

- **What it searches**: the shown name and the stored one (as before), the
  detail, the primary groups with their synonyms, the movement, the
  equipment, and body weight — for the user's own exercise its name, its
  groups and its load type, which is all it has. The words live in one
  place per language, and a test holds that every group and every piece of
  equipment is found under the label the screen shows for it.
- **A group is found by its primary role only.** "bauch" lists the core
  exercises and no other: a push-up names the core among its groups and is
  not a core exercise.
- **Case, umlauts and their spellings fold** ("RÜCKEN", "ruecken", "rucken"),
  **the beginning of a word is enough**, **several words narrow**, and
  **what was found before is still found** — any part of a name, the stored
  English name included.
- **The order**: the exercise whose name is the query, then names that
  begin with it, then names in which every word of the query begins a
  word, then hits by group, detail, movement or equipment, and last what
  is found only inside a word of a name; alphabetical within each. The
  prompt asked for name hits before the rest and alphabetical order
  within; the tiers around it are mine. The two above it, so that a query
  that names an exercise — "Bench Press", "Bankdrücken" — puts that
  exercise first among the variants the larger catalogue brings. The one
  at the end because the search before this block matched any part of a
  name and still does: «rücken» lies inside «Bankdrücken», and a search
  for the back is not to list five presses before the pull-ups. They are
  still found, after the back.

### The picker

- **Without a query the list stands under one heading per muscle group**,
  in the order the app names the groups everywhere, each exercise once,
  under its first primary group; a user's own exercise stands under its
  group like a built-in. With a query it is one list, the best answers
  first.
- **Why a row was found is in sight**: its second line names its groups
  (`describeExercise`, unchanged) and beside them its equipment — unless
  the name already says it ("Seitheben Kabel", "Bauchmaschine").
- **The field says what can be searched**, in a sentence under it.
- **Nothing found** says what was searched and that it can be added as an
  own exercise; "Eigene Übung" becomes the primary action, and the form it
  opens starts with the word as its name.

**Checks.** `catalogue.test.ts` (134 entries, where it counted 49; ten per
group; equipment and movement on every entry; body weight and its
equipment agree; ids from the English names), `search.test.ts`,
`gym.test.ts` (the existing device), and the browser suite
`exercise-search.mjs`, which reads what each word must find from the
catalogue's source and holds the search to it. Restated:
`phase4.mjs` ("Squat" finds the squats, where it left one row) and
`phase4-a11y.mjs` (picks Bankdrücken by name, where it took the first row).

**Addendum (owner, 2026-11-17, after STOP 7D and before accepting the
list).** He asked whether four exercises are in the catalogue and to add
those that are not. Three were: the cable fly from high to low ("Cable Fly
top-down", `ex_high_to_low_cable_fly`, new in this block), at shoulder
height ("Cable Fly straight", `ex_chest_fly`) and from low to high ("Cable
Fly bottom-up", `ex_cable_fly_low_to_high`) — the names the training press
uses for the three pulley heights, high-to-low, middle and low-to-high —
and the barbell row on the Smith machine ("Rudern Smith Machine",
`ex_smith_row`). One was not, and is added: **"Bayesian Curls Kabel" /
Bayesian Cable Curl** (`ex_bayesian_cable_curl`), the curl with the arm
behind the body and the cable from below, which stretches the long head
of the biceps — biceps alone as its group and primary, the cable, by
weight, "beugen"; its detail "Bizeps, langer Kopf" as the incline curl's.
The catalogue holds 134 entries, the biceps 11 by primary. Restated:
`catalogue.test.ts` counts 134 where it counted 133 at the STOP.

## D189 — STOP 7D: the catalogue accepted, the biceps machine is the preacher curl, 7E before 9, and an open day in the charts

**Decision (owner, 2026-11-17).** In his words: "Preacher-Curls ist genau
diese Maschine: Nimm die Bizepsmaschine wieder heraus. Gib Preacher-Curls
dafür «Bizepsmaschine» und «Scott-Curls» als zusätzliche Suchwörter. Name
und ID bleiben. Damit ist 7D abgenommen. Fragen: 2 A, 3 A, 4 A, 5 A. Eine
Messart nach Zeit kommt als Idee fürs nächste Update ins HANDOVER. Block 7E
läuft schon in einer eigenen Session auf dem Branch
claude/hopeful-carson-4utktp (Basis adf1ead). Schreib dafür keinen Prompt.
Trag nur die Reihenfolge 5b, Kurve, 7B, 7C, 7D, 7E, 9, Aufräumen ein, mit
dem Hinweis, dass 7E vor Block 9 in claude/momentum-wp3 zusammengeführt
wird." And a point for block 9, below.

**Block 7D is accepted** with the list as it stands: 134 entries, 85 of
them new, the Bayesian cable curl among them (D188's addendum). From this
acceptance **the 85 new ids are given for good**. His answers to the
questions of the STOP page, each as built: the calves and forearms stay at
ten by equipment and stance (2 A); lunges, Bulgarian split squats and
step-ups are loaded by body weight, dumbbells as added weight (3 A); shrugs
stay under the back (4 A); exercises measured in time or distance stay out
until there is a measure for them (5 A) — **a measure by time is an idea
for the next update**, recorded in `HANDOVER.md`, not a block of WP3.

**The biceps machine.** He asked for it after the STOP ("Bizeps-Maschine:
Bizeps hat mit 10 die kürzeste Liste, und die Maschine steht in den meisten
Gyms"); it was added as `ex_biceps_curl_machine` (`35a5c9c`, with its
HANDOVER entry `93dfcca`) and published in the preview build `8ee9215` of
`Momentum-preview`; both commits are reverted and the preview is replaced:
**"Preacher-Curls" is that machine**. Its id stood in a preview only and
was never accepted. **Preacher-Curls keeps its name and
its id** (`ex_preacher_curl`) and is found by two more words, "Bizepsmaschine"
and "Scott-Curls" — in English "Biceps machine" and "Scott curl" —
written in `EXERCISE_WORDS` in `core/gym/search.ts` beside the other words
of the search, not on the catalogue entry, which stays as it was. A preview
device that opened Gym on `8ee9215` holds a record of the removed entry;
importing a check file replaces it.

**The order of WP3 from here: 5b, Kurve, 7B, 7C, 7D, 7E, 9, the tidy-up.**
Block 7E runs in a session of its own on `claude/hopeful-carson-4utktp`,
from `adf1ead`; this session writes no prompt for it. **7E is merged into
`claude/momentum-wp3` before block 9**, and block 9 begins from there
(`prompt-9-haertung.md`, section 3).

**A point for block 9** (owner, in his words): "Ein eingetragenes Training
erscheint im Entwicklungs-Chart erst am nächsten Tag. Es soll sofort nach
dem Speichern erscheinen. Finde die Ursache und prüf, welche Charts
betroffen sind (Gym-Rating, Muskelgruppen, Übungsdetail). Solange der Tag
noch offen ist, darf der Punkt als vorläufig markiert sein. Vergangene Tage
rechnen unverändert." Recorded in `HANDOVER.md` and in
`prompt-9-haertung.md` as step 6a; not built now.

**Checks.** `search.test.ts` gains a test: «bizepsmaschine»,
«Bizeps-Maschine», «scott» and «Scott-Curls» find Preacher-Curls alone, and
so do «scott curl» and «biceps machine» on the English screen, while a
search for the biceps still lists the curls before it. With the revert,
`catalogue.test.ts` counts 134 again and the list of what «maschine» finds
in `search.test.ts` is the 26 it was.

## D190 — STOP 7E-a: the onboarding takes direction C, with five exceptions that hold in the onboarding only, and DM Sans

**Decision (owner, 2026-11-16, at STOP 7E-a).** His words: "Block 7E,
Entscheid am STOP 7E-a: Richtung «C · referenznah». Die Diagonale, «Quiet
Editorial» und «Soft Dual World» sind verworfen. Massgebend ist der
angehängte Screenshot «C1 · Momentum». Er zeigt den Look, nicht den Inhalt
der anderen Schritte. Alles Übrige aus dem 7E-Auftrag gilt weiter:
höchstens drei Slides, keine neuen Funktionen, keine neue
npm-Abhängigkeit, nur die Darstellung ändert sich, 320 bis 430 px, alle
Wege testen, Onboarding in der Vorschau erneut abspielbar ohne
Datenverlust." And: "docs/wp3/vertrag.md bleibt für die App unverändert.
Ergänze einen Abschnitt «Onboarding-Ausnahmen», gültig nur im
Onboarding." And for the order of the work: "Bau zuerst nur die
Darstellung aller Schritte. Dann STOP 7E-a2 … Erst nach meinem Go: Tests
für alle Wege, Vorschau, STOP 7E-b."

Block 7E had no prompt in the repository; it reached the session as the
owner's instruction at STOP 7E-a, together with the canvas the three
directions were drawn on. This entry is the block's record of it.
**D189 is left free** for the owner's answers at STOP 7D, which are
pending in the session of block 7D on `claude/momentum-wp3`; block 7E is
built on the head of that branch (`adf1ead`) on a branch of its own.

### What holds, and where

- **The contract stays as it is for every screen of the app.** It gains
  §16 «Onboarding-Ausnahmen», which holds only in the steps a new
  installation shows before the first screen of the app
  (`src/features/onboarding/`), and §1 says so.
- **The five exceptions (§16 a–e):** a flat ground in `--surface-base`
  without the washes of `--ground`, so cards are solid white rather than
  glass — there is nothing behind them to blur; colour in data marks in
  the hero of the first slide only — the line a gradient from `#7c5cf0`
  through the accent to `#2f8fe8`, the bars behind it in `--accent-tint`,
  the Mind segments along the same gradient, the Gym segments in Gym's
  accent; a hero figure of 40px bold as a figure step of its own,
  `--type-figure-hero`; example values in that hero only, which is one
  image with a description that says they are examples and holds no
  control; and DM Sans as the flow's typeface.
- **Two colour values are added and no others**:
  `--onboarding-line-start` and `--onboarding-line-end`. Everything else
  is the tokens there were — white cards, `--radius-card`,
  `--shadow-card`, `--accent` for the one primary button, the status
  palette for a state only (the chip "steigend").
- **At most one dark surface a screen**, always Gym or the rank, and
  smaller than the light surfaces together. A Gym surface declares the Gym
  world for itself (`data-world="gym"`) and reads every colour from that
  set; the rank's stage reads `--stage-*`. In the app a Gym card on a
  shared screen stays light (D145).
- **Font sizes come from the scale.** Where the canvas shows 14 or 16px
  the next step stands (15, 17); its 12px is the step of the element it
  draws — 13 in a segment, 11 in a chip and in a tile's caption.
- **The containment is tested**: `designRules.test.ts` fails if a file
  outside `features/onboarding/` reads the onboarding's typeface, its hero
  figure or its line, if another stylesheet sets DM Sans or a family of
  its own, or if the face is fetched from a host; `contrast.test.ts` holds
  the line's colours at 3:1 as marks on the white card and the text on
  the Gym tile at 4.5:1; `design-system.mjs` measures every text of the
  seven steps on the rendered pixels at 320, 360, 393 and 430.

### The steps as built (STOP 7E-a2)

- **Three slides.** The first as on the canvas: the brand and the step
  marks above; the hero — the card «Verlauf» with the range drawn as a
  segment, «+9 %», the chip «steigend», «Mind und Gym · letzte 30 Tage»,
  the line before bars that run out downwards, its end point with a halo,
  the mark «Heute» and the dates of thirty and fifteen days ago — and the
  two tiles, Mind light with eight of ten segments, Gym dark with two of
  three; then «Fortschritt, den du siehst.», one sentence, «Alles bleibt
  auf deinem iPhone.» and «Los geht's». The second: a light Mind card with
  a real question of the library and the scale 1–10, and the dark Gym card
  with both weekly targets and the body's still of the Gym hub, 64px wide,
  without WebGL. The third: the rank's stage with the real Rookie badge,
  the way from 0 to 120, Challenger "Ab 120", and the line «6 weitere Ränge
  bis Legend» under the silhouettes of the six — no milestones.
- **The setup.** The areas as two tiles, chosen by a filled check in the
  accent; one card per question category with fine lines between the
  questions and the answer type as a neutral chip; one dark Gym card with
  the two targets, each as a row of seven segments — the cell is the
  target, 44px high and its share of the row wide, as the bubbles were
  (D163); the summary as tiles of what was chosen and a light rank line.
- **The titles of the slides changed with the canvas**: «Fortschritt, den
  du siehst.», «Zwei Welten. Ein Verlauf.», «Ein Rang für alles.» (the
  third replaces «Rang und Meilensteine»: the slide shows no milestones).
  Each carries a written line break.

### What did not change

- **What the flow asks, in which order, and what it hands to storage**:
  the same seven steps for the same choices, the same disabled «Weiter»
  without an area, the same targets (Gym opens on 3, Laufen on none, and
  "neither" gives Gym its default), the same `OnboardingSelection`, the
  same `applyOnboarding`. No dependency was added; the typeface is a file
  in the repository.
- **Two places where the picture follows the flow's state rather than an
  example.** Laufen opens without a target, so the second slide names it
  without a number ("Ein eigenes Wochenziel, wenn du willst."); "0 von 2
  Läufen" would be an example outside the hero. And Mind is switched on by
  its questions: chosen without one it stays off, as it always did, and
  the summary shows its tile only with a question.

### DM Sans

*(Taken out again at STOP 7E-a2: the onboarding speaks in the system
font, D191. Kept here as the record of what stood.)*

- **One file**: the Latin subset of the variable font with its weight
  axis, 36,932 bytes (`features/onboarding/fonts/`), taken from the package
  `@fontsource-variable/dm-sans` 5.3.0 and not a dependency of the build.
  The four static weights 400–700 would be 56,996 bytes; the one variable
  file is smaller and holds them all. The flow declares 400 to 700.
- **Served with the app, never fetched from elsewhere**; the browser loads
  it only when the flow shows text in it. The service worker precaches it
  with every other built file, so every installation downloads it once.
- **Credited** under Bereiche → Einstellungen → Danksagungen, with the
  copyright line and the licence, and in `THIRD-PARTY-NOTICES.md`; the
  licence text ships with every build (`public/licenses/dm-sans-OFL.txt`).
  Whether the app takes it too is a question of STOP 7E-a2.

- **It has no tabular figures**: «1111» measures 49.9px and «8888» 97.3px
  at 40px, with `tabular-nums` and without. No numbers stand in a column
  in the onboarding — the scale 1–10 and the segments 1–7 are centred in
  cells of one width — so the contract's rule (§3) is met there by the
  layout, not by the face. For the app it is the main cost of taking the
  face (STOP 7E-a2).

### Found by the review before the STOP

Three readers went over the block — behaviour and scope, the contract and
accessibility, copy and layout — and a skeptic tried to refute each
finding. Five held, and are fixed:

- **The summary set "Eine Frage täglich" at the tile's figure step**, a
  sentence at 28px bold that broke into three lines at 320px, where two
  questions printed "3" with "Fragen täglich" as its unit. One question is
  now "1 Frage täglich", a figure with its unit like the others.
- **The tiles and the rank's stage left the card inset** (14px and 20px):
  both are `--card-pad` now (contract §4). Under 375px the head of a tile
  takes a smaller mark and smaller gaps, so "Gym" and "Woche" fit beside
  the mark at 320px without running into the inset (they ran 7.5px into
  it).
- **The focus ring of the dark Gym tile** was the Gym accent on the light
  ground, 2.2:1; it is the light accent now.
- **The bars of the hero vanished where `color-mix()` is unknown** (iOS 15
  and 16.0–16.1): a declaration with `var()` is accepted when it is parsed
  and only fails when it is computed, so the plain gradient before it
  never took over. The mixed foot now stands in a feature query.
- **The picture script's English walk** stopped on its second step: a new
  device starts in German, and the script now sets the stored language
  first.

Refuted: that the first slide's "ein Ziel pro Woche" contradicts two
targets (it is the canvas's sentence, and the setup says "je ein eigenes
Ziel"); that the notices claimed a file in the build that is not there
(the claim was older than the block — and the font's licence now does
ship, as `licenses/dm-sans-OFL.txt`).

### Short screens

The three slides fit without scrolling at 320 × 693, 390 × 664 and 393 ×
659 (an iPhone's browser with its bars) and on every taller screen: under
720px of height the slide draws closer together, and the hero's chart
gives up height — down to 64px — before the slide scrolls; the step is a
size container, and the chart takes what its height leaves. Where that is
not enough the step scrolls and the button stays: by about 30px at 360 ×
640 and 375 × 647, by up to 130px at 320 × 568 and 375 × 548.

## D191 — STOP 7E-a2: go; the body stays, the rank stays focused, Mind opens with three questions, and the onboarding speaks in the system font

**Decision (owner, 2026-11-17).** His words: "STOP 7E-a2: Go. Antworten:
1 A. 2 A. 3 A, mit dem Hinweis «Wähl mindestens eine Frage oder nimm Mind
ab». 4 Nein. Nimm DM Sans auch im Onboarding heraus und nutze die
Systemschrift wie in der App. Der Einstieg soll aussehen wie alles danach,
und es spart 37 kB. Die übrigen Ausnahmen bleiben aufs Onboarding
beschränkt. Ob die App später nachzieht, entscheide ich nach WP3." And
for the order: merge the head of `claude/momentum-wp3` into the block's
branch first — a merge, no rewrite — take the next free number for a new
decision, then the tests for every path, an onboarding that can be played
in the preview without losing data, the preview, and STOP 7E-b; after his
acceptance the branch is merged into `claude/momentum-wp3`, so block 9
checks one state.

### The answers, as built

- **1 A — the body stays in the Gym card** of the second slide: the Gym
  hub's still, 64px wide, without WebGL.
- **2 A — the rank stays focused**: Rookie, the way to Challenger, and the
  six ranks beyond as one line.
- **3 A — Mind opens with three questions chosen**, one from each category
  — "Wie gut hat dein Alltag heute funktioniert?", "Wie gut hast du
  geschlafen?", "Wie war deine Stimmung heute?" (`STARTER_QUESTIONS`:
  `routine`, `sleep`, `mood`) — so the day's value, the mean within a
  category before the mean across them (D17), weighs the three alike.
  They are chosen, not fixed: any can be taken off. **While Mind has no
  question, «Weiter» waits** and the line above it says "Wähl mindestens
  eine Frage oder nimm Mind ab." (in English "Choose at least one
  question, or switch Mind off."), where "Drei bis fünf sind ein guter
  Anfang." stood. This is the one change of behaviour the block makes: a
  user who taps through now starts with three questions, where Mind used
  to stay off without one (`applyOnboarding` switches Mind on only with a
  question, as before).
- **4 No — DM Sans does not go into the app.** And at his word it leaves
  the onboarding too: the flow speaks in the app's system font. The font
  file, its licence in the build, its token, its row under Danksagungen
  and its section in `THIRD-PARTY-NOTICES.md` are gone; an installation
  fetches 36,932 bytes less. With the system font the onboarding has
  tabular figures again. **The four other exceptions stay in the
  onboarding only** (contract §16): the flat ground, the coloured line,
  bars and segments in the first slide's hero, the 40px hero figure, and
  the example values in that hero alone. Whether the app follows is his
  decision after WP3.

### What followed from the system font

- **The hero's chart is fitted by measurement.** How many lines a
  sentence takes is the system font's, and it differs from phone to phone
  (SF Pro on the iPhone, Inter in the suites); a remainder measured for
  one font would be wrong for the next. `useFitPlot` lays the chart out
  at its proportion, reads how far the slide overflows, and lowers the
  chart by that much, never under 64px — before the first paint and when
  the slide's box changes size. It writes nothing but the chart's height.
  The container-query version of STOP 7E-a2 is gone.
- **The tile's head under 375px** keeps its smaller mark and gaps (D190's
  review): "Gym" and "Woche" fit beside the mark at 320px in both fonts.

### The rehearsal in the preview

- **Only a preview build offers it**: a build whose database has a name of
  its own (`VITE_MOMENTUM_DB`, `app/preview.ts`). The live app, the tests
  and the suites open `momentum` and have no such entry; nothing in the
  live app changes.
- **Bereiche → Einstellungen → «Einführung ansehen»** ("Nur in der
  Vorschau. Ein Probelauf: Nichts wird gespeichert, deine Daten bleiben,
  wie sie sind."). The flow stands in for the app, from its first slide,
  in the stored language and in the light world, as a new device sees it.
  Walked to its end, «Starten» returns to the app; Back leaves it at any
  step (a layer that owns a history entry, `useBackLayer`, D185), and so
  does a reload. **It hands nothing to storage**: the flow itself writes
  nothing, and in the rehearsal its end is only a way back.
- `onboarding-7e.mjs` proves it on a preview build: a device set up and
  with an answer of today, every store of its database read before and
  after a rehearsal walked to its end with other choices, one left by
  Back and one by a reload — byte for byte the same each time, and the
  live app's database never opened.

### Tests for every path

`OnboardingFlow.test.tsx` walks every way through the flow (22 tests):
Mind alone, Mind and Gym, Gym alone with both targets, no area, the
starter questions and taking them off, Mind without a question and its
hint, Mind taken off from the question step, a question of the user's
own, Back through every step with every choice kept, the step's name for
a screen reader, the failure message, English; and what each step shows
— the hero as one picture with nothing to operate, no example value
after it, Laufen without a number until a target is chosen, the rank
slide without milestones, at most one dark surface a step and it Gym or
the rank. `onboarding-7e.mjs` walks four paths at 320, 360, 393 and 430
in the real build and reads back what each stored. Restated, nothing
removed or weakened: `lib.mjs` sets the question choice exactly
(`chooseQuestions`), since a tap on a starter would take it off;
`phase2.mjs`'s own question is stored alone after the starters are taken
off.

### Found by the review before STOP 7E-b

Four readers — the rehearsal, the starter questions, the system font and
the layout, the tests and the records — and a skeptic for every finding.
Seven held, all small, and are fixed: the English hint said "take Mind
off" and says "switch Mind off", the catalogue's verb for an area;
`HANDOVER.md` still spoke of DM Sans and of STOP 7E-a2; the notices again
claimed to ship with every build, which they never did; the chart's fit
had no test and now has one in `onboarding-7e.mjs` (at the phone's height,
200px shorter and back); the suite's "44px" check measured 40 × 24 and
now measures 44 × 44, a target cell of the seven excused its width only;
and the test of a question of the user's own did not check the order it
names. Nothing was found in the rehearsal or the starter questions.

### The merge

`claude/momentum-wp3` at `3e153fa` (STOP 7D accepted, D189) was merged
into `claude/hopeful-carson-4utktp` with a merge commit; the conflicts
were the two documents both had appended to — `docs/decisions.md` (the
D188 addendum and D189 before D190) and `HANDOVER.md`. **This is D191**,
the next free number after D190.

## D192 — STOP 7E-b: accepted; an opening page before the first slide, the areas open empty, and block 7E merged into claude/momentum-wp3

**Decision (owner, 2026-11-17).** His words: "STOP 7E-b: abgenommen, mit
zwei kleinen Anpassungen: 1. Neue erste Seite vor Slide 1: sehr leer, in
der Mitte nur «Let's get it started», darunter der gewohnte Knopf zum
Weitergehen. Sie zählt in der Fortschrittsanzeige nicht als Slide. Danach
geht es weiter wie jetzt. 2. «Womit startest du?»: Standardmässig ist
nichts ausgewählt. «Weiter» bleibt gesperrt, bis eine Welt gewählt ist.
Dafür kein eigener STOP mehr: Tests, neue Vorschau, dann
claude/hopeful-carson-4utktp in claude/momentum-wp3 zusammenführen und
pushen. Die zwei Anpassungen prüfe ich in der Runde von Block 9 mit." And
his measurements from the iPhone, for `HANDOVER.md` and block 9 (below).

**Block 7E is accepted** with both adjustments, which have no STOP of
their own: the owner checks them in the round of block 9.

### The two adjustments, as built

- **The opening page.** Before the first slide stands a page with one line
  in its middle, «Let’s get it started» — the owner's words, the same in
  both languages, with the typographic apostrophe of «Los geht’s» — and
  «Weiter» beneath it, where the button stands on every step: "der
  gewohnte Knopf zum Weitergehen", read as the button that goes on, not as
  the first slide's «Los geht’s», so that the first slide stays as it was.
  The page is not a step: no marks, no brand, no way back; the first slide
  is still step one of the marks, and has no way back to the page.
  `data-step="opening"`. A rehearsal in the preview begins on it too.
- **The areas open empty.** «Womit startest du?» has nothing chosen;
  «Weiter» waits, and the line beneath says "Wähle mindestens einen
  Bereich." — the words it always had when nothing was chosen — until a
  world is. Until then the marks count the five steps every path has.
  Choosing Mind still opens its question step with the three starter
  questions (D191).

### Tests

`OnboardingFlow.test.tsx` (28 tests): the opening page — one line, one
button, no marks, no way back, the same line in English and marked as
English in both languages, the focus kept on its button into the first
slide — the first slide
still step one of five, the areas empty with «Weiter» held and its line,
and a world chosen and taken off again; the earlier tests walk the same
paths as before with Mind chosen by hand. `onboarding-7e.mjs` checks the
opening page and the empty areas at four widths and begins the rehearsal
on the opening page. **Restated, nothing removed or weakened:** every walk
of the new build passes the opening page (`passOpening` in `lib.mjs`) and
chooses Mind where it used to be chosen for it (`onboard()` with
`wellbeing`, `phase2.mjs`, `design-system.mjs`, `wp3-stage4.mjs`,
`stage7e-shots.mjs`); `release.mjs` finds the onboarding by its element
where it looked for «Los geht’s» on the first screen; `phase2.mjs` checks
that nothing is chosen where it used to take Mind off. `design-system.mjs`
measures the opening page with the two runs of text it holds by design —
its line and «Weiter» — where every other screen must show three.

**Reviewed** before the merge by four readers with a skeptic for every
finding; five held and are fixed. The opening page went through its own
return, so pressing «Weiter» unmounted the focused button and dropped a
keyboard's or a screen reader's focus to the page; it now goes through
the steps' return and the button stays, with a test. Its line is English
in a German document and now says so (`lang="en"`), so a screen reader
does not read it with German sounds. `design-system.mjs` failed the page
for its two runs (above). `HANDOVER.md` compared 161 ms with 7B's fresh
start, 193 ms, where the same state — both files already in memory — was
142 ms. And the records named a preview without the two adjustments; the
new one is below.

**Preview**: `Momentum-preview` `258d09f`, built from `86a4629`, with the
opening page and the empty areas. Since D193 block 9 checks them on
`efbb731`, which carries the opening page without a button.

**Verification** (2026-11-17): `tsc -b` clean; `npm run test` exit 0, 141
files, 2482 tests; `onboarding-7e.mjs` 79 of 79, `design-system.mjs` with
`ONLY=onboarding` 236 of 236 at four widths; `phase2.mjs` 68 of 68,
`phase2-a11y.mjs` 17 of 17, `wp3-stage4.mjs` 170 of 170, `release.mjs` 83
of 83, `phase3.mjs` 46 of 46 and `wp3-sheets.mjs` 330 of 330 on the build
before the review's fixes, which change no element and no text a walk
reads.

### The owner's measurements (17 November 2026, the second opening)

From the measuring display on his iPhone, build `index-B1RXpspr` (the
preview `8a5df95`): to the first picture 161 ms — code 2 ms and model
124 ms, both already loaded, the first picture 35 ms; 12 draw calls,
50,488 triangles, one texture of 768 × 1024, pixel ratio 2 of 3, drawing
buffer 786 × 872, "Apple GPU"; iPhone 15 Pro, iOS 26.3.1 (the browser
says 18.7), the app from the home screen, screen 393 × 852, visible
393 × 793, the body's stage 393 × 436 (55 %), about 63 frames a second
observed. Recorded in `HANDOVER.md` beside those of block 7B, as block 9's
baseline from the device.

### The merge

`claude/hopeful-carson-4utktp` is merged into `claude/momentum-wp3` with a
merge commit and pushed, so block 9 checks one state (D189). `claude/
momentum-wp3` had not moved since `3e153fa`, which the block's branch
already holds.

## D193 — after STOP 7E-b: the opening page has no button; a tap anywhere goes on, and a faint «Screen antippen» says so

**Decision (owner, 2026-11-17).** His words: "Kleine anpassung alles andere
gut so. Auf der Titelseite den Weiterbutton weg nehmen und in ganz
schwacher grauer schrift "Screen antippen" schreiben. Egal wo man dann auf
den screen clickt, kommt man weiter." Everything else of block 7E stands
as merged (D192); like D192's two adjustments, this one has no STOP of its
own and is checked in the round of block 9.

**Read as.** "Die Titelseite" is the opening page of D192 — the page that
is only a title, «Let’s get it started», and the only one of the flow
whose button said «Weiter»; the first slide keeps «Los geht’s» and is
untouched.

### As built

- **No button to find.** The opening page shows its line in the middle and,
  where «Weiter» stood, «Screen antippen» — "Tap the screen" in English —
  in `--text-tertiary`, 13px, regular weight, on no surface of its own and
  in no accent.
- **A tap anywhere goes on.** While the opening page shows, the page itself
  — the flow's root, which is the whole screen — takes the click: on the
  line, on the hint, on the empty ground, at the edges. Once the first
  slide shows, the page takes no click.
- **"Ganz schwach" is the faintest text token.** Every text reaches 4.5:1
  (contract §3, D149; §12), and `--text-tertiary` is the app's faintest
  text: 5.33:1 on the onboarding's flat ground, 5.32:1 as
  `design-system.mjs` measures it on the pixels. On this flat ground a
  fainter grey would still clear 4.5:1 — down to about `#6e6e79`, 4.59:1 —
  but it would be a new colour value, and §16 adds none beyond the two of
  its b): a token of the onboarding's own that the owner has not asked for
  by name, and it is not built. The step it would buy is small (5.33 to
  4.59:1); a grey that reads as much fainter would fall under 4.5:1 for the
  one word that says how to go on.
- **For a keyboard and a screen reader** the hint is a real button: Tab
  reaches it, Enter goes on, and VoiceOver reads it by its words. Its click
  is the page's, so there is one way on. The button goes with the page;
  where it held the focus, the focus goes on to «Los geht’s» — the finding
  of D192's review stays fixed — and a tap that gave it none moves none.
- **The opening page's own exception** (§2.1, §5): the accent means
  operable, and the buttons have one order — none of whose steps is grey.
  Here what is operable is the screen, and the hint is its name in grey at
  the owner's word. That is an exception of the opening page alone, beside
  the onboarding's four in contract §16 and in `CLAUDE.md`; nothing of it
  reaches a screen of the app. A pointer shows the hand over the whole
  page, and no browser flashes a tap highlight over it.
- **Why the page takes the click, and not a layer.** The first build laid a
  transparent layer over the screen as the hint's target. A text under a
  layer cannot be reached by a hit test, and `design-system.mjs` measures
  only the text a hit test reaches — it found the hint and lost the line.
  The measurement was right and was not loosened: the page now takes the
  click itself, nothing lies over the line, and both texts are measured.

### Tests

`OnboardingFlow.test.tsx` (31 tests): the opening page shows a line and the
hint, one control and no «Weiter»; a click on the line, the empty page, the
footer and the hint goes on, and on the first slide the page takes none;
the hint in English; the focus handed on to «Los geht’s», and none moved
after a tap that gave it none. `onboarding-7e.mjs` at 320, 360, 393 and
430: a grid of 153 points over the viewport, its edges included, the
centre and a corner of the line and the centre of the hint land on the
opening page and on nothing
laid over it, in the live build and in the rehearsal; a real tap in each
corner, at the top, on the line, between line and hint and on the hint,
each on a fresh page, goes on; Tab and Enter go on, with the focus on
«Los geht’s»; the hint is `--text-tertiary`, 13px, regular, on no surface;
the page shows a hand to a pointer and no tap highlight.
`design-system.mjs` measures the line and the hint (two runs, lowest
5.32:1).

**Restated, nothing removed or weakened.** `passOpening()` (`lib.mjs`),
which every walk of the flow passes: *old* — taps «Weiter»; *new* — taps
the middle of the screen, where the line stands, so every walk proves the
tap anywhere. `onboarding-7e.mjs`, the opening page: *old* — its one button
is «Weiter»; *new* — its one button is «Screen antippen», with the checks
above. `design-system.mjs` keeps the two runs the page holds by design,
now its line and the hint.

**Verification** (2026-11-17): `tsc -b` clean; `npm run test` exit 0, 141
files, 2485 tests; `onboarding-7e.mjs` 100 of 100, `design-system.mjs` with
`ONLY=onboarding` 236 of 236, `phase2.mjs` 68 of 68, `phase2-a11y.mjs` 17
of 17, `wp3-stage4.mjs` 170 of 170, `release.mjs` 83 of 83 — and eighteen
more suites whose walks pass the opening page, all passed: `phase3` 46,
`phase3-a11y` 9, `phase4` 54, `phase4-a11y` 20, `phase41` 52, `phase5` 46,
`phase7` 57, `phase8` 56, `wp3-stage1` 318, `wp3-stage2` 201, `wp3-stage3`
153, `wp3-stage5b` 357, `wp3-reload` 128, `wp3-sheets` 330, `gym-muscles`
198, `muscle-sheet` 265, `muscle-card` 210, `terminal` 43. Pictures: the
opening page at 320, 393 and 430 and both overviews in
`docs/design/wp3/stage7e-b/`.

**Reviewed** by four readers with a skeptic for every finding; five held
and are fixed. The page's hand cursor would have let a browser on Android
flash its tap highlight over the whole screen on every tap; the opening
page now sets none, as the app does everywhere. The records called
`--text-tertiary` the faintest grey the contract allows; it is the
faintest text token, and a fainter grey above 4.5:1 would be a new colour
value (above). §16 and `CLAUDE.md` now name the hint as the opening page's
own exception to §2.1 and §5. `HANDOVER.md` counted 27 unit tests where
there are 31, and named a preview without the change; the new one follows.

**Preview**: `Momentum-preview` `efbb731`, built from `695fd08`, with the
opening page that has no button — the build block 9 checks D192's and
D193's adjustments on.

## D194 — Block 9, step 6a: a workout saved on a day still open shows at once, as provisional; the rule that holds the day open stays

**The owner's point** (STOP 7D, D189), in his words: "Ein eingetragenes
Training erscheint im Entwicklungs-Chart erst am nächsten Tag. Es soll
sofort nach dem Speichern erscheinen. Finde die Ursache und prüf, welche
Charts betroffen sind (Gym-Rating, Muskelgruppen, Übungsdetail). Solange
der Tag noch offen ist, darf der Punkt als vorläufig markiert sein.
Vergangene Tage rechnen unverändert."

### The cause, step by step

Reproduced on the check file of block 7D, a workout saved at ten in the
morning before the day's questions were answered (`today-in-charts.mjs`,
`provisionalRating.test.ts`):

1. A day with a question still unanswered is **open** while it can be
   written (D111, `dayScore.ts`): today and, in the P8 era, yesterday.
2. `domainDayStates` (`bossService.ts`) gives every domain the day's own
   status — "an open day is one the user can still finish … can only
   postpone a day being counted, never bring it forward".
3. `buildGymRating` counts a day only when that status is `scored`
   (`gymRatingService.ts`); Running's the same. So the workout's day is
   *skipped*: no target, no movement. The rating moves once the questions
   are answered — the same day — or once the day has closed, two days
   later; a user who answers on the next day, on Gestern, sees it "am
   nächsten Tag".
4. Verlauf's grid (`historyService.ts`) leaves an open day empty in every
   row, and the question history does the same with an answer given on it.

**What was not affected**: Muskelgruppen — the rows, the sheet's line, the
strip — and the exercise detail read the sets of the range, today
included, and showed the workout at once. On a Wednesday the Gym rating
seemed to move too: the running week count of a week begun before the
update lifted the earlier days of that week; the workout's own day stayed
skipped. On a Monday nothing moved.

**Verlauf's curve** is RC2's overall fold, which counts a day as far as
its questions are answered (`dayWeight`): a workout on a day with no
answer weighs nothing there even if the day counted. It moves once the
questions are answered, on the same day. That is a scoring rule, and it
is unchanged.

### What is built

The rule stays (D111, CLAUDE.md: "deliberately unchanged … not a licence
to redesign it"). Beside it, what the open day already holds, **shown as
provisional and read by nothing that rates**:

- **The Gym and Laufen ratings.** `replayGymRating` and
  `replayRunningRating` run the same fold a second time, an open day that
  holds a session of their own taken as scored; the Boss replay carries
  the result as `provisional.gym` and `provisional.running`, `null` when no
  open day holds one. The hub's rating tile shows that number and says
  "Vorläufig · der Tag ist noch offen"; its sheet says why. Once the day
  is complete the rating lands exactly on it (`provisionalRating.test.ts`).
  The cost is a second fold over days whose windows are already computed.
- **Verlauf's grid and the question history.** `provisionalOf(history)`
  gives an open day's values per domain as the day would score them now —
  an unanswered question is not yet a miss — overall as their mean, and
  per question the answer given. Drawn as a **hollow bar** in its band's
  ink, written "71 % (vorläufig)" in the table a screen reader reads, and
  named in the legend, "Vorläufig: der Tag ist noch offen", only where one
  is drawn. A row's average and count read the final days only.
- **Kept apart from what the baselines freeze.** The history, the rating
  states and every golden file are what they were: the first build put the
  values inside the history and the states, and the Stage 2 baseline and
  the Stage 5b legacy test found the extra key, value for value unchanged.
  The values now stand beside them. No golden file was frozen again, no
  fingerprint moved, no rule of D111, D134 or D136 changed.

A one-time sight: on the update day the days aged two and three before it
read as open in the history (D132's one-time cost), so they too stand as
provisional for those two days.

### For the gate

Whether a domain's day should close on its own obligations — so that a
workout counts in the Gym rating at once, whatever Mind still owes — is
D111's question, recorded as worth revisiting "as daily domains multiply".
It is put to the owner at the gate, with the recommendation to keep the
rule for this release and to decide it after WP3, as a scoring era of its
own.

## D195 — Block 9: what the hardening found and fixed, and the way back it rehearsed

**Context.** Block 9 adds nothing and changes no behaviour except where it
fixes what it finds, and the owner's point of step 6a (D194). It proves the
release: one command for every suite, the whole check on GitHub, a
selection in WebKit, the update from the live state `e30becd` rehearsed as
a whole, the way back, the backup there and back, the contract's rules
each broken once, §12 in the browser. Its record is
`docs/wp3/stage9/README.md`.

**Found and fixed in the app.**

1. **Less transparency left three surfaces blurring** (contract §12,
   D146). Cards and sheets turned solid; the tab bar and the bar at the
   foot of a workout kept their translucent material and blur, and the
   scrim behind a sheet its blur. Under `prefers-reduced-transparency:
   reduce` they are solid now (`appShell.css`, `gym.css`, `ui.css`);
   `access-wp3.mjs` holds it on every screen with glass. Nothing else of
   the look changed.
2. **A snapshot between today and a kept era boundary took the era**
   (HANDOVER's risk from the closing review of Stage 5b). The guard is one
   line in each of `ensureSessionWindowEra`, `ensureFoodRetired` and
   `ensureGymMetricEra`: a later snapshot dated before the kept boundary
   is left alone. `keptBoundaries.test.ts` holds all three and a whole
   first load; each case fails without the guard. No released device was
   in that state; no stored value moves.
3. **The buttons of the two notices were not 44px** (contract §12):
   «Neu laden» in the update notice at 36px — the one button the owner
   taps on the update day — and the retry in the notice that a refresh did
   not get through at 34px. Neither appears in an ordinary walk through the
   app, so no suite that measures targets met them; WebKit on GitHub did,
   when the update notice rose in the middle of a run. Both read
   `--touch-min` now, and `noticeTargets.test.ts` holds it. On the update
   day itself the notice is still the live build's, at 36px: it can only
   be changed for the updates after this one.

**Found and fixed in the harness.** `wp2-2-shots.mjs` counted the
onboarding's still since block 7E as one of the hub's; the record is
reset at the reload. Vite's `localhost` is `::1` alone on a GitHub runner;
every server the runner starts names `127.0.0.1`. A new push cancelled a
check under way; the Chromium job under way now finishes and the newest
waits, and the WebKit job, minutes long, runs at once.

**The way back.** The state to return to is the head of the default
branch, `e30becd`. The live build opens data this build has loaded, shows
it without Food and writes nothing — but it does not know the window, the
metric or the curve the snapshot carries, and would score every new day by
its own rules. The only clean way back is the data deleted, the live
build, and the backup exported before the update; rehearsed, two exports
alike. A tag on `e30becd` is proposed as **`live-before-wp3`**; whether
and who sets it is the owner's at the gate. The repository has no tag
today: `muscle-map-v1`, named in HANDOVER, does not exist in it.

**Not changed.** Every golden file and fingerprint, the schema and the
backup format, `deploy.yml` and the default branch. The new files under
`.github/fixtures/wp3-update/` are an invented profile lived through the
live build's screens and the readings of both builds; no one's own data.

## D196 — STOP 9: go; the tidy-up before the merge, with four things the owner added to it

**Decision (owner, 2026-11-18).** His words: "Go für STOP 9. Antworten:
1a, 2a, 3a, 4a, 5a. Alles in einem run." And on the checklist of the
gate: "Bis auf die zwei Punkte unten ist alles in Ordnung."

**The answers.** The five questions of the gate are named in `HANDOVER.md`
as block 9 left them: whether the tidy-up runs before the merge, who sets
the tag `live-before-wp3` on `e30becd`, who merges, whether offline and
the update are rehearsed on the device before the go-live, and D111 —
whether a domain's day closes on its own obligations. He took option a of
each. Two of them are written down with their recommendation and stand so:
**the tidy-up runs before the merge** (question 1), and **D111 does not
change in this release** (question 5). The wording of option a for
questions 2 to 4 was in the STOP report of block 9, which is a chat and
not in the repository; the session that ran the tidy-up could not read
it and does not guess it here. Nothing in the tidy-up depends on them —
they are about the merge — and its STOP asks him to say them once more.

**The checklist of the gate** (`docs/device-tests.md`, on his iPhone, the
preview `0d741de`): in order, but for two points, which he gave to the
tidy-up:

1. **The onboarding chooses for the user** — three questions and a Gym
   target of three stood chosen before he chose. D197.
2. **The hub's Muskelgruppen card on a first load** — «Noch nicht
   trainiert» cut through the middle, the hint under it missing, right on
   the next load; with two screenshots. D199.

**Added to the tidy-up by him, in the same message:**

- the first slide's picture, "anhand Daten marginal verbessern, dass es
  einen Top-Eindruck macht, aber Fingerprint behält" (D201);
- the tokens `--brand-mark-halo` and `--shadow-brand-mark`, which nothing
  read, may go (the tidy-up's prompt had left them for him to decide);
- the WebKit suites run three times on GitHub; if a notice stands again in
  the middle of a journey, its text, the suite and the step are named;
- at the end, which points of the checklist he has to repeat on the new
  preview, with new check files for them.

**The order of the merge, in his words:** "Gemergt wird erst nach meinem
✅ auf der neuen Vorschau und wenn der GitHub-Lauf auf genau dem Stand
grün ist, der gemergt wird." Nothing is merged before both.

## D197 — The onboarding chooses nothing for the user

**Decision (owner, 2026-11-18, after STOP 9).** His words: "In der
Einrichtung ist nichts vorausgewählt. Heute startet sie mit drei
Mind-Fragen (STARTER_QUESTIONS, D191) und dem Gym-Ziel 3
(GYM.DEFAULT_TARGET_PER_WEEK). Neu ist alles leer, und ich wähle selbst.
«Weiter» bleibt mit Hinweis gesperrt, bis ich mindestens eine Frage und
ein Gym-Ziel gewählt habe; Laufen bleibt freiwillig. Slide 2 zeigt für
Gym dann wie bei Laufen einen Satz statt «0 von 3». Die Konstante selbst
bleibt, nur die Einführung startet ohne Wert."

**This takes back answer 3 A of STOP 7E-a2** (D191: "Mind opens with three
questions chosen") and the default the Gym step had carried since
iteration 2. What D191 added beside it stays: Mind's «Weiter» waits while
no question is chosen, with his sentence.

**As built** (`OnboardingFlow.tsx`):

- **No question is chosen** when the question step opens. `STARTER_QUESTIONS`
  is gone. «Weiter» waits under "Wähl mindestens eine Frage oder nimm Mind
  ab." until one is — from the library or the user's own.
- **No weekly target is chosen** when the Gym step opens. «Weiter» waits
  under a new sentence, "Wähl ein Wochenziel fürs Gym. Laufen ist
  freiwillig." ("Choose a weekly target for Gym. Running is optional."),
  until Gym has one. A target for Laufen alone does not open the way.
  The step used to give Gym its default when the user chose neither; that
  is gone with the default.
- **The second slide** names Gym's target in a sentence — "Sessions" over
  "Dein Wochenziel wählst du gleich." — as it names Laufen's, and draws no
  segments; a user who comes back from the Gym step sees what they chose,
  "0 von 4 Sessions". A step still never shows a number the flow does not
  hold (contract §16 d).
- **`GYM.DEFAULT_TARGET_PER_WEEK` is untouched**: the settings fall back on
  it as before (`configurationService.ts`, `core/domains`). Only the
  introduction no longer starts from it. Nothing that computes or stores
  changed; what the flow hands to storage has the same three fields.

With D192 the flow now chooses nothing at all: no area, no question, no
target.

**Tests.** `OnboardingFlow.test.tsx` walks every path as before, restated
for an empty start (32 tests where it had 31): the questions and the
targets open with nothing pressed, each «Weiter» waits with its sentence,
Laufen alone does not open the Gym step, the second slide prints no "von"
until a target is chosen. `onboarding-7e.mjs` holds the same in the build
at four widths (120 checks where it had 100). The suites that walk the
flow on their way somewhere else choose what they used to be given
(`lib.mjs`: a walk that names no Gym target still ends with three).

## D198 — The app icon is a fixed graphic: its colours stand in its SVG files

**Context.** The owner's new app icon (after STOP 9, step 4c of the
tidy-up): graphics only. His drawing is one SVG, full bleed.

**Decision.** The icon is a fixed graphic, as the rank badge is (D48). Its
colours stand in its SVG files under `public/` and nowhere else — not in
`tokens.css`, which holds what the interface is drawn with. It is the
third exception to "design tokens only", beside the badge and the dev
harness, and it is named where they are: contract §2.6 and `CLAUDE.md`.
`designRules.test.ts` reads `src/`; the files in `public/` are outside its
field.

**One source.** `public/icon-full.svg` is his drawing, byte for byte
(`docs/wp3/prompts/aufraeumen-icon/icon-full.svg`; a test compares the
two). `tools/render-icons.mjs` makes everything else from it and can say
whether the files still are what it makes (`--check`):

| File | From | |
|---|---|---|
| `icon.svg` | the source | clipped to rounded corners (`rx` 229 of 1024), a fine light rim as its last element |
| `icon-small.svg` | the source | for anything under 48px: no sheen, no glow, no rim, the star's stroke 64 where the large one has 30 |
| `apple-touch-icon.png` (180), `icon-maskable-512.png` | `icon-full.svg` | opaque, no corners: iOS and Android round it themselves |
| `icon-192.png`, `icon-512.png` | `icon.svg` | corners transparent |

File names, the manifest and `index.html` are as they were. The PNGs are
drawn by Chromium, the browser the suites use.

**In the app** the icon stands in one place: the 28px mark at the head of
the onboarding's first slide, as an image with `alt=""` beside the name
(`icon-small.svg`). It was a CSS gradient from `--brand-mark` with the
spark icon on it. `--brand-mark` and `--brand-mark-ink` have no reader
left and are gone; `--brand-mark-halo` and `--shadow-brand-mark`, which
nothing ever read, are gone at the owner's word (D196). `SparkIcon`
stays: Heute and Bereiche use it.

*(After the release, D203: the source is his first drawing with the values
he chose for it — `public/icon-full.svg` is made from the drawing kept
under `docs/`, and the large star's line is 38, not 30. The rule of this
decision stands.)*

**Checked.** `docs/wp3/aufraeumen/icon-vergleich.png` lays the built files
at 180, 60 and 28px beside his preview. The new files lie under `public/`
and so stand in the service worker's list, as intended.

## D199 — What a glass card says never changes under its glass: the hub's Muskelgruppen card is put there whole

**The owner's finding** (his iPhone, after STOP 9, two screenshots): on a
first load the Muskelgruppen card on the Gym hub shows «Noch nicht
trainiert» only to half its height, and the hint under it is missing. On
the next load everything is right. Not every time. His suspicion: the
hint line changes from a no-break space to its text once the history has
loaded, and Safari does not paint the content of the glass card anew in
full. His order: reproduce it first and name the cause, then fix it, with
a test.

**Reproduced: no.** The suite of the card got a check made for it
(`muscle-card.mjs`): each of the card's six states is photographed once
its history has arrived — with the load held back, so the change happens
after the first picture, as on a cold start — then the card is taken out
of the page and put back, which paints it from nothing, and the two
pictures are compared pixel by pixel. **Before any fix** the pictures were
the same in all thirty cases in Chromium here and in all thirty in WebKit
on GitHub (run 40, `9b0b216`: `muscle-card` 240 of 240). WebKit on Linux
does not composite as Safari on an iPhone does, and no runner has that
Safari; this session cannot hold the phone. The finding is the phone's,
and it says so in the suite.

**The cause, as far as it can be named without the phone.** It is not
proven; it is what the evidence points at, and it agrees with his
suspicion:

1. **It is the one card of the hub whose text changes after its first
   picture.** The Training card, the rating board and the plans are put
   there with their content; this card stands before its history (D168)
   and its two placeholder lines then become words.
2. **It is the second finding of this kind on this card.** At STOP 7B the
   title stood there twice, "the upper copy cut in half" (D168). That was
   answered by keeping the title in place — and the same card now shows a
   line cut in half.
3. **Where the cut runs.** In his screenshot the text is painted from the
   title's top for about thirty points and no further. While it loads,
   the card's only ink is the title: the two lines under it are no-break
   spaces. What the phone kept is the part of the layer that had held ink
   before — a repaint of the old region, not of the new one.

A card with `backdrop-filter` is a layer of its own to the compositor.
What the phone showed is that layer repainted in part.

**Decision.** The card does what every other card of the hub does: it is
put there whole. Whenever what it says changes — its lines, the colour of
its trend, the states of its ten markers — the button is a **new
element** (`key` in `MuscleEntryCard.tsx`). A browser paints a new
element's layer from nothing; there is no old region to repaint. What
D168 holds stays as it was and is still measured: the card is as tall
before as after, it does not move, and its title stands in the same
place. A keyboard's focus goes along to the new element; a card that had
no focus is given none.

**The rule, for every glass card:** what it says does not change under
its glass. A card whose words arrive later is mounted with them, or,
where it must stand before them, becomes a new element when they change.
(`CLAUDE.md`, "A screen that loads holds its layout".)

**Tests.** `muscleCardFresh.test.tsx`: the card with its words is another
element than the loading one, also when the load fails; the same facts in
a new object leave the element alone; the focus goes along. It fails
without the `key`. `muscle-card.mjs`: in the built app, in each state at
four widths, the card that stands once the history has arrived is not the
element that was loading, and its text is what a fresh paint shows — in
Chromium and, since this block, in WebKit on GitHub.

**What only the phone can say:** whether the finding is gone. It is on
the list of what he checks again. If he still sees it with a card that is
a new element, the cause is another, and the next thing to try is taking
the card's text out of the element that carries the blur.

**Not done, and why:** a delay before the card appears, or a forced
repaint by script. Both would paper over a paint the browser owes, and
neither can be shown to work here.

## D200 — The tidy-up: what left the tree, the licence, «Pläne verwalten», Back for every sheet, and the offline check

**Context.** The last block of WP3 (`docs/wp3/prompts/prompt-aufraeumen.md`,
D157, D163, D187), run in one session with what D196 added. It removes
and corrects; the history is not rewritten; nothing that computes or
stores changed. Its record is `docs/wp3/aufraeumen/README.md`.

**Out of the tree** (D157): `momentumpreview 2.zip`,
`.github/Claude I6 backup request` and the three iPad screenshots under
`docs/design/muscle-map/qa/device/`. They stay visible in the history.
What named them says so now.

**The licence.** `package.json` says `"license": "UNLICENSED"`. `LICENSE`
— all rights reserved for the app, the body model's own licence in
`THIRD-PARTY-NOTICES.md`, the owner's drawings excluded — is prepared and
**not committed**: the copyright line needs a name and a year the owner
has not given this session, and no name is invented. *(So it stood at the
STOP. The repository did hold an answer of 11 November, which the
session had overlooked; his answer at the STOP names the account and
2026, and the file is committed with that — D202.)* The notices and the
credits in the app were brought to the shipped model by block 7A and say
the same thing; nothing in them needed changing.

**«Pläne verwalten» leads to the plans.** The plans stand on the Gym hub.
From Heute and from the empty Muskelgruppen the link led to the hub and
arrived at its top: whoever arrives there did not bring what they came
for. Fixed once (`app/hubIntent.ts`): the screen that sends the user says
what the move is for, and the hub, when its plans and the board above
them have loaded, brings the plans into view — at once, without a travel
— and puts the focus on their heading. **No new place in the address**:
the intent is taken once, a reload forgets it, and the hub opened by its
tab starts at its top. Back leads to where the user came from, since
both moves push. `hubPlans.test.tsx`; `wp2-2-shots.mjs` walks both ways.

**Back closes every sheet** (D187). `Sheet` registers itself as a layer
(`useBackLayer`, D185): one line, and an opt-out for the muscle sheet,
whose host owns its layer. **A sheet with fields loses nothing typed** —
his condition — by the quieter of the two ways: Back closes the sheet,
and what stood in its fields stands there again when it opens next for
the same thing (`components/sheetDraft.ts`: in memory, handed back once).
The other way, a question before closing, was not taken: the browser has
already stepped back when the app learns of it, so the sheet would have
to be held open against that step and a second layer put on it, for a
gesture that on an iPhone is as often an accident as a decision. The
sheet's own ways out — cross, ground, Escape, its buttons — discard as
before. Three sheets have fields: the question sheet (a draft per
question, and one for a new one), the run sheet (per run), and the
exercise picker (its search and the form of an exercise of one's own,
for as long as the workout or the plan editor it was opened in).
`sheetBack.test.tsx`; `back-sheets.mjs` types into each, goes back and
finds the text, and closes each sheet without fields.

**The offline check was the test server's** (D163).
`release-proof.mjs`, "offline, Gym still shows the 3D body", red since
before Stage 6b. The suites read the build from `vite preview`, which
answers every file with `Vary: Origin`. A cache keeps that header with a
stored response and refuses the response to a request with another
`Origin`. The worker precaches with a plain request, which carries none;
a module import carries one even on the same origin (read off the
requests). So the cache refused the body's chunk to its own import,
unless Muskelgruppen had been opened online before. GitHub Pages sends
no such header. `scripts/verify/pages-server.mjs` answers as Pages does;
against it the suite is 28 of 28 in three runs of three, and against the
same server with `--vary Origin` the check is red again. **The app was
not changed.** `npm run verify` serves all three builds that way now, and
there is no known red check left. The headers are from GitHub's
documentation: the session's network rules close `github.io`, so no live
answer could be read. The owner's check in flight mode after the go-live
stays (D163).

**Found on the way, in the harness.** `muscle-sheet.mjs` held the first
bar of the work volume to 1020 kg. A week only partly inside the range at
its start is left out (`rangeWeeks`), and from Wednesday to Friday that
is the week of the seeded first day: the first bar is then 600 kg. The
check was green on the Monday and Tuesday of block 9 and red on GitHub on
Wednesday 18 November, before this block's first commit and after it. It
now holds what the rule gives for the day it runs on. **A check that
depends on the weekday is a broken check.**

And in the unit tests: vitest's default time limit of five seconds, which
nobody had chosen. A replay test of `gymMetricEra` — untouched by the
block, two and a half seconds here — crossed it on GitHub's runner in run
42, and the test after it failed on the database the first was still
writing. A test has thirty seconds now (`vitest.workspace.ts`). A time
limit says the machine was slow, not that a rule broke; what a replay may
cost is measured in `replayPerformance.test.ts`.

**Not built, and said:** two wishes for the measuring display from D184
(the number of frames drawn in all; a file checked over the network and
taken from the cache named as that). `HANDOVER.md` had left them "for the
tidy-up", the tidy-up's prompt does not name them, and the block changes
behaviour only where its prompt says. They stay open.

## D201 — The first slide's picture: its example values a little higher, its line as it was

**Decision (owner, 2026-11-18, D196).** His words: "Cover Bild anhand
Daten marginal verbessern, dass es einen Top-Eindruck macht, aber
Fingerprint behält."

**Read as:** the picture on the onboarding's first slide — the one place
with example values (contract §16 d) — is to look a little better by its
data, and stay recognisably the same picture. That reading is the
session's; it is said at the STOP, with the picture before and after, so
that he can say if he meant another.

***He meant another** (2026-11-18, D202): the cover picture is the app
icon. What is built here is what the session read, not what he asked
for. It was on the preview he checked — point 1 of his list names the
new values, and he ticked it — and it went live with WP3; whether it
stays is his to say, and taking it back is one commit. What he asked for
is in D202.*

**As built** (`OnboardingHero.tsx`, the two catalogues):

| | Before | After |
|---|---|---|
| The change | +9 % | +12 % |
| The line | from 78 to 20 of 116 | every height a tenth further from its start: from 78 to 14 — the same shape, its three small dips included |
| The bars | tops 58 … 4 | tops 58 … 2, with the line |
| Mind, today | 8 of 10 | 9 of 10 |
| Gym, this week | 2 of 3 | 3 of 3 |

The picture's description for a screen reader says the new values. It is
still one image with nothing to operate, still the only place with
example values, and nothing of its look changed: colours, sizes, the chip
"steigend", the axis.

## D202 — STOP of the tidy-up: accepted, the answers, and WP3 merged and released

**Decision (owner, 2026-11-18).** His words:

> Antworten zu STOP Aufräumen:
> 1. LICENSE: b, Kontoname Hnd7k02, Jahr 2026.
> 2. Zu STOP 9: Den Tag live-before-wp3 auf e30becd setzt du vor dem
>    Merge. Du mergst als Fast-Forward, auf mein ausdrückliches Wort.
>    Offline und Update werden vor dem Go-live nicht auf dem Gerät
>    geprobt; ich prüfe beides direkt nach dem Go-live.
> 3. Titelbild: das im Anhang
> 4. Inventar: a
> 5. Messanzeige: a
>
> Statusleiste: nicht mehr in diesem Release, sondern als eigener kleiner
> Block nach dem Go-live, zusammen mit dem Backup-Schutz.
>
> Prüfliste mit der Prüfdatei vom 18.11.: 1 bis 9 ✅
>
> Backup gemacht
>
> Merge!!!🥳

### What each answer settles

1. **`LICENSE`**: all rights reserved, "Copyright (c) 2026 Hnd7k02" — the
   account's name, not a person's. The repository already held an answer
   to this question, of 11 November, in the record of the colour-rules
   block; the tidy-up's session overlooked it and asked again. The later
   word stands. The file is committed with it; `package.json` has said
   `UNLICENSED` since the tidy-up.
2. **The three answers of STOP 9 that D196 could not write down**: the
   tag `live-before-wp3` on `e30becd` is set by the session before the
   merge; the merge is a fast-forward by the session, at his explicit
   word; offline and the update are **not** rehearsed on the device
   before the go-live — he checks both directly after it.
3. **The cover picture is the app icon**, and his attachment is its
   target: a picture of the icon with a larger and stronger star, a
   clearer sheen, and deeper colour than the build's. So "Cover Bild
   anhand Daten marginal verbessern, dass es einen Top-Eindruck macht,
   aber Fingerprint behält" (D196) was about the icon: a little better
   by its own data, the same icon. **D201 read it as the first slide's
   picture and was wrong.** Nothing of the icon was changed for the
   release: he had seen and ticked the icon as built (point 8), and a
   picture he has not seen does not go live on a word that says "merge".
   It is the next small block, with a preview of its own and his ✅.
   *(The same day, D203: he saw two proposals, chose the second and
   waived the preview.)*
4. **The inventory**: as proposed — the stage pictures into an archive
   and `tsconfig.node.tsbuildinfo` out of the tree, after the go-live.
5. **The measuring display's two wishes** (D184): a small block of their
   own after WP3.

And beside the five: **the status bar from edge to edge is not in this
release** — it was the backlog's since STOP 6b (D163) — but a small block
after the go-live, **together with the backup protection**
("Backup-Schutz"). Nothing in the repository says yet what that
protection is; its scope is his to give when the block is written.

### The merge

**Both conditions of D196 held for `a8c5f95`.** His ✅ on points 1 to 9
of the tidy-up's list, on the preview `Momentum-preview` `65207c1`, with
the check file of 18 November — and his backup of the live app made, the
way back (D195). And `verify-wp3.yml` green on exactly that commit, run
45: `tsc -b`, `npm run test`, `npm run verify` in Chromium with **44
suites and 5989 of 5989 checks**, and the WebKit selection.

**Merged on 2026-11-18 at 14:02 UTC**, at his word: the default branch
`claude/momentum-pwa-spec-j82dhm` fast-forwarded from `e30becd` to
`a8c5f95` — 324 commits, no merge commit, nothing forced — and published
by `deploy.yml` (run 15). **WP3 is the live app.**

**Why that commit and not one with `LICENSE` in it.** The licence file
and this record could only be written after his answers, and a commit
that carries them is another commit: by his own rule it needs a green
run of its own, two hours. The commit he had checked and GitHub had run
was `a8c5f95`. So that one was merged at once, and `LICENSE` and the
record follow by a second fast-forward when their run is green. The
application's files are the same in both, and the service worker's
revision is the names of the built files (`vite.config.ts`), so the
second publication is nothing an installed app can notice. *(So it was
planned. The same day, D203: that fast-forward was not made by itself —
the licence, the record and the icon go out in one.)*

**The tag was not set on GitHub**, against his answer 2. The session set
`live-before-wp3` on `e30becd` in its clone; the push was refused with
HTTP 403 — its access pushes branches and no tags — and it has no other
way to make one. The merge was not held for it: `e30becd` stays in the
history of the default branch for good, a tag only names it, and what
the way back needs is the backup, which he had. He sets the tag:
`git push origin e30becd:refs/tags/live-before-wp3`.

### Found by a read-only sweep before the merge

Four search runs over the tracked tree — statements the merge makes
stale, references to files that are not there, strings that do not belong
in a public repository, and where the code names the live state. Search
and read only, as D159 allows; every judgement and every edit is the
session's.

- **The merged commit carries unfilled placeholders** in `HANDOVER.md`
  and `docs/release-candidates.md` — `%(app)s` and nine of its kind. The
  tidy-up's last record was written by a script that held the templates
  and never filled them, and the session checked the record's own file
  for leftovers and not those two. Documents only. Filled in the commit
  that carries this decision; until the next fast-forward the default
  branch shows them.
- `CLAUDE.md` named `core/gym/rating.ts`; the file has been
  `core/scoring/trainingRating.ts` since Phase 5. Corrected.
- No e-mail address, local path, session address or key-like string in
  657 text files.
- **His full name stands in two lines** that record his answer of 11
  November about the licence (`HANDOVER.md`, this file). He has now
  chosen the account's name for the licence itself. Whether those two
  lines keep his name is his to say; they are left as they are.
- The suites call `e30becd` "the live state" in some ninety places. It
  is the state an update to WP3 starts from, and that is what they test;
  the two sentences that said it is what his phone runs "today" say now
  that it was, until 2026-11-18.

### Open after this

His check of the live app (the update notice, one reload, the data,
flight mode); the fast-forward that carries the licence and this record
— and, since D203, the icon with them; the tag; and the small
blocks after the go-live named above. Then, as its own gate, D158.

## D203 — After the release: the app icon with the values the owner chose, his name out of two lines, and one further fast-forward

**Decision (owner, 2026-11-18, after the go-live).** The session had laid
his picture of the icon beside the icon as released and two proposals
made of his own SVG — A, careful; C, closer to his picture — and asked
three things (D202). His words: "Antworten: 1 C, ohne Vorschau. Nimm C
zusammen mit LICENSE und dem Nachtrag in einen gemeinsamen Fast-Forward,
sobald der GitHub-Lauf auf genau diesem Stand grün ist. 2 Titelbild
lassen. 3 Ja, ersetze meinen Namen in beiden Zeilen durch «the owner»."

### 1 — The icon is proposal C

What "Cover Bild anhand Daten marginal verbessern, dass es einen
Top-Eindruck macht, aber Fingerprint behält" (D196) asked for: the same
icon, a little better by its own data. **Nothing is redrawn.** Every
change is a number of his first drawing:

| | His first drawing | D203 |
|---|---|---|
| The star's reach from the centre | 212 of 1024 | 264 — a quarter larger |
| Its sides | control points at 0.49 of the reach | 0.44 — deeper, so the tips are sharper |
| Its line | 30 | 38 |
| The two glows behind it | 56 and 36 wide, 0.55 and 0.75 | 71 and 46, with the line; 0.42 and 0.62, a little fainter |
| The sheen, top left | 0.16 fading to 0.03 | 0.25 fading to 0.06 |
| The sheen's edge | 0.2 | 0.4 |
| The light, top left | 0.5 | 0.58 |
| The light, bottom left | 0.42 | 0.5 |
| The depth, bottom right | 0.4 | 0.47 |

Every element, every colour and their order are his: with the numbers
taken out, the first drawing and the source are one text, and a test
says so.

**How it is built.** His first drawing stays in the repository as he sent
it (`docs/wp3/prompts/aufraeumen-icon/icon-full.svg`), and nothing edits
it. `tools/icon-source.mjs` holds the values above and applies them —
each to exactly one place of the drawing, or it throws.
`tools/render-icons.mjs` makes `public/icon-full.svg` from the two and
every other icon file from that, as before (D198), and `--check` now
covers all seven files. The built files are, byte for byte, the proposal
he chose. `render-icons.test.mjs` (7 tests): the first drawing is kept
and its star is the one the numbers describe; the source is that drawing
with these values and nothing else changed; the star stays inside what a
system may cut from a maskable icon.

**D198 stands**: a fixed graphic, its colours in its SVG files and
nowhere else. Its sentence "`public/icon-full.svg` is the owner's
drawing, byte for byte" is now true of the drawing under `docs/`, and
`CLAUDE.md` says so.

**Without a preview**, at his word: he saw the proposal as a picture —
`docs/wp3/aufraeumen/icon-d203-vergleich.png` lays the built files beside
his picture and the icon as released — and the preview repository is not
published again.

**What an installed app sees of it: nothing, until it is added again.**
The service worker's revision is the names of the built scripts and
styles; the icon files keep their names, so this publication is no new
version to an installed app — no notice, and its cache keeps the icon
files it has. The icon on a Home Screen is the one the app was added
with. To see the new one the app is removed and added again, **and an iPhone
deletes a Home Screen app's data with the app** (to be treated so in
any case): for the live app that means a backup exported before and
imported after. That is his to
do when he wants it, and the report says so. A new installation gets the
new icon at once, and so does the mark at the head of the onboarding.

### 2 — The first slide's picture stays

The values D201 gave it by a misreading — +12 %, Mind 9 of 10, Gym 3 of
3, the line a tenth steeper — are now his choice.

### 3 — His name is out of two lines

`HANDOVER.md` and this file (the entry of the colour-rules block) each
recorded his answer of 11 November about the licence with his full name.
Both lines say «the owner» now, with a note that a name stood there. No
tracked file holds his family name; the history does, as it holds
everything that was ever removed (D157).

### One further fast-forward

`LICENSE`, the record of the merge (D202) and the icon reach the default
branch together, by **one** fast-forward, made only once
`verify-wp3.yml` is green on exactly their commit — his rule of D196,
restated by him here. The single fast-forward D202 had planned for the
licence and the record alone was not made.

## D204 — A first visit offers no update: an update is a worker other than the one that runs the page

**Finding (2026-11-18, after the release).** The owner had asked that the
WebKit suites run three times on GitHub and that, should the notice
appear again, its text, suite and step be named (D196). It appeared in
run 47 on `ef8f38c`, the commit meant for the fast-forward of D203:
**«Neue Version verfügbar» with «Neu laden», in `release.mjs`, in the
walk at 360px, on all four tabs** — on a first visit, in a browser that
had never seen the app. Nothing waited; the button could do nothing.

**Cause, shown and not assumed.** `release.mjs` was given a recorder
(before any script of the app: every state the installing worker
reports, and whether the page had a controller at that moment, and
whose). Run 48, the app unchanged, met the notice again at 1280px and
wrote beside it: one worker found, *"installed" reached a page already
controlled — by this very worker*. A worker claims its page as it
activates (`clients.claim()`), and WebKit sets `controller` the moment
the claim arrives while it delivers "installed", which came before, as
a task of its own. A page busy in between hears of a first install with
a controller already in place. The app asked only *whether* the page had
a controller (`navigator.serviceWorker.controller`), and took the first
install for an update. Run 49 made the first visit thirty times, every
other page kept at work while its worker installed: the late report came
in **11 of 15** busy visits and in none of the others; Chromium never
reports so (0 of 35 here). Run 50, the app still unchanged and every
visit walked to Heute, where the notice stands: the late report in 9 of
25 first visits, and **a notice in exactly those nine and in no other**
(`docs/wp3/aufraeumen/README.md`).

**Decision.** An update is a worker **other than** the one that controls
the page: `isUpdate(worker, controller)` in `app/serviceWorker.ts`, asked
when a waiting worker is found at registration and when an installing one
reports "installed" — the controller read at that moment, never before.
Nothing else changes: no `skipWaiting`, the reload only on «Neu laden»,
once. A real update is offered as before — `update-in-place.mjs` (16 of
16) — and so is one found later on a page its first worker claimed while
it ran. `serviceWorker.test.ts` (10 tests; 4 of them red under the old
rule) holds both orders of the browser's reports.

**The check.** `release.mjs` keeps the recorder, says beside a notice
what the browser reported, and makes the first visit twenty times more —
every other page at work, each walked to Heute — with a note under the
checks (into the job's log through `run-all.mjs`, green or not): how
often the report came late, and how many notices followed it.

**What it means for the live app.** The live app (`a8c5f95`) has the old
rule; on an iPhone the case needs a first visit with a busy page — the
owner's phone met none that anyone saw. The repair changes a script, so
the worker's revision changes and an installed app is offered this
version once: «Neue Version verfügbar», «Neu laden», the data as it was.
It reaches the default branch with `LICENSE`, the record of D202 and the
icon of D203, by the one fast-forward of D203, once `verify-wp3.yml` is
green on exactly that commit.

**And one check of the harness** (`body.mjs`, "withholding animation
frames really lowers the frame rate"): run 47's Chromium job counted 26,
26 and 20 frames for the coast with every, every second and every third
frame. A renderer that draws only every third refresh loses nothing when
every second frame is withheld, and the rule that the second run draw
fewer than the first was red on a machine that had done nothing wrong.
The second run may now draw as many as the first; the third must still
draw fewer than the second and at most four fifths of the first. Nothing
of the motion's own checks changes.

## D205 — STOP 0 of WP4: every recommendation, with the addendum of 8 December; the contract is the contract

**Context.** Block 0 of WP4 (the Gym rework, `docs/wp4/`) ended at STOP 0
with 34 questions, each with a recommendation (`stop-berichte/stop-0.md`
§5, reasons in `offene-punkte.md`), 14 assumptions (A1–A16 without A2 and
A12) and a proposed contract (`vertrag.md`). The owner answered on 8
December 2026 in `nachtrag-2026-12-08.md`, which the prompt of block 1a
puts above the contract and the mockups.

**Decision.** Every recommendation and every assumption holds, with these
exceptions (addendum §1):

- **Q8, the type:** the system font (SF on the iPhone), not DM Sans. The
  substitute rule for columns of numbers from O8 falls away: the system
  font has tabular digits. No stylesheet loads a face (D191 stays).
- **Q18, past workouts:** no list, as recommended; the way in is called
  **«Letzte 7 Tage»** and serves logging *and* correcting (block 5).
- **Q34, records:** compared with the best set so far, with the effect;
  **and** a quiet note when a set beats the same set of last time: only
  «+1» (more reps) or «+2,5 kg» (more load), small and green beside the
  set — no effect, no frame, no colour on the row (block 3b).
- **Q6 and Q12, data:** a fresh start, old backups refused; **the app
  stays without plans** — an import file with the owner's plans comes
  later, outside WP4, and nothing of it is prepared in code.
- **Q25 and Q28:** the twelve mockups and the contract are accepted with
  the addendum's changes.

And two changes of design: **the stage in the colours of the app icon**
instead of the navy `#14152a` (addendum §2, D209), and **onboarding
variant A** instead of mockup 10 (addendum §3, block 1b), with glass and
blur as a named exception there only. And one addition for block 5:
**bodyweight with its history** — a neutral line over every entry and the
difference to the last one (addendum §4).

`vertrag.md` is now the contract: its status line, its legend ("(Frage
N)" answered, "(Nachtrag)"), a section "Was der Nachtrag ändert", and
the paragraphs the addendum changes (§1, §2.2, §2.4, §2.5, §3, §10, §13,
§14, §15, §16) are brought in line. Where the two still differ, the
addendum holds.

**What it replaces.** Nothing of the code by itself: each block names the
decisions its build replaces, from D206 on. The plan (`plan.md`, Q27) is
accepted: nine sessions, the data path and the onboarding in block 1,
the core of the streak in block 2, the workflow of checks from 1a.

**The session.** Block 1a ran on another model than the one the prompt
names; the STOP report says so. No model is named in a commit.

## D206 — One set of tokens instead of two worlds (contract §2–§4)

**Decision.** `tokens.css` has one `:root` and no `[data-world="gym"]`;
`app/world.ts` and `useWorld` are gone, and `designRules.test.ts` fails a
`data-world` anywhere outside the old onboarding (which block 1b
replaces). A screen has a light ground and, at its top, the stage
(D209).

- **The ground stays cool** (addendum §2: `--surface-base` `#f4f4f8`). The
  contract's warm row and track (`#f6f5f2`, `#e7e6e1`) were drawn for a
  warm ground; they are taken at their own lightness in the ground's grey:
  `--surface-secondary` `#f1f1f5`, `--surface-input` `#e6e6ec`.
- **No glass on the ground** (§2.5): the `--glass-*` tokens, the ground's
  washes (`--ground`) and every `backdrop-filter` are gone; cards are solid
  white with a soft shadow. The test fails a `backdrop-filter` anywhere;
  block 1b adds the onboarding's one exception (addendum §3).
- **Type** (Q24): 40, 28, 22, 17, 15, 13, 11 — `--type-figure-hero` 40,
  `--type-large-title` and `--type-figure-l` 28, `--type-figure-m` 22;
  `--type-figure-xl` is gone. The system font (Q8, D205).
- **Form:** card radius 26, stage 36, sheet 34; the dock 68px high,
  floating (`--dock-height`, `--dock-offset`, `--layer-dock`).
- **What stays until 2b:** the status, data and body tones the body, the
  rows and the muscle sheet still read (contract §2.6). Block 1a removes
  only what nothing reads any more.

`contrast.test.ts` is rewritten for the one set: every pairing of §2 on
its own ground, the stage at each stop of its gradient, the dock over the
stage's darkest stop.

**What it replaces.** D145 (two worlds, declared by the screen), D148
(variant B as the only look, the Gym world), D146 as far as glass on the
ground goes — that nothing blurs over or under the moving body stays —
and the type scale of the WP3 contract (§3). D149's measurement of the
smallest text stays, against one set.

## D207 — The muscle colours of O5: shoulders, biceps and core move

**Decision** (Q5): shoulders `#e07606`, biceps `#a443c2`, core `#a89f1c`;
the quadriceps and the six others stay. The old amber, violet and ochre
lay too close to the stage's violet and to the state colours (measured in
`docs/wp4/werkzeug/o5-farbabstand.py`). A muscle's colour is still a dot
before its name and nothing else until block 2b gives it the lines of
contract §2.4; it never stands alone — on the stage it stands only before
a white name (Home's strongest group). `features/body/tokens.test.ts`
holds the ten hues and which of them clear 3:1 on a white card (all but
calves and core, whose name carries them).

**What it replaces.** The three values of D154 (the identity colours as
they were since WP3).

## D208 — The state colours under the contract's names

**Decision** (contract §2.3): `--state-up`, `--state-up-ink`,
`--state-up-tint`, `--state-up-surface`, `--state-up-ring`,
`--state-down`, `--state-down-ink`, `--state-down-tint`, `--danger-ink`,
`--danger-tint`, and on the stage `--stage-up`, `--stage-hold`,
`--stage-down` and the mint `--stage-figure-up`. `--state-up*` carry the
values of `--status-strong*` (D123) and `--danger-*` those of
`--status-weak-ink` and `-tint`, so a figure on a card is as green as it
was; the test holds that they are equal. Red is danger only, never a
state. The four-step status palette stays, under its old names, for what
reads it until 2b.

**What it replaces.** Nothing yet: D123's palette stays defined until its
last reader goes in 2b. The renaming is the contract's, and D123's rule —
one definition, no hex value of a state written anywhere else — holds for
the new names.

## D209 — The stage in the colours of the app icon, measured (addendum §2)

**Decision.** The stage is the violet gradient of `public/icon-full.svg`:
`linear-gradient(160deg, #6858e5 0%, #5e4fe0 38%, #4539c8 72%, #2c2591
100%)`, a light breath at the upper left and a haze at the lower left;
white text, white marks, buttons as a light gradient from 26 % to 10 %
white with a 34 % edge; «Training starten» a capsule from `#7466f0` to
`#5143dc` with a light inner edge; the light under the feet white at 30 %.
`theme-color` and the manifest carry the first stop. Three values differ
from the owner's draft, each by the addendum's rule 3 (measure; deepen the
ground, never shrink the text):

- **The first stop is `#6858e5`, not `#7262ea`.** On the draft's first
  stop, small text in `--stage-text-secondary` (white at 92 %) reads
  4.08:1; on `#6858e5` 4.60 (`werkzeug/kontrast.py`).
- **The breath stays in the band of the status bar**
  (`radial-gradient(70% calc(var(--safe-top) + 4px) at 4% 0%, …)`): at the
  draft's size it lay under the title, and rule 1 keeps it where no text
  stands. The status bar's own clock stands there.
- **The haze is at a fifth, not a third** (`rgba(159, 188, 251, 0.2)`):
  the view switch stands in it, on the stage's glass, and its labels read
  4.33:1 at 430px under the draft's haze, 4.89 under this one — measured
  at the rendered pixels by `wp4-shell.mjs`.

And one the contract named: **the solid glass** (`--stage-glass-solid`,
under reduced transparency and for the back button over the moving body)
is the glass's middle over the third stop, `#675dd2` — white text 5.16:1;
over the second stop it would be 3.99. **Text on the glass** holds only
over the darker part of the gradient (3.66 and 3.99 over the first two
stops), so a button with words on the stage is measured where it stands;
in block 1a there is one, the view switch at the bottom of Home's stage.
A state-coloured figure on the stage is mint and at least 24px (rule 2:
Home's performance trend, 40px light); a small figure there is white.

**What it replaces.** The contract's navy stage (§2.2, proposal) and its
violet sheen; the `--stage-*` values of the rank's and the Boss's stage
stay only for the old onboarding until 1b.

## D210 — The shell of block 1a: Home with its stage and dock, four places, no tabs

**Decision.** The app opens on Home (`#/`), after every reload, whatever
the address (A14); an address that names no place — typed, or left by an
older build such as `#/today` or `#/areas/gym` — leads to Home (A16). The
places with an address of their own are Pläne (`#/plans`), Erfolge
(`#/achievements`), Einstellungen (`#/settings`) and Muskelgruppen
(`#/muscles`), so Back walks them step by step; a place's own back button
leaves it the way it was entered (`app/route.ts`). A plan's own address
(contract §15) comes with the rework of Pläne.

- **Home:** the stage with «Momentum», the settings at the top right, the
  body on the right, and on the left the performance trend, this week
  against the target, and the strongest group; under the stage the card
  «Muskelgruppen» with «Alle 10» and the four rated groups that changed
  most, rising or falling, by the size of the change (`homeRows`; ties in
  the groups' order) — today's data and rules: the figures are
  `shownPerformance()`'s and the rows Muskelgruppen's. A row or a muscle
  opens the group's sheet over Home, as on Muskelgruppen (D185). The
  streak waits for block 2a.
- **The dock** floats over the page: «Pläne», «Training starten» (or
  «Training fortsetzen» while the day has a session) and «Erfolge». It
  stands only on Home; the page scrolls under it, and nothing operable or
  readable stays under it at the page's end.
- **The pieces moved without a change of behaviour** (plan, step 4): the
  start of a workout and its plan chooser into the dock; the training
  plans to Pläne; to Einstellungen the weekly target, the pause, the
  weight unit, the backup, the language, the measuring display, the
  credits and, in a preview build, «Einführung ansehen». «Pläne
  verwalten» in the chooser now leads to Pläne. Erfolge is an empty state
  that says why and offers «Training starten».
- **The four tabs are gone from the interface**; Heute, Verlauf, Rang and
  Bereiche, their screens and Mind's code stay in the tree until block 1b
  removes them with the data path. Running's target is not offered:
  Running leaves with WP4 (konzept §2).

**What it replaces.** The tab bar and its four places; D161 and D182 as
far as Heute's Gym label leads to Muskelgruppen (there is no Heute in the
interface — Home is one tap from Muskelgruppen by «Alle 10»); D200's hub
intent (the plans are a place of their own now, not a part of the hub).

## D211 — Edge to edge: the stage behind the status bar (K13)

**Decision.** The status bar is `black-translucent`: the web view reaches
the top edge and iOS draws a white clock over the app. So every screen
begins with the stage — Home's large, every other place's a header with
its title (`StageHeader`) — and a band as tall as the safe area
(`StageBand`) keeps the clock on violet while the page scrolls under it.
The screens that get their new form later carry a violet header until
then: the workout, the exercise detail and the plan editor (their
`.gym-session__header` is the stage's), and the old onboarding a violet
band behind the status bar. The dock floats over the home indicator.

**The body's still for Home.** The camera's angle is fixed (D182), so a
still fits any box of the same height; Home's box is narrower and taller
than Muskelgruppen's, so it has its own still
(`features/home/assets/body-home.webp`, `render-body-preview.mjs … home`),
rendered transparent at the box's height. It stands where the canvas will
draw the body until the first picture — and «Training starten» is tappable
before the viewer's code or the model has arrived.

**What it replaces.** D163's status bar `default` for the rest of WP3,
and D202's, in this repository and in the preview's own `index.html`.

## D212 — The checks of block 1a, the preview's database, and the tagline

**Decision.**

- **`scripts/verify/wp4-shell.mjs`** holds the shell at 320, 360, 393 and
  430: Home before and after history and every place — no wider than the
  screen, nothing cut sideways, every control a 44px target, every run of
  text at 4.5:1 on its pixels down the whole page; the muscle sheet over
  Home and the workout's header; nothing under the dock; the two-tap
  table of contract §15 walked tap by tap for everything 1a has; the
  addresses; less transparency; the body without WebGL; «Training
  starten» with the viewer's code and the model held back.
  `onboarding-7e.mjs` ends on Home and reaches the rehearsal from the
  settings. `.github/workflows/verify-wp4.yml` runs the typecheck, the
  tests, the builds and these with `body.mjs` on every push to the WP4
  branch. **Almost every suite of WP3 reaches its screen through the
  tabs and fails at its first step**; block 1b rebuilds or retires each
  (`docs/wp4/inventar.md`, part 3). `npm run verify` without a selection
  is therefore red until then, and says so in the README.
- **The preview opens `momentum-gym-preview-1a`** (plan, "Die Datenbanken
  der Vorschau"): still schema 5, so it never touches the WP3 preview's
  `momentum-preview` on the same origin; each later block of WP4 opens a
  database of its own.
- **The tagline** (Q29): «Dein Körper zeigt, wo du stehst.» in
  `index.html` and the manifest.

**What it replaces.** The tagline «Sieh, wohin dein Leben steuert.».

## D213 — STOP 1a of WP4: every recommendation, and the standing instruction for every STOP

**Decision.** The owner accepted all five recommendations of
`docs/wp4/stop-berichte/stop-1a.md`, §5, on 9 December 2026:

1. **The values of the stage stay** as block 1a measured them (D209): the
   first stop `#6858e5`, the breath inside the band of the status bar, the
   haze at 0.2, the solid glass `#675dd2`.
2. **`claude/momentum-wp4` is fast-forwarded** to the state of STOP 1a
   (`6780d7c`). Done on 9 December, without force.
3. **A session of WP4 may push the preview build to `main` of
   `Hnd7k02/Momentum-preview`**, and to no other `main`. GitHub Pages
   publishes that repository from `main` only.
4. **A plan gets an address of its own in block 4**, with the new plans
   screen (assumption A16). Until then Back in the plan editor behaves as
   it did in WP3.
5. **«Training fortsetzen» after «Fertig» stays** until block 3a rebuilds
   the workout and decides what the dock reads once a workout is finished.

**The standing instruction** (answers 2 and 3, written into
`docs/wp4/prompts/prompt-wp4-gym-rework.md`, §2): at the STOP of every
block a session that worked on a branch of its own fast-forwards
`claude/momentum-wp4` to its state and pushes the preview build, with a
database of its own, to `main` of `Momentum-preview` — both as a
fast-forward only, never forced. Where one of the two cannot be done, the
session stops and says why.

**What it replaces.** The prompt's "Du committest und pushst auf
`claude/momentum-wp4`. Kein anderer Branch" for a session that the
harness gives a branch of its own; nothing else.

## D214 — The data path of WP4: a database of its own, schema 6, backup format 4 (O6)

**Decision** (the owner's answers to questions 6, 12 and 13 of STOP 0 and
the addendum of 8 December, D205; `docs/wp4/datenweg.md`, way (a); built
in block 1b).

- **The Gym app opens `momentum-gym`** and nothing else. A build may name
  another database of that family (`VITE_MOMENTUM_DB`, for the preview:
  `momentum-gym-preview-1b` in this block); a missing or malformed name,
  and the name `momentum` itself, fall back to `momentum-gym`. **No build
  of WP4 opens `momentum` with a version**, so the database of the app
  before WP4 is never upgraded, and none is created on a device that had
  none (`storage/db.ts`, `preview.test.ts`).
- **Schema 6 is the first version of the new database**, created in one
  step: eight stores — `settings`, `configSnapshots`, `exercises`,
  `gymPlans`, `gymSessions`, `gymSets`, `weightEntries`, `pausePeriods` —
  with the indexes their repositories read. The numbering continues from
  the five versions before WP4, so no new file can be taken for an older
  one. There is no `domains` store: Gym is not an area that can be off.
- **A snapshot carries three things** (`core/config/snapshot.ts`): the
  weekly target, the write window (`sessionWindowDays`, one day until
  K11) and the exercise-day metric (`gymMetric`: the best working set,
  its divisor 30, the median — D150, D175 — without the curve's value,
  which went with the rating). The weekly target in force today stands in
  the settings (`weeklyTarget`, `null` until the introduction has asked);
  a past week reads its target from the snapshot of its Monday (D127,
  `weekTargetOn`). The first snapshot is written when the introduction is
  finished, effective that day: **a day before it has no configuration,
  and nothing can be written for it** (assumption A10).
- **Backup format 4**: the same identifier, the eight collections, every
  record checked — a set's grams and repetitions, the groups a record
  names, a workout's week and its configuration, a plan's lines — and the
  file checked against itself: a set belongs to a workout of the file and
  of its own day, a workout to a snapshot of the file, a day has one
  workout. A missing collection is a broken file, not an empty one.
  Records are ordered by id by code unit, so two exports of one profile
  are the same bytes on every device.
- **A backup of the app before WP4 (formats 1 to 3) is refused**, whole,
  whatever it holds, and nothing changes. The app says: «Dieses Backup
  stammt aus der früheren Version von Momentum. Die neue App kann es nicht
  übernehmen.» The file stays valid for the build that wrote it.
- **The old data is kept and never taken over** (`storage/legacyData.ts`).
  The app asks the browser which databases exist (`indexedDB.databases()`)
  and opens the old one only when the user asks for its file, without a
  version and read-only. «Daten der früheren Version sichern» stands in
  the settings **only on a device that holds the old database** and writes
  the file the old build wrote: format 3, schema 5, its app version, its
  nineteen collections in its order, every row as it is stored. The live
  app looks for `momentum`, the preview for `momentum-preview`, never one
  for the other's. An old database at another schema is said to be
  unreadable and left as it is; a browser that cannot list its databases
  is offered nothing. Nothing in the app deletes the old database.
- **The preview is a statement of the build** (`VITE_MOMENTUM_PREVIEW=1`,
  `app/preview.ts`), no longer "the database is not called `momentum`":
  with a database of its own name the live app would have taken itself for
  the preview.
- **The app has no plans of its own making and prepares none**: no
  template, no import of the owner's plans (the addendum, questions 6 and
  12).

**What it replaces.** D46 and the rule "an older file always imports"
(`backupCompat.test.ts` until now); the five migrations and the
`transforms` they declared (the rule in `CLAUDE.md`, "Migrations", stays
as a rule for the day this database gets its second version); D139 and
D140 as far as Food's stores and collections stayed in the schema and in
a backup — they stay in the old database and in its file; D121's empty
`tombstones` store; D115's `restDays` store; D66's stored id `mental`;
D112's question about the generic sport log; D126's persisted
confirmation state.

## D215 — The take-down of block 1b: Momentum is a Gym app

**Decision.** With the data path, everything that only Mind, Laufen, Food,
the generic sport log, the rating, the ranks, the Boss and XP read has
left the tree, in the order of `docs/wp4/inventar.md`, part 2:

- **The screens**: Heute, Verlauf, Rang, Bereiche with their terminals,
  Laufen, the Gym hub with its four cards, Mind's sheets.
- **The core**: `core/scoring` (the curve, 40/60, the Endurance Phase,
  decay tiers, the day score, the 1–10 scale, XP), `core/ranks`,
  `core/boss`, `core/rating`, `core/ledger`, `core/decay`, `core/running`,
  `core/trends`, `core/food`, `core/migration`, `core/domains`,
  `core/dates/editWindow.ts`, and from `core/config/closure.ts` everything
  that judged a day or a week for a charge.
- **Storage**: the services of the rating, the Boss, the history, the
  promotion and the legacy sport log; the check-in service — of which the
  write rule (`services/writeRule.ts`) and the training week
  (`services/trainingWeekService.ts`) remain, each a service of its own —
  and six repositories.
- **Tests and checks**: the tests of all of the above; the golden files
  and fixtures that only they read; the browser suites that lost their
  subject. The suites of WP3 whose screens still stand and which a later
  block rebuilds lie under `scripts/verify/wp3/`, with the harness they
  were written against, and are not run (D216).
- **Texts**: 431 of 809 keys in each language.

**What stays, and why.** `core/gym` with its two metrics (the one before
D150 is read by no day of this database and leaves with K1 in block 2a);
`core/pause` and the pause planner — a pause is a stored fact that K3 and
K4 read from block 2a, and until then it changes nothing derived (the
sentence that said a streak breaks during a pause is gone, because K10
says the opposite); `core/streaks` cut down to the week streak, as the
starting point for K4; the status tokens the body, the rows and the
muscle sheet read, until block 2b.

**What it replaces.** The product rules of `CLAUDE.md` that concern the
Boss, the ranks, the areas, Mind, Laufen, Food, Heute and Gestern, the
hub, decay and abstinence, the pause as a suspension of penalties, and
the curve — D110, D113, D116 as far as it speaks of penalties, D118,
D119, D124 to D126, D134 to D136, D139 to D144, D161 as far as it speaks
of Heute and the hub, D177 to D180 as far as they speak of the curve and
the rating (the band of D180 stays until K3), D200's hub intent. D127
stays as the Monday rule; D128 to D133, D137, D150, D151 and D175 stay.

## D216 — The introduction of variant A, as built and as measured (addendum §3)

**Decision.**

- **Four pages**: Willkommen, the weekly target, the unit, «Alles bereit»,
  then Home. The words are the addendum's, word for word; where it is
  silent the draft's stand (`docs/wp4/design/onboarding-a.html`): «Frage 1
  von 2», «Mit einem Training ist die Woche voll.», «Kilogramm», «Pfund»,
  «Wochenziel 4× · Kilogramm», «Danach öffnet sich Home.», «Wähle zuerst
  ein Wochenziel.», «Wähle zuerst eine Einheit.». One sentence is the
  session's: «Ab einem Training ist die Woche gehalten, mit 2 voll.» for a
  target of two, where the draft's pattern would say «Ab 1 Trainings».
- **Nothing is chosen for the user** (D197, kept): seven marks and two
  units open with none pressed. **The button waits**: it is never
  disabled; it takes a tap and says why — as a line above it, and as its
  description for a reader that does not see its look.
- **Nothing is written until «Zu Home»**: then the weekly target and the
  unit go to the settings and the first snapshot is written (D214). A
  target outside 1 to 7 or an unknown unit is refused, never replaced by
  a default.
- **Glass with a blur, here and nowhere else** (contract §2.5): white at
  14 % over a blur of 24px, as a layer behind a card's content, never the
  card itself — what a card says changes, and a box that repaints its own
  content under a `backdrop-filter` is what D199 found. Where there is no
  blur, or less transparency is asked for, a card is solid.
- **The star is the icon's own path** (`OnboardingStar.tsx`, held against
  `public/icon-full.svg` by a test); the icon is not touched.
- **Type** is the system font at the steps of the contract (40, 28, 22,
  17, 15, 13, 11). The addendum's rule — a measure of the draft times 1.365
  is the measure in the app — lands between steps almost everywhere; each
  size is built on a step and the draft's order is kept. Only the two
  largest lie above their computed measure (28 → 38.2 → 40 for the two
  hero titles, 30 → 41.0 → 40 for «kg»); every other lies on the step
  below it: 24 → 32.8 → 28 (a question's title), 17 → 23.2 → 22 (the
  button), 14 → 19.1 → 17, 13.5 → 18.4 → 17, 13 → 17.7 → 17, and the
  smallest text **15** where the draft computes to 17.1 (the three
  points) and 16.4 (the sentence under the marks, the units' names, the
  line above the button). At 15 the welcome page fits a 320px screen
  without scrolling. No size was lowered to reach a contrast. Whether the
  smallest text goes to 17 is the owner's (STOP 1b, question 7). *(This
  entry first said "on the nearest step and never below the draft"; that
  was not what was built, and was corrected at the STOP.)*

**Where the build departs from the draft, each by measurement** (addendum
§2, rule 3: the ground is deepened, never the text made smaller):

- **The gradient** is `#9c88f4 0px, #6a5ae6 150px, #5645df 230px, #4a3fcf
  72%, #2f2899 100%` instead of `#9c88f4, #6f5fe8 40%, #4a3fcf 75%,
  #2f2899`. On the draft «Frage 1 von 2» read 2.98:1 and the lines in the
  glass cards 3.0 to 3.4:1; now every line reads at least 4.72:1 at its
  lightest. The light of the icon stays in the first 150px from the upper
  left — the status bar, the back button, the star. From about a third of
  the page to its middle the ground is a little deeper than the stage's
  (`#5645df` against `#5e4fe0`): a glass card lightens what lies behind it.
- **It is painted on the page and scrolls with it**, so a line stands on
  the same part of it on a short screen as on a tall one.
- **All small text is white**; the draft's second tone at 86 % is gone.
- **A mark not chosen is a ring**, without the draft's fill at 12 %
  (its digit read 3.9:1); **the disc behind an icon** is filled at 8 %
  instead of 16 %, and the first icon is the stage's mint `#a3f5cb`
  instead of `#7ff0b4` (2.6:1 before, 3:1 as a symbol now).
- **Without a blur a card is the solid `#675dd2`** of the stage's glass
  (5.16:1), not white at 22 % over the gradient (4.17:1).

**The checks** (`scripts/verify/onboarding.mjs`): every page in every
state at 320, 360, 393 and 430, on a short screen, with a safe area, with
less transparency and in English — width, cuts, 44px targets, and every
line at its pixels against the middle and the lightest tenth of its
ground; nothing chosen, the waiting button, nothing written until the
end, the stored result; no database of the old app; and the rehearsal on
a preview build, which leaves every store byte for byte.
`update-in-place.mjs` holds the update from the live state `f42823f`:
the old database byte for byte, the introduction, the old data as the
file the live build wrote, an old backup refused, and the way back.
`npm run verify` runs six suites; the suites of WP3 that a later block
rebuilds are parked in `scripts/verify/wp3/`.

**What it replaces.** Mock-up 10; D190 to D193 and the opening page of
D192 (the four exceptions of the old introduction, «Let’s get it
started», «Screen antippen»); D197's wording as far as it names areas and
questions. What stays of D192 and D197: nothing is chosen for the user,
and «Weiter» waits and says why.

## D217 — The service worker precaches past the browser's HTTP cache

**Decision.** `src/sw/serviceWorker.js` fills a new build's cache with
`new Request(url, { cache: 'reload' })` for every precached file, instead
of a plain `cache.addAll(PRECACHE)`.

**Why.** GitHub Pages serves a site with a freshness of ten minutes
(`Cache-Control: max-age=600`). A plain `addAll` in the worker's install
may be answered from the browser's HTTP cache. A worker installed within
ten minutes of the page's last fetch of the shell over HTTP — which is
when the *previous* worker was installed, since navigations are otherwise
answered from the worker's own cache — then stores the previous build's
`index.html` under the new build's cache name and serves it from then on:
the page asks for the old build's scripts, which the server no longer has.

**How it was found.** `update-in-place.mjs` served its two builds through
`vite preview` until this block, which sends no such header (the inventory
of block 0 named that, and `CLAUDE.md` forbids `vite preview` for checks,
D163). Served as Pages serves them, the update to the Gym app left the
page on the live build's shell after «Neu laden»: the live build had been
installed a minute before. With the request past the cache the update
lands.

**Its limits.** It mends the worker of this build and of every build
after it. The worker that is live cannot be changed any more: an update
*to* it within ten minutes of an install of the Gym app — the way back —
can meet the same thing (`HANDOVER.md`, "Risks"). On the owner's phone the
live worker was installed weeks ago, so the update to the Gym app is not
affected either way.

**What it replaces.** Nothing recorded: the plain `addAll` was the worker's
first line of code.

## D218 — An installed app is as tall as the display, and a pull beyond a place's start shows the stage

**Found** on the owner's iPhone after STOP 1b, in the preview added to the
Home Screen (iOS with `black-translucent`, D211): the introduction ended
above the display's bottom edge by about the height of the status bar, with
the body's flat ground below it; and on Home a hard pull downwards uncovered
the light ground between the status bar's band and the stage. His rule:
however far one scrolls, it never turns white at the top or the bottom.

**Decision.**

- **In an installed app the page is `100vh` tall** (`@media (display-mode:
  standalone)`: `html`, and the two fixed layers that fill the display, the
  introduction and a sheet's scrim). With `black-translucent` the web view
  begins at the display's top edge, but `height: 100%` and `inset: 0`
  resolve against a viewport shorter by the status bar. In a browser nothing
  changes: there `100vh` would reach under the browser's own bars.
- **Above the start of every place's scroll port lies the stage's colour**,
  a display tall (`.place__scroll::before`, `--stage-surface`). iOS lets a
  scroll port be pulled past its start whatever `overscroll-behavior` says;
  the pull now shows more stage. It adds no height and cannot be scrolled
  to (`wp4-shell.mjs` holds both). A place ends on the light ground, and a
  pull beyond its end shows that same ground; the introduction's ground
  beyond both ends is its flat violet (`--onboarding-surface`).

**Not measured in the session.** Chromium neither has the shorter viewport
nor the pull; both are the owner's checks on his iPhone, and the first rule
is written from what his screenshot shows, not from a WebKit the session
could run.

**What it replaces.** Nothing; it completes D211.

## D219 — K1: an exercise-day is the mean of its best three working sets; the record is the best set of all time

**Context.** Block 2a of WP4 (`docs/wp4/plan.md`): the core, with tests and
no new interface. Until now an exercise-day was worth its best working set
alone (D150, D172–D175) and a range compared medians of its first and last
days. The concept's K1 (`konzept.md` §4) replaces the day's value; the
owner's answer to O6 (D205, D214) gave the app a database of its own, so K1
is not an era but the metric of that database from its first day.

**Decision.**

- **A set scores `load × (30 + reps)`** — the strength score of D150,
  unchanged, in its integer form (`setScore`, `core/gym/performance.ts`):
  whole grams times a whole number, so two identical sets always score the
  same bits.
- **An exercise-day is worth the mean of the set scores of its working
  sets, and of the best three where the day has more** (`exerciseDayValue`).
  The best set alone overlooks the commonest progress, filling up the later
  sets; the mean of all sets punishes a fourth, lighter set. A warm-up
  never counts (D151). A day whose sets are all warm-ups, or describe no
  work, is no exercise-day: `null`, never a nought.
- **A session** of an exercise is a day on which it has at least one
  working set (O2). The interface says «Einheit».
- **The record of an exercise is its highest set score of all time**
  (`core/gym/records.ts`) — over every session, not a range. Of two days at
  the same score the earlier holds it: the later one matched it. **A record
  is reported only from an exercise's second session** (assumption A7):
  what a new set is held against is the record standing *before its day*
  (`recordBefore`), and on the first day there is none. Derived on every
  load, like everything else; block 3b gives it its screen.
- **The snapshot names the metric**: `gymMetric: { id: 'meanTopSets',
  repsDivisor: 30, topSets: 3 }`. `gymMetricOf()` stays the one reader. A
  snapshot with another id is one this app does not know, and a backup that
  carries one is refused. A later change of the metric can be an era
  (inventory, part 4); today there is one.

**What it replaces.** The day's value of D150 and D172–D175 (the best
working set) and the comparison of a range by medians of its first and last
days (D173, D175): there is no range in the rule any more (D221). The 30 in
the score stays the one documented constant of its kind (D150). The oldest
arithmetic of the pipeline, `reps × load` (D84), which no day of this
database was read by, is gone with its tests
(`performance.strength.test.ts`).

## D220 — K2: every exercise has a distribution over the muscle groups, and a set stores the one it was logged under

**Context.** Until now an exercise had groups and, among them, primary ones
(D87, D92, D93), and three places read "belongs to a group" in three ways
(question 17 of STOP 0). The concept's K2 gives every exercise a fixed
distribution; the owner's answers to O4 and to question 17 (D205) settle
the rule for an exercise of the user's own and what belonging means.

**Decision.**

- **Every catalogue entry carries `shares`**: whole percents over its
  groups that sum to 100 (`core/gym/catalogue.ts`, 134 entries — 68 with
  one group, 39 with two, 27 with three). Curated estimates, written down
  per entry and never inferred from a name (D171, D188); the owner checks a
  sample at STOP 2a (`STOP_SAMPLE` in `catalogue.test.ts`). An entry's
  groups and primary groups stay what they were: the search still finds a
  group by its primary role, and no id, role or name of the 49 oldest
  entries changed. `catalogue.test.ts` holds for every entry: the shares
  are whole and positive, name exactly the entry's groups, sum to 100, and
  a primary group never holds less than a group that is not.
- **An exercise belongs to a group from a share of 20** (`sharesEnough`,
  `MUSCLE_SHARE_THRESHOLD`, `core/gym/distribution.ts`) — for the state,
  the trend, when the group was last trained, the exercises listed under it
  **and the work volume** (question 17). Below a fifth an exercise gives a
  group nothing at all: the bench press is a tenth shoulders and trains
  them for no purpose of this app. A distribution's bar may still show the
  small shares.
- **A set stores the distribution it was logged under** (`GymSetRecord.shares`)
  in the place of its groups and roles (D151's principle: where a fact is
  cheaper to record than to snapshot, record it on the row). `addSet` reads
  the catalogue's distribution for a built-in exercise — never the stored
  record's groups, which are an anchor for id and name — and the rule's for
  an exercise of the user's. Nothing that happens to an exercise afterwards
  changes what a set already logged counts for.
- **An exercise of the user's has one primary group and at most two more**,
  and the distribution follows from the choice: **100, 70/30 or 60/20/20**
  (O4; `customDistribution`). With 60/20/20 every chosen group counts —
  60/25/15 would have let the second one count for nothing. The services
  refuse any other choice (`ExerciseGroupsError`), the form cannot produce
  one (`CUSTOM_GROUPS_MAX = 3`, exactly one primary), and a backup with one
  is refused.
- **Which groups an exercise belongs to is the distribution of its latest
  session** (`ExerciseTrend.shares`) — one answer for the state, the trend,
  the last training day and the exercises in a group's detail, as
  `exerciseGroups` gave one until now (D186). The work volume reads each
  day's own distribution (D152). The two differ only for an exercise of the
  user's that was remapped.
- **Backup format 4 stays, and requires `shares` on every set**: a
  distribution, whole, positive, summing to 100, no group twice. A file of
  the preview before this block has none and is refused whole, with the
  sentence for a file this app cannot read; only preview data existed
  (`docs/wp4/plan.md`, «Die Datenbanken der Vorschau»). The preview of this
  block opens a database of its own.

**What it replaces.** The roles' shares of D92 (70/30 by role), the three
readings of belonging (`exerciseGroups`, the volume's roles,
`lastTrainedBefore`), `muscles`/`primaryMuscles` on a set (D87, D151 —
`loadType` and `warmUp` stay), and `core/gym/muscles.ts`.

## D221 — K3: the trend of an exercise, the value of a group, five states, the fading, and the pause that freezes

**Context.** A group's state was a change over a chosen range, 30 or 90
days, rounded to a whole percent, in a one-sided band (D153, D164, D180),
decided in `features/gym/muscleState.ts`. The concept's K3 (`konzept.md`
§6) replaces the rule; the owner accepted the recommendations to O2, O9 and
O11 and assumption A1 (D205).

**Decision.** One place makes a number a state: `core/gym/trend.ts` and
`core/gym/state.ts`. It reads the whole history, and **no time window**.

- **The trend of an exercise** is the median of the values of its last
  three sessions against the median of the three before (O9b: the median,
  not the mean — one light day does not move it). With four or five
  sessions it is two against two, and of five the oldest rests (O2). With
  fewer than four there is no trend: an absence, never a nought.
- **The value of a group** is the mean of the trends of the exercises that
  belong to it, weighted by their share of it. An exercise without a trend
  is left out of the mean; a group with none has no value.
- **It is shown with one decimal** (A1): rounded to tenths of a percent,
  half away from zero both ways, never a minus nought (`shownTenths`).
  **The band is on the shown figure** (O9c): above +2,0 % it rises, below
  −2,0 % it falls, between them it holds — so a figure and its state can
  never part. `signedTenthsText` prints the tenths the rule decided on,
  from whole numbers.
- **Five states**: rising, holding, falling; **new** — trained, and no
  exercise of the group states a trend yet; **untrained** — never, or not
  for more than 21 days. A new group says how far it is from its first
  trend: the sessions of its exercise that has the most (`sessions`).
- **The fading** (`fadeOf`): from day 10 without training to day 21 a
  group's colour goes back to the body's own, evenly — (days − 10) ÷ 11 —
  whatever its state; from day 22 it is untrained. The figure does not
  shrink while the colour fades: nobody got weaker by not training for two
  weeks (O9, second finding).
- **A pause freezes everything**: no day of a stored pause counts towards
  those days (`pausedDaysBetween`, `idleDays`). This is the first reader of
  a pause (D116, D215). The trend itself knows no pause: sessions are
  sessions.
- **«Leistungstrend»** is the mean of the values of the groups that state
  one, each with equal weight, read by the same rounding and band.
  **«Stärkster»** is the rising group with the highest value, and nobody
  where none rises (D184). **«uneinheitlich»** stays a word and no state:
  the exercises of a group more than ten points apart as shown (D186).
- **A line is the value as of each training day** (`groupLine`,
  `exerciseLine`): the group's value, or the exercise's trend, reckoned as
  if that day were the last — so it ends on the figure, by construction
  (D187), and begins on the baseline of the first day (D170).
- **The range chooses what a chart shows, and nothing else**: the part of
  a line and of the work volume. The state and the figure are the same
  whatever range is chosen.
- **The rule is constants, not a snapshot** (`GYM_TREND` in
  `core/config/constants.ts`): a state is always today's reading and
  nothing stored depends on it. Only the day's metric is historical (D219).
- **Order is part of the result**: sessions by date, exercises by id, the
  weighted sum in that order — the same sets give the same bits on every
  device. Five golden files hold a profile to it (D223).

**Read literally, and asked at STOP 2a:** an exercise that is no longer
trained keeps its last trend and goes on entering its group's value for as
long as the group itself is trained. The check profile shows it (the back
holds at +0,5 % with a row machine last used five weeks ago, at −0,9 %
without it).

**What it replaces.** The range's comparison and its two constants (30 and
90 days as what a state reads), the whole percent (D153), the one-sided
band (D180), "three exercise days and an exercise on two" (D164), "Zu
wenig Vergleichsdaten" as a state — it is «neu» — and the rule's home in
`features/gym/muscleState.ts`, which now only hands the core's states to
the screens of WP3 under the names they still draw by. `src/core` no
longer knows nothing of the rule (CLAUDE.md, D153): it owns it.

## D222 — K4: held, full, the streak and the full weeks

**Context.** `core/streaks` held the week streak of WP3 (D127): a week
either reached its target or broke the streak. The concept's K4
(`konzept.md` §7) rewards half a target; assumptions A9 and A11 (D205) say
what the first week and a late entry do. Block 2a builds the core; Home
shows it in block 2b, «Erfolge» in block 5.

**Decision** (`core/streaks/index.ts`, `weekStreak`).

- A week runs from Monday to Sunday and is measured against **the target of
  its Monday** (`weekTargetOn`, D127): a change applies from the next week.
- **Held** from half the target, rounded up (`heldFrom`: 1, 1, 2, 2, 3, 3,
  4 for the targets 1 to 7); **full** at the target.
- **The streak** is the number of weeks in a row that are at least held.
  The running week never breaks it, and counts as soon as it is held.
- **Full weeks** is a second count over all time; a break does not reset
  it.
- **A week with a day of pause** is neither a break nor a gain, unless it
  was held or full all the same. The second reader of a pause.
- **The week the app was set up in** counts when held or full and is never
  a break (A9). A week before it has no target: no data, no part of this.
- **Derived on every load** (A11): a workout entered later for a past day
  gives another answer next time. Nothing of a streak is stored.

`loadWeekStreak` (`trainingWeekService.ts`) reads the workouts' days, the
snapshots and the pauses and hands them over. A workout counts from its
first saved set (D128), warm-ups included (D151).

**What it replaces.** The all-or-nothing week of WP3's streak. Home's
«Diese Woche» still reads `loadTrainingWeek` until block 2b.

**Not touched.** The introduction prints "from how many a week is held"
with an arithmetic of its own; it is frozen until the owner's answers to
STOP 1b, and `heldFrom` is held to the same seven values by a test.

## D223 — Block 2a as built: one read of the whole history, the screens of WP3 on the new core, a check profile and what deriving costs

**Decision.**

- **One loader.** `loadGymOverview(today)` reads every set up to a day once
  and derives all of it — sessions, trends, the ten states, the records —
  and hands on the sets for the work volume (D152). `overviewOf()` is that
  composition, pure, and the only one. The loaders by range
  (`loadGymHistory`, `loadGymRange`, `lastTrainedBefore`) and the fields no
  screen read (`comparisons`, `recent`) are gone. A change of the range on
  Muskelgruppen loads nothing.
- **The screens of WP3 read it until block 2b.** No layout and no colour
  changed. What changed, because it stated a rule that is no longer true:
  the words of the states and of the empty states (the contract's, §14:
  steigt, hält, fällt, neu, nicht trainiert, «Einheit», «Letzte 3 Einheiten
  gegen die 3 davor»), the decimal of every figure, and the empty states —
  none depends on a range any more (`muscleGap.ts`: never, nothing to
  score, everything untrained for more than 21 days, too few sessions).
  The exercise detail's caption says «2» where the trend is two against
  two.
- **A check profile as code** (`core/backup/checkProfile.ts`): a backup
  written in weeks back from the day it is made for — thirteen exercises
  over ten weeks, all five states, two groups fading, a pause that freezes
  them, an uneven group, a target raised from three to four, a streak of
  held and full weeks — and it shows all of it on every weekday it is made
  on. It reaches a database through the import, like any data. Five golden
  files (`.github/fixtures/wp4-profile/`) hold what is derived from it on
  the day it was made and 1, 7, 14 and 22 days later.
- **What deriving costs, measured** (`gymCost.test.ts`, in the place of
  `replayPerformance.test.ts`): three years of four workouts a week, 14 928
  sets. Deriving sessions, trends, states and records: about 9 ms; the work
  volume of every week: about 23 ms; the streak over 156 weeks: about 9 ms;
  loading through the test's database and deriving: about 130 ms (Node, the
  session's machine). The budgets are an order of magnitude above (250 ms
  and 4 s), and twice the history may cost about twice the time. Nothing
  derived is cached, and by these numbers nothing needs to be.
- **The tests of the screens build their data from sets**
  (`features/gym/fixtures/overview.ts`, through `overviewOf`), never a
  hand-written status: a test cannot show a state the core would not give.
- **The preview of this block** opens `momentum-gym-preview-2a` in the
  checks; no preview is published at STOP 2a (plan).

**What it replaces.** D186's `exerciseGroups` and `exerciseSpans`, the two
range constants as what a state reads, and the golden test of the rating
that went with block 1b.

## D224 — An exercise nobody trains any more rests: it keeps its figure and gives its group nothing (question 2 of STOP 2a, built as recommended)

**Context.** K3 read literally lets every exercise of a group speak for it
for ever: a row on a machine trained four times in spring and never again
keeps entering the back's value in autumn, with a trend nothing can move
any more. The check profile shows it — the back reads +0,5 % with the
machine row and −0,9 % without it, and only the second is what the user
did in the weeks the figure claims to speak of. The concept is silent on
it. The owner was asked at STOP 2a (question 2) and had not answered when
block 2b began; his instruction was to build on the recommendation and to
list every place that hangs on it.

**Decision.**

- **An exercise rests** once more than 21 counted days lie between its
  last session and the last training day of its group
  (`restsOn`, `core/gym/state.ts`). No day of a pause counts, as for
  «nicht trainiert» — the same number and the same way of counting, so the
  app has one notion of "not for a long time".
- **Resting, it gives the group nothing**: not its value, not its line,
  not «uneinheitlich». It still belongs to the group, is listed in the
  group's detail, keeps its own trend and its own detail — under the word
  «ruht», its figure without a state's colour and its row without a line.
  One session, and it speaks again.
- **A group's value therefore changes on a training day and never by
  itself**: whether an exercise rests is measured against the group's last
  training day, not against today, so a figure cannot move while nobody
  trains — and a group's line ends on the figure the row prints.
- **One switch**: `GYM_TREND.EXERCISE_RESTS_AFTER_DAY`, 21. `null` is K3
  read literally — every reader takes the rule as a parameter with that
  default, and `state.test.ts` holds both answers against each other on the
  same sets. No surface hands a rule in.

**What changes if the owner answers otherwise.** With `null` — the
figures of the STOP 2a report, which was written before the switch: the
back of the check profile reads +0,5 % instead of −0,9 % (still «hält»),
the biceps, which lists the same row, +5,3 % instead of +5,5 %, and
«Leistungstrend» +2,3 % instead of +2,1 %; no row says «ruht»; the golden
files of the profile and the table in `scripts/verify/muscles.mjs`
follow.
With another number of days: that constant and the same files. Nothing is
stored either way — a state is today's reading of the sets.

**What it does not do.** It hides nothing and deletes nothing, it does not
touch an exercise's own trend, its record or the work volume, and it is no
time window on the group: a group trained with one exercise only reads
that exercise's whole history, as K3 says.

## D225 — The body's colours of WP4: one colour of its own, three of the stage's, and a shimmer for a rise (contract §7, §8; O11)

**Context.** Until block 2b the body drew the five states of the core with
the tones of WP3: three neutral greys and a tint mixed from white whose
strength grew with the change. The contract gives the body three colours
on a violet stage, the owner's answer O11 says how strong each is, and the
plan asks for a measurement first: what shimmer and light spot cost, and
whether the light must be set again for the darker stage.

**Decision.**

- **One colour of its own**, `--body-base`: every group that says nothing
  — never trained, not for more than 21 days, or before the history is
  there — and the neutral zone of head with neck, hands and feet. The
  three greys of WP3 (`--body-held`, `--body-dimmed`, `--body-inert`) are
  gone: an untrained group is no darker than a hand, and the neutral zone
  is still no state, takes no tint and is never chosen.
- **Three state colours, the stage's** (`--stage-up`, `--stage-hold`,
  `--stage-down`), mixed from the body's colour by one recipe (`BODY_MIX`,
  `bodyTone()` in `features/body/tokens.ts`, O11): «steigt» from three
  tenths of the green at +2,1 % to all of it at +8,0 %, with a glow of its
  own from 0.05 to 0.15; «hält» and «neu» nine tenths of the light green,
  one tone; «fällt» seven tenths of the amber with a glow of 0.04, one
  tone whatever the figure. `stateIntensity()` is still the one place a
  strength comes from, and only a rise has one.
- **The body has four tones for five states**: «hält» and «neu» share the
  light green. The word, the chip and the row keep them apart.
- **Fading** scales mix, glow and shimmer by what is left (`1 − fade`,
  `MuscleStatus.fade`): on day 21 the group is the body's own colour, and
  its figure still stands in the row.
- **A selection steps everything else back**, into `--body-rest`: the
  chosen group keeps the colour it had, and the neutral zone steps back
  with the rest. A selection has no colour of its own.
- **The shimmer of a rise is geometry, not a blur** (`BodyShimmer.tsx`):
  behind each rising group one soft patch facing the camera — full in its
  middle, half at the group's edge, nothing `--body-shimmer-reach` beyond
  it — whose colour the graphics chip interpolates between its corners.
  The body covers all of it but the rim. All patches are **one mesh**: one
  draw call more where anything rises, none where nothing does. Its
  strength is the rise's own mix, so it grows and fades with the green.
  No other state has one.
- **The light spot under the feet** is the ground disc of block 7B with a
  white glow of 30 % (addendum §2): still one disc and one of the twelve
  draw calls.
- **The body says what it draws** (`drawnTone`, `data-drawn` on the
  viewer): `up`, `hold`, `down` or `base` for each group, read back from
  the colour its material is mixed towards — the terms the browser check
  compares the rows and the detail with (D229).
- **A material the hook makes keeps the name the model's own carried**
  (`slotMaterialName`): the loaded scene is cached and resolved again by
  material name at every mount of a viewer, and a renamed material made
  the second mount fall back to the flat figure.

**Measured** (`scripts/verify/body-colours.mjs`, the session's Chromium,
software rendering, the body's box at 430 × 526):

- A patch of the chest, the trunk, a thigh and a shoulder, drawn in a
  state against the same patch in the body's own colour: the ratio per
  channel is the recipe's mix plus the state's glow, within 0.06, for
  «hält», both ends of «steigt», «fällt» at −2,1 % and at −12 % (one
  amber: the two differ by at most 0.04), and a rise a third faded. A
  chosen group keeps its colour (1.00), everything else reads the ratio of
  `--body-rest` to `--body-base` (0.68 0.68 0.72).
- **The light stays as it was.** On the violet stage nothing burns out
  (50 of 31 971 body pixels at white, 0.16 %), the chest reads L* 94, and
  the darkest tenth of the body L* 58 against L* 46 for the stage's
  lightest violet. No token of the light changed.
- **What the shimmer costs**: one draw call — 12 a frame without a rise,
  13 with four shimmers. A turn of 120 steps drew every frame either way,
  and in software the difference is within what one run differs from the
  next: 70 ms a frame without and 76 ms with in one run, 77 ms without
  and 75 ms with in the next (device pixel ratio 2; the two compare with
  each other and with no phone). The frame rate on an iPhone is the
  owner's check at STOP 2.
- The weakest rise and «hält» are close on the body (ΔE 3.7 on the
  chest): both are light greens by O11, and the shimmer is what sets a
  rise apart. Reported at STOP 2, not changed.

**What it replaces.** D153 and D161's neutral «gehalten» on the body, the
three greys of D166, the white tint of D167 and D179, and the map
`drawnAs` of block 2a. D165 (no tone mapping, the light as tokens) and
D182 (the stage, the motion, the framing) stand.

## D226 — Two colours, never mixed: the muscle's own for what is drawn of it, the state's for what is said of it (contract §2.1, §2.6, §6)

**Decision.**

- **Ten muscle colours** (`--muscle-*`, `IDENTITY_COLOR`, `identityToken`):
  the dot before a group's name, its line in a row and in its detail with
  the wash beneath (`--line-fill` 14 % in a row, `--chart-fill` from 24 %
  to nothing in the detail's chart), the line of an exercise opened from
  the group, and the bars of its work volume — the running week full, the
  earlier ones at 28 %. A muscle colour is a mark and never text, never
  on the body, and never alone: the name stands beside it. All ten reach
  2:1 on a card and eight of them 3:1 (`core` and `calves` do not;
  `contrast.test.ts`).
- **State colours** (`--state-up*`, `--state-down*`, neutral for «hält»
  and «neu»): the figure, the chip, a chart's end point and the figure
  beside it. On the stage the one large figure is mint
  (`--stage-figure-up`) and at least 24px; a fall and a hold are white
  there, and every state is also a word.
- **The work volume's bars are the muscle's colour and still carry no
  state** (D152): no bar is green or amber, the last one included.
- **The four-step palette is gone** with its last readers:
  `--status-*`, `--sky-*`, `--data-ink`, `STATUS_PALETTE` and its keys.
  `designRules.test.ts` fails a file that names one, names the seven files
  that may read a muscle colour, and holds that nothing under the body's
  folders reads one; `statusPalette.test.ts` scans what ships for a second
  literal of a state or muscle colour.
- **The exercise detail keeps the form of WP3**: only its line took the
  group's colour and its head the chip. The plan names no block that gives
  it a new form; that is a question at STOP 2.

**What it replaces.** The neutral 1.5px line without a wash of D154 and
D163, the `--data-ink` of D160, and the rule that a muscle's colour is
"an 8px dot and nothing else".

## D227 — Home after `final-home`: four figures, the card of four, and «Diese Woche» against the week's own target

**Decision.**

- **Four figures on the stage**, each a label and a value parted by a fine
  line: «Leistungstrend» — the one large figure, in mint where it rises,
  with its state as a word beneath; «Diese Woche» — the workouts of the
  running week against **that week's own target**, the one in force on its
  Monday (`loadWeekStreak().thisWeek`, D127, D222), with as many marks as
  the target; «Streak» — the weeks in a row with the last eight weeks as
  marks, full, half or empty in their shape (`streakMarks`,
  `HOME_STREAK_WEEKS`), and the same in words for a screen reader;
  «Stärkster» — the rising group with the highest figure (`strongestOf`),
  with its dot and its figure. A figure without a value is a dash.
- **`loadTrainingWeek` and `core/gym/weekProgress.ts` are gone**: they
  counted against today's target, and nothing but tests read them after
  this block. A lowered target no longer completes a running week.
- **A paused week that was not held stands as an open mark** on Home; that
  a pause covered it is said on «Erfolge» (block 5). It broke nothing
  either way.
- **The card «Muskelgruppen»** shows the four groups whose figure changed
  most, rising or falling, by the size of the change (`homeRows`) — only
  groups that print a figure — and «Alle 10» leads to the list. Before any
  training it says in one sentence what will stand there.
- **The body stands in the right part of the stage** (`--home-body-shift`,
  17vw; 22vw under 360px), and the stage is never lower than the figures
  need (`safe-top + 452px`), so a short phone scrolls instead of laying
  the figures over the body.

**Open, and put to the owner at STOP 2** (not decided here): whether the
mark of the switch Vorne, Seite, Hinten stays on the tapped view while
the body turns. It still follows the angle, as since WP3.

## D228 — The muscle detail is the body in close-up with a solid sheet, from Home and from the list alike; «Alle Muskelgruppen» after mock-up 08

**Decision.**

- **One detail** (`useMuscleLayers`): a tap on a muscle or on a row opens
  the group's sheet over the body in close-up. On Home the body is Home's
  own and its camera travels to the group; «Alle Muskelgruppen» has no
  body, so there the detail brings its stage with it (`ownStage`) — the
  same shape (`.muscle-stage`), mounted with the group chosen, its first
  picture already of the group.
- **In close-up the body's box rises to the top of the stage**
  (`risesInCloseUp`, a transform of the box): the body runs behind the
  status bar as in `final-muskel`, and the strip the camera frames the
  group in is measured in the box as it will stand. There is no mask.
- **The still in close-up is the still of the whole body, seen through
  the window the camera will use** (`stillWindow.ts`, `REGION_BOXES` from
  the model, `focusOn`): two stills, front and back
  (`body-still-front.webp`, `body-still-back.webp`, made by
  `tools/render-body-preview.mjs`), placed by a CSS transform and dimmed
  to the tone a body takes beside a chosen group (`--body-still-rest`).
  A group that faces away starts from the back. A change of the framing
  or of the body's colour means new stills.
- **The sheet is solid on the ground's colour**, with white cards: the
  group's name at 28px with its dot, a white close disc of 44px; then the
  figure, the chip, «uneinheitlich» and «verblasst» as words beside it,
  the range, the caption with the number of sessions compared, the chart,
  the exercises — name, line, figure; one that rests under «ruht» (D224) —
  and the work volume. An exercise's best set stands in its own detail and
  no longer in the row.
- **The ranges are 4 weeks, 3 months, 1 year** (28, 91, 365 days; 91 to
  begin with), and they choose what the chart and the work volume show and
  nothing else (D221). A year of weeks draws its bars close.
- **The chart's end value stands away from the zero line** — above an end
  over nought, below one under it — **unless the line comes from there**
  (`endValueBelow`, `trendChart.ts`): the check profile's back falls to
  −0,9 % from +1,5 %, and a figure above its end stood on the line. Where
  the value has to stand between the line and nought it lies over the
  wash, and a state's ink does not reach 4.5:1 on every muscle's wash
  (4.05:1 on the biceps' violet at 24 %): so the value has a plate of the
  card's own surface — the ground made right, the text as large as it was.
- **The back mark on the stage is a picture**: the sheet's close disc,
  the ground behind the sheet, Escape and Back are the controls.
- **«Alle Muskelgruppen»** is a place with a stage header: ten rows on one
  card — dot, name, a line of when it was last trained and what the row
  cannot print as a figure, the line, the figure — the order as its one
  control (by trend, by name, by when last trained; `orderMuscles`, which
  never shuffles two equal rows), and the legend as a sentence beneath.
  The body, the strip and the range of WP3's Muskelgruppen are gone from
  it.

**What it replaces.** D182's stage of 55 % on Muskelgruppen, D184's strip
of three cells, and D185's sheet over a list that kept its body. D185's
rules for the sheet itself — two heights, the drag, Back, a still body
beneath — stand.

## D229 — The checks of block 2b: one number and one state, the colours on the body, and check data in the preview

**Decision.**

- **`muscles.mjs`**: on a preview build that holds the check profile, the
  body (`data-drawn`), the rows of Home and of the list, the detail opened
  from both, and Home's figures are read from the page for all ten groups
  and held against one another and against the table the profile was made
  to show — which `checkProfile.test.ts` holds on every weekday. A range
  changes no figure; an exercise's figure in its row is the head of its
  detail; in English the same tenths stand with a point.
- **`body-colours.mjs`**: the colours as drawn, on the viewer's own page
  (D225).
- **`body.mjs` reads the picture by what covers a pixel**, not by its
  darkness: the body's own colour is nearly white, so the body is what is
  opaque, and the shimmer and the light spot are what is merely drawn.
- **«Prüfdaten laden»** (Einstellungen, preview builds only,
  `features/backup/CheckData.tsx`): after a question it replaces the
  device's data with `checkProfileFile(today)` through the import, like
  any backup. The live build has no such row, and `muscles.mjs` holds
  that.
- **The preview of this block** opens `momentum-gym-preview-2b`.
- The eight suites of WP3 the README named for this block are rebuilt as
  these three and as the measurements `wp4-shell.mjs` takes over the new
  screens; their sources stay in `scripts/verify/wp3/` and are not run.

## D230 — The owner's answers at STOP 2b: every recommendation, and the switch's mark stays as it is

**Context.** STOP 2b ended with nine questions in one list
(`docs/wp4/stop-berichte/stop-2b.md`, §5): five of STOP 2a, which block
2b had built on their recommendations because they were unanswered, and
four of its own. The owner reviewed blocks 2a and 2b, accepted both, and
answered on 9 December 2026 in the order for block 3a.

**Decision.**

- **Questions 1 to 5 and 7 to 9: every recommendation.**
  - 1 — the sample of the distributions holds; the catalogue's `shares`
    are accepted as they are (D220).
  - 2 — **an exercise nobody trains any more rests after 21 counted
    days.** D224 is the owner's answer now, no longer a recommendation
    built ahead of one. `GYM_TREND.EXERCISE_RESTS_AFTER_DAY` stays the
    one place the number stands; `null` remains what K3 read literally
    would give, and nothing sets it.
  - 3 — «n Einheiten» of a group that is «neu» counts the exercise with
    the most sessions.
  - 4 — the sentence under a figure says the true number: «Letzte 2
    Einheiten gegen die 2 davor» where it is so.
  - 5 — the numbers of K3 are constants (`GYM_TREND`), no part of a
    snapshot.
  - 7 — **«hält» and «neu» keep their light green** (`BODY_MIX`), close
    to the weakest rise as it is (ΔE 3.7 on the chest, D225); the shimmer
    is what sets a rise apart.
  - 8 — **the shimmer keeps its strength and its reach**
    (`--body-shimmer-strength: 0.55`, `--body-shimmer-reach: 0.05`).
  - 9 — **the exercise detail gets its new form in block 3b**, with the
    record it shows.
- **Question 6: not done.** The switch Vorne, Seite, Hinten stays as it
  is: its mark follows the body's angle, during a tapped turn too — it
  goes back to «Vorne», passes «Seite» and arrives on «Hinten» with the
  body. The recommendation (a tapped view stays marked while the body
  turns to it) is not built and is no longer open.

**What it replaces.** Nothing in code: every place was built this way.
It closes the list of open questions of STOP 2a and 2b in `HANDOVER.md`
and the three notes under «Next work» there that said what another
answer would change. The seven questions of STOP 1b stay open.

## D231 — K8: an exercise can be held for time, the plank is the one that is, and a built-in is loaded as its catalogue entry says (question 16)

**Context.** K8 names three kinds of exercise: a weight, the body's own
weight with an optional load, and a time. The app had three load types —
`external`, `bodyweight`, `assisted` — and the plank stood in the
catalogue as bodyweight times repetitions, among the 49 oldest entries
whose load type D171 had called unchangeable. The owner's answer to
question 16 (D205): K8 goes first; the plank and the other holds become
exercises held for time, which ones exactly to be proposed in block 3;
the two assisted entries stay what they are.

**Decision.**

- **A fourth load type, `timed`.** A set of it is its seconds
  (`GymSetRecord.seconds`, whole, at least one) and nothing else: no
  load, no repetitions (both stored as nought), no unit. It **scores its
  seconds** — the metric, the record, the trend and the state read that
  score as any other; a score is only ever compared with another of the
  same exercise, and an exercise is held for time or it is not. It needs
  no bodyweight, and it gives no work volume: it moves no load.
- **A set says which of the two it is by what it carries.** `addSet`
  refuses a hold without seconds (`MissingSecondsError`: nothing was
  done, D128) and never writes seconds on a loaded set; the backup
  refuses a set that is neither — seconds without `timed`, `timed` with a
  load, or a loaded set without the unit it was typed in. The format
  stays 4: until the go-live this is a new database for the preview, not
  a migration.
- **The plank is the one entry that is held for time**, and the one
  exception to "the 49 entries keep their load types for good" — by the
  owner's answer. Its sets of before stay what they were: a set without
  seconds is read as the bodyweight set it was logged as (`kindOf` in the
  workout), never reinterpreted. No other entry of today's catalogue is a
  hold for time: the Pallof press and the ab wheel are repetitions, the
  farmer's walk is a load.
- **The list for block 4** (K9 grows the catalogue there): side plank,
  wall sit, dead hang, L-sit and hollow hold, as new entries held for
  time — a recommendation in `stop-3a.md`, question 1, not built. An
  exercise of the user's own can be held for time today
  (`createExercise({ loadType: 'timed' })`); the form that makes one
  offers the choice in block 4.
- **A built-in is loaded as its catalogue entry says** — as its
  distribution always was (D220). `catalogueLoadType()` is what
  `listExercises()`, `ensureExerciseCatalogue()` and `addSet` read for an
  id the catalogue knows; the copy a device stored when the picker first
  opened keeps its name and is never rewritten, and is no longer what
  says how the exercise is loaded. A device that stored the plank before
  it became a hold therefore reads it as one, and a plan that names a
  built-in before the device has stored the catalogue — from a backup,
  say — gets the catalogue's record (`catalogueRecord`), not the
  stand-in of a deleted exercise that asked the plank for a weight.
  Found by `workout.mjs`; held by `setFacts.test.ts`.

**What it replaces.** D171's "load types for good" for the plank alone.
D137's rule for an assisted load stays: the assistance is typed, an
explicit nought included, never assumed.

## D232 — K7: a set carries the unit its load was typed in; pounds with two decimals; the comma; load first (questions 15 and 20)

**Context.** The unit was one setting for the whole app (D130), and the
owner converts in his head between machines marked in kilograms and in
pounds. Block 0 measured that every value in pounds with one decimal
came back unchanged through whole grams, and that a quarter pound did
not (2.25 read 2.3). Question 15 (a to d) and question 20 were answered
with their recommendations (D205); from block 2b it was open that
weights were printed with a point («62.5 kg»).

**Decision.**

- **15a — the unit is a fact of the set** (`GymSetRecord.weightUnit`,
  `kg` or `lb`), written with every loaded set and read by nothing that
  scores. Sets stay whole grams: the unit says how to show them.
- **15b — the unit of an exercise is the unit of its latest set**, by
  day and then by its place in the workout (`unitOfSets`), read every
  time and stored nowhere else. It reaches the workout
  (`SessionExercise.unit`), the muscle sheet and the exercise detail
  (`GymOverview.units`). In the workout the switch kg | lb stands in the
  exercise's card; choosing there changes the unit of the next row and
  nothing stored — it becomes the exercise's unit with the set that is
  confirmed in it.
- **15c — pounds are shown with up to two decimals.** A gram is a 450th
  of a pound, so every value typed with two decimals reads back as typed
  (60 000 hundredths of a pound checked). **A field nobody typed in is
  the grams it started from, never its text read again** (`readRow`): a
  row prefilled with «135» confirms 61 235 g, the grams of the set it
  came from.
- **A set of an earlier unit keeps its own in the workout** — «80 kg»
  beside «135 lb» in one card — because there the number on the screen is
  the number that was typed. In the sheet and in the exercise detail a
  set is printed in the exercise's unit, converted where it was typed in
  the other: those lines compare sets, and two units in one comparison
  would not read.
- **15d — the setting «Einheit»** is the unit of an exercise without a
  set, of the bodyweight and of the work volume.
- **The decimal mark is the language's**: a comma in German, a point in
  English (`decimalMark`, `formatWeight`); typed, either is read.
- **Question 20 — load first**: «80 kg × 8», with a real multiplication
  sign and no-break spaces (`features/gym/setText.ts`, one place for the
  workout's «Zuletzt», the sheet and the detail): `scoredSetText` for a
  set as it scores, `enteredSetText` for a set as it was typed — «+5 kg ×
  10», «−20 kg × 8», «60 Sek.».

**What it replaces.** D130's "the unit is a display preference" becomes:
the *setting* is the unit of what has no set; a set knows its own. What
D130 said about storage stands — grams, written only when a value
changed, an emptied field never a nought.

## D233 — The workout after `final-training`: a layer over its host, one exercise on a stage, a row that starts from last time, one tap (K6, block 3a)

**Context.** The workout of WP3 was a page that replaced its host: a
list of every exercise, a row of two fields a set, «+ Satz» copying the
set before. K6 asks for rows prefilled from last time that one tap
confirms; the contract's draft `final-training` shows one exercise at a
time on a small stage. Plan, block 3a.

**Decision.**

- **The workout lies over the screen it was started from**
  (`features/workout/WorkoutScreen.tsx`, mounted by
  `useTrainingLauncher`): Home, «Alle Muskelgruppen» and Erfolge stay
  mounted beneath it — the same elements, Home's body the same graphics
  context, held and drawing nothing (`stillness`). It is a dialog that
  takes and returns the focus, and **a layer that Back closes** (D185):
  one history entry, the address unchanged, the picker above it closed
  first.
- **Back keeps what was typed; the screen's own button does not**
  (D187): the open rows, the chosen units, the rows asked for, the
  exercise on the stage, a free workout's picked exercises and a planned
  draft's lines stand again when the day's workout is opened next
  (`sheetDraft`, in memory, handed back once). Both leave the workout
  running.
- **The stage** shows the workout's name with the exercise's place («2
  von 4») and a mark for each exercise, the exercise's name, its
  distribution as a bar in the muscles' own colours with a legend in
  words — every share, the small ones too (question 17) — and **the body
  in a window on the exercise's main group**. In 3a that window is the
  body's still, seen through the window the camera would use
  (`stillWindow`, `BodyWindow.tsx`). The live body with the record's glow
  is block 3b's: it would be a second graphics context over Home's held
  one, and is to be measured there.
- **A row is a set that is done, or the one that is open** (K6,
  `features/workout/nextSet.ts`, pure):
  - the open row **starts from last time's working set at the place of
    the one that comes now** (`rowStart`); where last time has none
    there, from the set before it today; otherwise empty. The line under
    it says which.
  - **one tap on its check stores it** — an untouched field as the grams
    it started from; an empty row says what is missing and writes
    nothing (`readRow`).
  - **a row stands open by itself until today has as many working sets
    as last time** — one where there was no last time — and after that
    «Satz» asks for one more (`rowStandsOpen`). A warm-up is no working
    set and does not use up a place.
  - a done row is corrected in place; **its check takes the set away**,
    with «Rückgängig» that puts back the same row (D131); its number is
    the warm-up mark (D151, D175).
  - number and unit are one field of 44px; an empty field is a box, not
    a nought.
  - of the contract's three states (§10) these are two, done and active;
    **the third, the record's, comes with the record in block 3b**.
- **Nothing is stored before the first confirmed set** (D128): not the
  opened workout, not a picked exercise, not a typed row. The write
  queue, the session that goes with its last set and comes back with the
  next (D137), the pending rows of a free workout and the undo are the
  ones the screen of WP3 had.
- **A tapped action is keyed by what it acts on** (`tap(what, …)`): a
  second tap on the same row is dropped, a tap on something else queues.
  One flag for the whole screen had dropped «Übung entfernen» tapped
  right after a check.
- **The other exercises stand under «Als Nächstes» and «Davor»**, each a
  row that makes it the exercise on the stage; dragging them is block
  4's. «Übung entfernen» is a quiet text button under the card until a
  swipe replaces it, with the same undo.
- **The body's weight is entered in the card** of an exercise that needs
  it, as an entry of today, until block 5 gives it its place.
- **«Beenden» finishes the workout, and the dock then reads «Training
  starten»** — the decision D213 left to this block. «Training
  fortsetzen» stands while a workout with a set is not finished
  (`loadRunningWorkout`); after «Beenden» the day's one workout opens
  again from «Training starten», and only a new set makes it running
  again (D137).
- **Left to block 3b, and not built:** the record as it falls, the
  question at an implausible load, the closing screen, a saved workout
  standing in chart and body at once, the new exercise detail.

**What it replaces.** `features/gym/GymSessionScreen.tsx` and its rules
in `gym.css`. The services beneath are unchanged but for D231 and D232.

## D234 — The checks of block 3a: the workout's suite, and what the other suites now read

- **`scripts/verify/workout.mjs`** replaces the parked suites of the
  workout of WP3 (`phase4`, `phase4-a11y`, `wp3-stage1`, `wp3-stage2`,
  `wp3-stage5b`, `wp2-1-shots`; `today-in-charts` waits for 3b). On two
  fixed days a week apart it holds D233, D232 and D231 in the browser:
  what is stored after each step, read from the database; Home the same
  element with the same graphics context beneath the workout, and no
  draw call while the workout is used; Back as a layer; three sets of
  each kind; and at 320, 360, 393 and 430, in the widest row there is
  (an assistance in pounds with two decimals), no row wider than its
  card, every control 44px, every text at 4.5:1 at its pixels down the
  page. It runs alone.
- **`wp4-shell.mjs`** reads the new screen (`.workout`), and its scroll
  port is the one on top: a workout leaves its host's beneath it.
- **`exercise-search.mjs`** took «eigengewicht» to mean every entry
  whose load type is bodyweight. Since D231 the plank is held for time
  and still done with the body's own weight, which the search has always
  found by its equipment; the suite's list now says "loaded by the
  body's weight, or held with it" — the same 26 exercises as before K8,
  the ones `search.test.ts` names by hand. No limit was lowered; the app
  was not changed for it.
- **`seedGym()`** writes every loaded set with its unit, as a build
  does.
- **The preview of this block** opens `momentum-gym-preview-3a`.

## D235 — The owner's answers to STOP 3a (9 December 2026)

The owner answered the eight questions of `stop-berichte/stop-3a.md` with
the order for the night run of 9 to 10 December: **every recommendation
stands**, and the seventh is decided outright.

1. **The exercises held for time** (question 1): five new catalogue entries
   in block 4 — side plank, wall sit, dead hang, L-sit, hollow hold.
   Farmer's Walk stays a loaded exercise.
2. **A set is taken away by a tap on the check of its done row, with
   «Rückgängig»** (question 2). «Rückgängig» stays. The check stays, and
   is needed less often: a set confirms itself when something was typed
   (D237).
3. **«Satz» stands only when no row is open** (question 3): one open row
   at a time.
4. **«Als Nächstes» and «Davor», and a tap makes an exercise the one on
   the stage** (question 4).
5. **After «Beenden» the dock says «Training starten»** (question 5): a
   tap opens the day's workout again, and only a new set makes it a
   running one.
6. **The bodyweight is entered in the exercise's card** (question 6) until
   block 5 gives it its place in the settings; from then on the card says
   the value and points there.
7. **The workout's window is a picture that lights up — not a second
   living body** (question 7). The measurement the report offered is not
   needed: no second 3D body lies over a held one, in the workout or at
   its end.
8. **Outside the workout every set stands in its own unit** (question 8):
   K7 word for word, from the new exercise detail of block 3b on — in the
   muscle detail too.

The seven questions of STOP 1b stay open; the introduction is not touched.

## D236 — The body comes back whole after a detail (the owner's report from the iPhone)

**The report.** On Home: a tap on a muscle, the detail closed — and the
body stayed in close-up, or did not come back cleanly.

**Reproduced** in the session browser with touches sent through the
browser's own input, on the build of STOP 3a: closed by a tap on the
cross, on the disc or on the stage, the viewer's zoom stayed at 2.6 while
its box went back to its place; closed by Escape, Back or a swipe it came
back to 1.0 — and in every case the body was drawn narrower than before.
Three causes, and one hardening:

- **The way back stopped after one step.** A detail closed by a click
  commits its changes one by one. The scene renders after its host, so for
  one render it still believed itself held and drew the single frame a
  held viewer draws for a changed selection (`HeldFrame`) — by then the
  hold was lifted, so that frame advanced the camera outside the loop, and
  the renderer counts a request for the next frame off with the frame it
  was made in. Nothing asked again. **Fix:** a held frame is drawn only
  while the viewer is held at that moment; and when the loop is back — a
  hold lifted, the stage seen again — the camera goes on with whatever was
  asked of it while no frame could be drawn (`CameraRig.resume`), since a
  loop that is off drops the request.
- **The camera stayed square.** three's `setViewOffset` takes the aspect
  from the two sizes it is handed, and the window was given in shares of a
  picture of 1 by 1. From the first close-up on the camera's aspect was 1
  and stayed 1 at zoom 1.0 until the stage changed its size: on Home the
  body was drawn narrower by the stage's own aspect (0.82 at 393 in the
  session browser). **Fix:** the picture is as wide as the camera's aspect
  says; the shares are the same.
- **A finger stopped the way back.** One finger on the viewer took over
  whatever moved, the zoom on its way to 1.0 included — the next tap, a
  resting thumb, the start of a scroll. **Fix:** one finger stops the turn
  and never the way back; two fingers take the window over as before.
- **Hardening: a scrim closes only for a press that began on its own
  ground** (`components/pressOrigin.ts`). The body acts on the release, so
  the detail's scrim is on the screen before the click of the same tap
  arrives, and a browser sends that click to what lies there by then. In
  Chromium's touch input the detail opened and closed at once; Safari on
  the iPhone was not seen to do it. A click nobody pressed for closes as
  it always did.

**What changed for the rules.** «A tap never turns the body» and the rest
of D182 stand. New: after a detail the body always returns to the whole
picture at 1.0 — a single finger cannot keep it in between. The close-up
itself is drawn in the stage's own aspect now; the stills already were.

**The check** is `scripts/verify/body-return.mjs`: touches as a phone
sends them; closed by the cross, the disc, a tap on the stage, Back, a
swipe and Escape, at rest and on the way; after two fingers; after a turn;
with a tap, a resting finger and the start of a scroll meanwhile; under
reduced motion — and it compares **the stage's picture** with the picture
of the start, since every number was in order while the body was narrower.
Against the camera before this decision 18 of its 22 checks fail. A matrix
of 95 cases (four preparations, seven ways to close, three moments) ran
clean once by hand.

**What this does not prove.** The iPhone's own timing: the session browser
is Chromium with software rendering. The most likely remaining difference
is when Safari delivers the click after a touch, which the hardening makes
harmless either way.

## D237 — A set confirms itself when something was typed (the owner's order of 9 December 2026)

**The rule.** A field of the open row is changed, and the row is left: the
set is stored as if its check had been tapped, and the next row stands.
The check stays — it is needed less often.

- **Left** is: the focus has gone out of the row's fields and not to
  something of the row's own. «Fertig» on the keyboard, the keyboard
  closing, a finger anywhere else — another exercise, a done row,
  «Beenden», the screen's back button — all leave it.
- **Not left**: from the weight to the reps of the same row; a finger on
  the row's check (it confirms by itself) or on the unit of the row
  (`data-of-row`: the number stands in the other unit and waits); a
  window that lost the focus; a workout closed by Back with the focus
  still in the field — that row was not left, and what was typed is kept
  for the next opening as before (D200, D233).
- **Changed** is a field that holds another value than the row started
  with (`rowChanged`, `features/workout/nextSet.ts`). The same value typed
  again is no change — «80» over «80», a slip put right — and such a field
  is read as the grams the row started from, never as its text
  (`typedFields`, D130): 60 kg stand as «132,28 lb», and that text read
  again is 60 001 g.
- **Nothing changed**: leaving the row writes nothing. The check is the one
  tap that confirms what stands (K6).
- **Something missing**: a row left with an empty or unreadable field is
  not stored and says what is missing. An empty field is never a zero
  (D130) — but the added weight of a bodyweight exercise, as before.
- **The check of a done row** takes the set away, with «Rückgängig»
  (D235, 2).

**One set, whichever way.** A finger on the check after typing leaves the
field first and taps second. Both confirm the same row: the action is keyed
by the row (D233), and the write decides from what is stored when its turn
comes (D131) — `confirmRow` adds the set that comes after `place` sets of
the exercise and nothing where the exercise holds another number by then.

**The order of two things one tap does.** A tap on «Beenden» with
something typed must store the set before it finishes the workout. Where
the browser says what took the focus (`relatedTarget`), or a finger is on
something else (`pressOrigin`, D236), the row is left at once, inside the
event — so its write is in the queue before the tap's own. Only where the
focus went to nothing and no finger is down — «Fertig», the window — is
the question asked a moment later.

**D128 stands**: nothing is written before the first set; a set that
confirms itself is that first set and makes the session. **D131 stands**:
above.

**What it changes.** The screen's own back button used to throw away what
was typed in an open row. A finger on it now leaves the row like any other
finger: a changed row is a set before the screen closes. A row that was
only asked for with «Satz», or typed in an earlier opening and never
touched again, is still not kept (*since D279 the latter holds the first
tap away once*). The hint of an empty row says so:
«Trag die Werte ein. Mit «Fertig» oder dem Haken ist der Satz gespeichert.»

**Checked** in `nextSet.test.ts` (the rule), `workoutScreen.test.tsx` (the
screen, with the focus events a browser sends) and `workout.mjs` (the
browser: typed and «Fertig», only confirmed, from field to field, a field
emptied, changed and put back, typed and the check, the unit, Back,
«Beenden»).

**Where the iPhone may differ.** The session browser has no keyboard on
the screen. «Fertig» is its Enter key, which the field answers by giving
up the focus — on the iPhone the bar above the keypad does that itself.
What is not seen here: whether Safari takes the focus out of a field when
a finger lands on a button (it is expected to: then the press says what
took it), and whether the keypad closing by a swipe on the page leaves
the field. Both end in the same event, a field without the focus; if one
of them does not, the set is stored on the next leave or by the check.

## D238 — Block 3b: the record live, the question before a set far above the rest, the closing, and the exercise detail's new form

Built in the night run of 9 to 10 December 2026, without a STOP between
the blocks (the owner's order). Where the concept says «Vorschlag» or is
silent, what is built is the recommendation, and `stop-3b.md` lists each
with what changes if it is answered otherwise.

**1 · A record is said in the row it fell in** (K1, contract §10, §11;
`core/gym/marks.ts`). A set carries «Rekord» when its score beats the
record that stood before the day **and** every set of the day before it —
so two sets of one workout can each be a record, and a set that only
matches one is none. The first day of an exercise reports none (A7).
Beside the word stands what the set is more than the mark it beat, in what
was typed — «+2,5 kg» wherever the load is more, whatever the repetitions;
«+1» for more repetitions at the same load; «+5 Sek.»; for an assistance,
less help — and nothing where neither holds: less load with more
repetitions is a record without a step. (This paragraph said until the
night's own review that more load with fewer repetitions carries no step;
`marks.ts` and its test never did so, and the text was wrong — D241.)
**A set that only beats last time carries a quiet note**
(question 34): more than last time's set at the same place among the
working sets, where a step can be named — no frame, no colour of its own
row. Marks are derived when the workout is read (`withLastRecorded`) and
**nothing of them is stored**: delete the set and the record is the one
before it. The row is the contract's — `--state-up-surface`, an edge and a
check of `--state-up`, a ring — and pulses once over `--duration-reveal`
(900 ms, none under reduced motion). That token left with the rank's badge
and is back with its one reader; `designRules.test.ts` names four
durations again.

**2 · The muscle lights up in the workout's window, as a picture** (D235).
`features/body/BodyPicture.tsx` lays a picture of one group over the
body's still; the pictures are cut from the body itself
(`tools/render-body-lit.mjs`, through the dev harness's `?lit=`): each
group from the front and the back in the three tones the body has
(`litRegions.ts`, 50 files, 256 KB). The window is lit while the exercise
holds a record of today and flashes once when one falls; under reduced
motion it only stands. No second 3D body lies over the held one.

**3 · A set far above the rest is asked about before it is stored** (K6,
O3; `core/gym/plausibility.ts`, `GYM_PLAUSIBILITY`). A load of more than
one and a half times the highest the exercise has seen — its effective
load, so the body counts for a pull-up — or, with no set yet, of 200 kg
and more; a hold of twice the longest and more, and never a first hold.
**On an exercise's first day only the 200 kg ask**: the sets of one day
are a ramp and no history — the suite's own workout, a warm-up at 40 kg
and then 62,5 kg, was asked about under O3 read word for word («je
erfasst»), and every first day of an exercise would be. From the second
day on, today's sets count with the rest.
The sheet shows the set and what it is more; «Korrigieren» is the main
button and stores nothing, «… stimmt» stores the set as typed. A done set
corrected to such a load is asked about the same way. Back and the cross
are «Korrigieren». The thresholds are three constants, not a snapshot: the
question changes no stored row and no figure.

**4 · The workout ends on a screen that says what was done** (contract
§10, mockup 07; `features/workout/WorkoutDone.tsx`,
`loadWorkoutSummary`). It stands inside the workout's layer after
«Beenden» with something stored — a workout without a set closes as
before — and «Fertig» or Back closes it. Duration, sets and records;
one row a record; the running week against its own target with one
sentence (`loadWeekStreak().thisWeek`); after a free workout «Als Plan
speichern». **The duration is the time from the first set to the last**
(their `createdAt`), a dash for a single set and for a workout written on
another day than it was done; `finishedAt` is still read by nothing
derived (D129). «Sätze» counts every set, warm-ups too. The body is a
picture: the still in the tone a body takes beside a chosen group, and
each group trained today in the tone of its state. Nothing of the screen
is stored.

**5 · There is no limit on the number of plans** (O7): `GYM.MAX_PLANS`,
`planSlots` and `PlanLimitError` are gone.

**6 · The exercise detail has its new form, and every set stands in its
own unit** (K7, D235 answer 8). A stage header with the name and the
groups; the one change with its state; «Rekord» — the best set of all
time and its day, from the second session on; the line; and the last
sessions, each with every working set. A set is printed with the load it
was scored with in the unit **it** was typed in (`GymOverview.setUnits`,
for the screen's words only); `unitOfSets` still says the unit of the
exercise for what has no set of its own.

**7 · The checks.** `scripts/verify/workout.mjs` holds the record row,
the pulse, the lit window, the quiet note, the question, the closing and
«Als Plan speichern» at 320, 360, 393 and 430 with every text measured at
its pixels, and takes over what `wp3/today-in-charts.mjs` held: a saved
workout stands in Home's row, the body's tone, the group's sheet and the
exercise detail at once, and no earlier day reads differently. Three
checks were rearranged, none with a lower threshold: the suites tap the
detail's back button by its new class; `exerciseDetailChart.test.tsx`
reads the head up to the chart's heading, now «Verlauf»; and
`designRules.test.ts` counts `--duration-reveal` among the durations
instead of asserting it gone.

## D239 — Block 4: plans as cards, a plan as a place, the chooser before a workout, the search with filters, an exercise of one's own, and the order of a workout (K9)

Built in the night run of 9 to 10 December 2026, straight after block 3b.
Where the concept says «Vorschlag» or is silent, what is built is the
recommendation, and `stop-4.md` lists each with what changes if it is
answered otherwise.

**1 · «Pläne» is a list of cards, and a plan is a place** (contract §15,
mockups 03 and 04; `features/places/PlansScreen.tsx`,
`features/plans/PlanScreen.tsx`). A card says the plan's name, how many
exercises it holds, its first ones and when it was last started
(`planLastStarted`, read from the sessions, stored nowhere); it opens the
plan, and carries «Starten» and «Duplizieren». A plan has an address —
`#/plans/<id>`, and `#/plans/new` for one in the making — so Back walks
plan, Pläne, Home, and an address that names no plan leads to Pläne
(`parseAddress`, `formatAddress`, `openPlan`, `leave`). **The plan's
screen stores every change at once**: there is no «Sichern». A new plan
is stored the moment it has a name and a first exercise, and its address
is rewritten in place; until then what was typed is a draft in memory,
handed back when «Neuer Plan» is opened next. A stored plan may be
emptied: it stays, cannot be started, and the chooser does not offer it
(`validateDraft(input, existing)`). «Plan löschen» and the swipe on a card
delete at once and offer «Rückgängig», which puts the same row back
(`restoreTrainingPlan`, D131). The editor sheet of WP3
(`PlanEditor.tsx`, `TrainingPlansSection.tsx`) is gone.

**2 · «Training starten» asks which workout** (mockup 02;
`features/gym/PlanChooserSheet.tsx`, `useTrainingLauncher.tsx`). With no
plan it opens the free workout as before. With one, a sheet offers the
plans, the one started last at the top (`byLastStarted`), and «Freies
Training» beneath them, as the mockup has it. (This paragraph said
«Freies Training» first until D240: a mistake of the text, never of the
app.) «Training fortsetzen» asks nothing. A day has one
workout (D128): a plan started on a day that already has one continues
the first, and a notice says so — shown once the workout stands, because
an opening workout takes floating notices down.

**3 · The search is a tall sheet with a field, two rows of filters and
more than one choice** (K9, contract §5 and §9, mockup 05;
`features/gym/ExercisePicker.tsx`). It stands from 10 px under the top at
a fixed height, has no grabber and is not dragged; the field holds the
focus from the first frame. The first row filters by muscle group — by an
exercise's **primary** group, as the search does (D188) — the second by
how it is loaded. Without a query it lists «Zuletzt genutzt»
(`recentExerciseIds`, read from the sets) and then all of them from A to
Z. A row is ticked, and «N hinzufügen» adds them in the order they were
ticked — in a plan and in the workout alike; an exercise already there
says «Schon dabei». A search that finds nothing offers «Eigene Übung»
with the query as its name.

**4 · An exercise of one's own shows what its choice gives** (K2, D220).
The form asks for a name, a primary group, up to two more and how it is
loaded; a card under it draws the distribution that follows from the
choice — 100, 70/30 or 60/20/20 — as the bar and legend a catalogue entry
has (`ShareBar`). Nobody types a percentage. The mockup's 60/25/15 is not
built: D220 fixed the three distributions.

**5 · The catalogue has 140 entries** (D231's question, the owner's order
for the night run): `ex_muscle_up`, and five holds — `ex_side_plank`,
`ex_hollow_hold`, `ex_l_sit`, `ex_wall_sit`, `ex_dead_hang` — timed,
bodyweight, movement `hold`. Their distributions are proposals and listed
as a question; the 134 before them keep everything (`catalogue.test.ts`
pins the six beside them). «Schulterdrücken Langhantel» and «Military
Press» find the overhead press; the search words stay even between the
two languages.

**6 · Rows are sorted by their handle and swiped away, and both have a
second way** (K9, contract §10 and §13; `components/rowGestures.ts`,
`.sort-row` in `ui.css`). A drag begins on the six dots and nowhere else;
a swipe to the left over more than a third of the row removes it, with
«Rückgängig». A tap on the handle opens a small sheet — «Nach oben»,
«Nach unten», «Entfernen» (`RowMenuSheet`) — and the arrow keys move a
focused handle; a plan's card is deleted by the Delete key. The same rows
are a plan's lines and the workout's «Als Nächstes»
(`features/workout/ExerciseList.tsx`); «Davor» has no handles.

**7 · The order of a workout belongs to the day** (K9).
`orderSessionExercises` rewrites the order of a planned session's own
snapshot of its plan and never the plan: tomorrow the plan starts in its
own order. **The order of a free workout is the page's and is not
stored** — a free session has no snapshot, and after a reload its
exercises stand in the order their first sets were written. Storing it
would be a new field on the session; it is a question of `stop-4.md`.
Removing an exercise from «Als Nächstes» takes its sets of today with it
and offers «Rückgängig» (D131); the exercise on the stage stays where it
is.

**8 · A sheet stands on the ground's colour, and its cross is a disc of
44 px** (contract §9): `--surface-base` under solid cards and pill
fields, for every sheet — the ones of block 3b too.

**9 · An address is rewritten only when no layer lies on it**
(`app/backLayer.ts`, `whenNoLayer()`). A plan stored while the search
sheet was still closing replaced the *sheet's* history entry, and Back
then led to `#/plans/new`. `openPlan(…, {replace: true})` now waits until
no layer is open and the top entry is the screen's own.

**10 · What the suites found, fixed in the app.** A tap on a handle right
after a swipe was swallowed (the swipe's flag was reset only for a press
outside a handle); the address above; a letter typed into a new plan's
name while the catalogue loaded could be overwritten (the draft is now
shown before the catalogue is awaited); the notice of a continued workout
was taken down by the workout that opened; and the field of an added
weight was named «Körpergewicht in Kilogramm», because the search's filter
had taken that word for how an exercise is loaded and the field read the
same key — it has words of its own now (`workout.field.kind.*`).

**11 · The checks.** `scripts/verify/plans.mjs` is new and takes over
what `wp3/wp3-sheets.mjs` and `wp3/back-sheets.mjs` held for the plans:
the screens at 320, 360, 393 and 430 with every text measured at its
pixels, the drag by touch events, the keys, the sheet of a handle and
Back, the swipe and its undo, the chooser, a plan started and continued,
the day's order in the session and the plan untouched.
`exercise-search.mjs` is rewritten for the new sheet. Pinned tables
follow the catalogue — the 140 entries, the lists of three searches, the
counts per load type — and `gym.test.ts` names the six new ids beside
«the 49 before block 7D»; no threshold is lowered.

## D240 — Block 5: milestones from the sets, Erfolge, the pause as a switch, seven days back, and the settings in their new form (K5, K10, K11)

Built in the night run of 9 to 10 December 2026, straight after block 4.
Where the concept says «Vorschlag» or is silent, what is built is the
recommendation, and `stop-5.md` lists each with what changes if it is
answered otherwise.

**1 · A milestone is derived from the sets, and nothing of it is stored**
(K5, O1; `core/gym/milestones.ts`, `achievementsService.ts`). The list
is the concept's: 46 marks in twelve rows — bench press, squat, deadlift
and overhead press by load; pull-ups, dips and the muscle-up by
repetitions in one set; three rows relative to the bodyweight; the
streak (4, 12, 26, 52 weeks) and the full weeks (10, 25, 50). A load
mark is reached by one set at that load or more, a warm-up included; the
marks are kilograms whatever unit a set was typed in, compared in whole
grams; a relative mark reads the weight entry in force on the day of the
set and says what is missing where there is none; each row counts the
one built-in exercise it names. `milestonesOf` reads sets, weight
entries and the streak and returns every row with its reached marks,
the day each was first reached, the next one and what the user has
towards it. Delete or correct the set a mark stands on and the mark is
open again — the suite takes a set away and counts.

**A streak's mark stays once the weeks in a row first numbered it**: a
later break does not take it back. It is still derived — it stands on the
workouts, and without them it is open. The progress towards the next
streak mark is the run of weeks that is counting now.

**2 · «Erfolge»** (mockup 06; `features/places/AchievementsScreen.tsx`).
On the stage: the weeks in a row, the last twelve weeks as tiles — full,
held, paused, open, the running one — each with its words for whoever
does not see it, and a legend; «Volle Wochen» and «Diese Woche» against
the week's own target. On the ground: «Als Nächstes» — the open mark the
user is nearest to, by what they have of what it needs —, the count
«6 von 46», one tile a row (its highest reached mark and the day, or the
row under a veil with a lock and the word «offen»; **the veil is a
surface, never a blur**), and «Letzte Rekorde»: the three latest days on
which an exercise's record fell, with the set and what it was more
(`marks.ts`, the same derivation the workout's rows use). Collecting is
the accent's colour, never a state's. A device that has trained nothing
gets an empty state with the one action that fills it.

**The closing screen names the milestones the workout reached** — per
row the highest mark first reached on that day
(`loadMilestonesReachedOn`, `milestonesReachedOn`), read when the screen
is shown like everything else on it.

**3 · The pause is a switch** (K10, O10; `core/pause`,
`pauseService.ts`, `features/pause/PauseSetting.tsx`). It replaces the
planner of D116 — pauses ahead, with both dates, 28 days at most — and
its rules about beginnings and overlaps. On: a pause from today without
an end and without an upper limit. On the day it is switched on its
beginning can be moved to the Monday of last week and back (O10a: the
whole of last week, never earlier; a later day no longer offers the
choice, because the days since are lived). Off: it ends with yesterday —
today counts again — and one that began today leaves nothing. On again
on the day it was switched off takes the same pause up. What is stored
is still one row with its first day and, once it is over, its last; what
it means for the fading (K3) and for the streak (K4) is read from the
rows on every load, as before. Home says that a pause runs and since
when, and ends it with one tap and «Rückgängig». A workout is logged
during a pause like on any other day and ends nothing. The 31 strings of
the planner are gone from both catalogues.

**4 · Seven days back** (K11, question 18; `SESSION_WINDOW_DAYS = 7`,
`loadLastDays`, `features/places/LastDaysSheet.tsx`). The write window
is seven days from the first snapshot of this database: the rule of
D132 and D133 is unchanged — a day's window is read from the snapshot in
force on it — only the number is another, and until the go-live that is
a new database for the preview and no migration (`plan.md`). The entry
is a row of the settings, «Letzte 7 Tage», for logging later *and*
correcting. Its sheet shows the seven days **before** today — today is
on Home — with yesterday chosen; a day with a workout carries a dot and
says «mit Training» in its name; a day's workout opens as a row, a day
without one offers the plans and «Freies Training», and a day before the
app was set up says so and offers nothing. The workout of another day
names its day above its progress. A day's box is its whole share of the
row, as the seven marks of the weekly target are (D163): 44px wide
wherever seven fit, 41px at 320, always 64px high.

**5 · The settings in their new form** (mockup 09, contract §15;
`features/places/SettingsScreen.tsx`). Training: the weekly target with
its marks and one line that says a change applies from next week; the
pause; the unit; «Letzte 7 Tage». Körper: the bodyweight, with the
weight in force in its row. Daten: export, import, and the row for the
data of the earlier version where there is such data. App: language,
the measuring display, «Credits». At the end, quiet: «Daten dieser App
löschen», and one line that everything stays on this device.

**The bodyweight has a history** (addendum §4;
`BodyweightSheet.tsx`, `listBodyweight`): the weight in force, what
changed since the last entry, a line over all entries and the last
five — line and figure neutral, never a state's colour: less is not
progress by itself. The field opens empty, and a second weight on one
day corrects the entry. It enters no state and no figure, as before.

**«Daten dieser App löschen»** takes two steps and offers the backup
first; only its confirmation is red. `deleteAllData` empties every store
of this app's database in one transaction and leaves the record of a
device before its introduction — **in the language it had**, because the
introduction that follows has no place to choose one. The database of
the app before WP4 is not touched (D214), and the suite holds that with
one planted beside it.

**6 · The check profile shows it** (`core/backup/checkProfile.ts`):
three plans, the workout of last Friday started from one of them with
an exercise added on the day; ten weight entries, chosen so that the
weight in force on every pull-up day is what it was — no golden file
moved; six milestones reached and forty open on every weekday; a record
by one repetition and quiet notes in this week's Monday.

**7 · What the suites found, fixed in the app.** The unit's two options
in the settings were 39 and 35px wide; a day of «Letzte 7 Tage» was 36px
wide at 320 and 42 at 360; deleting the data reset the language to
German. And one mistake of the text: D239 and the rules said the chooser
offers «Freies Training» first — it stands beneath the plans, as the
mockup has it, and the app always did so.

**8 · The checks.** `scripts/verify/settings.mjs` takes the place of
`wp3/phase8.mjs`, `wp3/phase8-a11y.mjs` and `wp3/wp3-midnight.mjs`: the
switch and every row it stores, its line as a status, nothing modal, a
workout during a pause, Home's card and its undo; the seven days, a
workout logged for a past day and found there again; a workout left open
over midnight — the same session, on its day, saying which; the
bodyweight and its draft over Back; deleting, with a database of the
earlier version beside it. `scripts/verify/achievements.mjs` holds
Erfolge empty and on the check profile, a milestone reached and taken
away again, the closing screen, and what the profile shows of blocks 4
and 5. `wp4-shell.mjs` walks the settings in their new form — the pause
by its switch, three rows more in the two-tap table. Ten unit tests that
pinned a window of one day read the same rule at seven; no threshold is
lowered.

## D241 — The own review of the night run: a click that took no focus leaves the row, the bodyweight is entered in one place, and what the pictures showed

The night run's order ends with a review of the screens at 320, 393 and
430 and in English, once the three blocks stand. What it changed, in
four parts:

**1 · A click outside the open row leaves it, even when the focus stayed
in the field** (to D237). D237 hears that a row was left from the field
itself: it lost the focus, and the press under way says what took it. A
click can arrive without that — a screen reader's double tap sends one
and moves no focus, and so may a browser for a tap on something that is
no control. What was typed then waited in its row while the tap already
acted: «Beenden» closed a workout with a set still unsaved. So the open
row listens for a click on its way down (`OpenSetRow`,
`features/workout/SetRows.tsx`): one that lands outside the row — and
not on the unit of the row — while the focus is still in one of the
row's fields leaves the row, before the click reaches what was tapped, so
the set stands in the queue first (D131). Where the focus did leave, it
has left by then and the listener does nothing: left and clicked is
still one set (`confirmRow`). A row nobody changed waits as before.
**Not changed:** a press alone is not leaving — a finger that scrolls
the page with the keypad open stores nothing; and Back with the focus in
the field still keeps what was typed and writes nothing.

It is checked where it can be seen: three cases in
`workoutScreen.test.tsx` with the focus really in the field and a click
that moves none, and one in `workout.mjs` — a click sent by script while
the field has the focus. What Safari on the iPhone does on a tap is
still not seen here; with this it no longer matters for the set.

**2 · Erfolge lists the collected rows first** and its stage stands
under the title's inset; **the two options of the pause's «Beginn» are
as wide as their words** — «Letzte Woche» was cut off at 320, found in a
picture and not by a check, and `settings.mjs` now reads every button
for words wider than its box.

**3 · The bodyweight is entered in one place** (D235, answer 6 — owed
by block 5 and missing there until this review). The card of a
bodyweight exercise in the workout carried a field of its own since
block 3a, «until block 5 gives the bodyweight its place in the
settings; from then on the card says the value and points there». It
does now: the card says «Dein Körpergewicht (80 kg) zählt mit.» with
«Ändern» — or what is missing, with «Eintragen» — and the tap opens
**the bodyweight's own sheet** over the workout; the card's field is
gone. Two things the pointer must not cost: the workout is not left for
it — the sheet lies over it, and closes by itself once the weight is
stored (`onSaved`) — and **the entry is made for the workout's own
day** (`day`): a workout of a past day, reached through «Letzte 7
Tage», is done by the body of that day, and a weight entered today
would never reach its sets (a set reads the latest entry on or before
its own date). The sheet says which day its entry is for wherever that
is not today. From the settings it is what it was: today's entry, and
it stays open to show its line.

**4 · A text put right, not the app.** D238, the rules and
`stop-3b.md` said that more load with fewer repetitions is a record
without a step. `stepBetween` says the load wherever the load is more —
«Rekord +12,5 kg» for 80 kg × 5 after 67,5 kg × 8 — and its test pins
exactly that («says the load where the load is more, whatever the
repetitions»). The texts follow the code; whether the owner wants the
narrower rule is a question of the review.

**5 · The closing shows the side of the body that shows more of the
work.** Block 3b chose the side by counting the trained groups that have
a picture on it, and a day of rows — seventy back, twenty biceps — stood
from the front, its back a strip at the neck: seen in a picture of the
closing after a «Pull» of the check profile. `sideShowing` now weighs:
the shares of every saved set, added up over the groups the set counts
for (K2), go to the side their group faces — the side its own window
shows it from (`startAzimuth`) — and the back is shown where it holds
more, the front otherwise and on a tie. The weights are read with the
summary (`WorkoutSummary.work`) and stored nowhere; nothing that rates
reads them. A push day stays on the front, a day of rows and pull-ups
turns, and a leg day goes by where its sets went.

**6 · English, read screen by screen at 320, 393 and 430.** «+1 reps»
is «+1 rep» (`workout.step.repsLongOne`); a relative row is «Bench Press
vs body weight», not «to body weight»; the search's hint is «Name,
muscle, equipment», which fits its field at 320; the chooser's title is
«Start workout», the words of the button that opens it. German is
unchanged.

**7 · The closing writes how many workouts are left as a word**, as
mockup 07 does: «Noch zwei Trainings, und sie ist voll.», «Noch ein
Training, …» — two to six in words (a week has no more left), in English
"Another two workouts and it is full." The figure in the card's head
stays a figure.

**8 · The closing's duration is the sum of the day's sittings** — found
by a read-only pass over the night's core and storage, and verified in
the code. `loadWorkoutSummary` took the time from the first saved set to
the last wherever the first was saved on the workout's own day. A set
added two days later through «Letzte 7 Tage» made an hour of training
some fifty, and a morning and an evening of the same day nine. The rule
is now in the core (`core/gym/duration.ts`, `workoutMinutes`): two sets
saved more than an hour apart are two **sittings**, the duration is the
sum of the sittings that **began on the workout's own day**, and it is a
dash — never a zero — where no such sitting holds two sets: a single
set, a workout written down on another day. A workout left open over
midnight began on its day and counts whole. The hour is one constant
(`GYM_DURATION.SITTING_GAP_MINUTES`), a proposal of the builder and a
question of the review; it governs one figure on one screen, enters
nothing that rates, and nothing of it is stored — `finishedAt` is still
read by nothing derived (D129).

**9 · The closing does not say «heute».** The name of its body («… was
heute trainiert wurde») and the hint of «Als Plan speichern» («die
Übungen von heute») were written for a workout of today, and the closing
of a workout reached through «Letzte 7 Tage» said the same. They now say
«in diesem Training» and «dieses Trainings», in English "in this workout"
and "this workout’s" — true on every day.

### Found by two more read-only passes, over the screens

Two agents read the night's screens against the rules — one the workout,
one the plans, the places and the routes — and changed nothing. What they
reported was read again in the code before anything was touched; what
held is built — parts 10 to 14 each with a test that fails on the code
as it was, the drafts of part 15 with a check in `settings.mjs` that
does.

**10 · A click outside the row leaves it after a tap on its unit too —
and where that raises the question, the click goes no further.** Part 1
left the row only while the focus was still in one of its fields. But a
tap on the unit of the row is the row's own and takes the focus out of
the field: afterwards the focus is on that button, or — on a phone —
nowhere, and no later tap left the row. «Beenden» closed the workout
with the typed set still in its row. The row now remembers that its
focus went to its own unit (`heldByOwn`, set by that blur, cleared when
the focus comes back into the row and by a leave), and a click outside
leaves it then as it does with the focus in a field. A first version
asked nothing of the focus at all and was wrong: a row that only shows a
draft handed back after Back was stored by a tap on the screen's own
back button, which keeps nothing — `workout.mjs` said so. A leave
doubled with a blur is one set (`confirmRow`, D131). And `onLeave` says
whether it raised the question of K6: then the click is stopped on its
way down — «Beenden» finished the workout over a question that never
came to be shown, and the set was neither asked about nor stored.

**11 · While a set is asked about, a click outside the sheet goes no
further.** The question is raised by the blur a press brings, and the
click of that very press is still on its way: a phone sends it to the
element that was touched, sheet or no sheet. A layout effect of the
workout stops every click outside a sheet for as long as the question
stands — the same for a done set corrected to such a load.

**12 · What was typed for a row is forgotten once the row is a set.**
`typed` is kept by exercise and number of sets and was never cleared: a
set stored and then taken away left an open row with the old typed
values, which counted as changed — and stored itself again when it was
left. The entry goes when its write has landed; a row that comes to stand at that place again starts
from last time and waits for its check.

**13 · A plan's screen that goes stores a typed name, and never keeps a
draft of a plan that exists.** Back unmounts the screen without a blur:
a new name of a plan was lost, and a plan in the making with its
exercises and a name typed stayed a draft. And the draft was kept by
what was stored at the moment of unmounting — while the write a blur had
asked for a moment before was still on its way: the plan was stored
*and* kept, «Neuer Plan» opened with its name and lines, and the next
change stored it a second time. The screen that goes now asks for the
write like any change (`persist`, which writes nothing where nothing
differs — a visited field no longer moves `updatedAt`), keeps what was
typed at once, and drops that very draft again when the queue has
drained and it turned out to be a plan (`dropDraft`). A plan deleted
from its screen stores and keeps nothing.

**14 · Whoever waits for no layer is told however the last layer went,
and an address is rewritten only while it still names the plan in the
making.** `whenNoLayer()` resolved in `reconcile()`, which a Back the
user made never asked for: a plan stored while a sheet was open and that
sheet closed by Back left the waiter parked — until some later sheet
anywhere was closed by its cross, and the app jumped to the plan,
replacing the entry of wherever the user was. `onPop` now tells the
waiters when it lands on the screen's own entry with no layer left, and
`openPlan(…, { replace })` rewrites nothing once the address no longer
names `#/plans/new`.

**15 · Smaller ones.** «Daten dieser App löschen», an import and
«Prüfdaten laden» forget the drafts in memory (`forgetDrafts`): the app
is not loaded again, and a plan in the making or the kept rows of a
workout named exercises that no longer exist. In «Letzte 7 Tage» a
workout whose plan was deleted since is «Training», not «Freies
Training». The bodyweight sheet compares a retyped value with the entry
in force on the day it is entered for, not with the latest of all.

**Read, checked, and not found.** One pass read that the handle an arrow
key moved loses the focus when its row moves down, so that the second
key goes to nothing. In the browser the suites run in it keeps it;
nothing was changed, and `plans.mjs` now presses each key twice without
touching the handle in between — green before and after.

**Read, and left as a question.** A second tap on the check of a row
some 200 ms after the first acts on what lies there by then: the set
just stored is taken away again (with «Rückgängig»), a question just
raised is answered «Korrigieren». It predates the night (block 3a) and
is what a toggle does; a settling time before a check that has only
just come to lie under the finger takes a tap would end it — a number,
and the owner's to choose. *Chosen in V9: 350 ms for a double tap (D276),
a second and a half after «Fertig» (D279).*

### Found by a fourth read-only pass, over the remaining screens

The search, the closing, Erfolge, the exercise detail, the pause and the
launcher, read against D238 to D241 by an agent that changed nothing.
Nothing it found loses or corrupts what is stored; the pause, the
launcher, the closing's summary and the body's pictures were read and
found in order, and Erfolge counts nothing of its own.

**16 · The form for an exercise of one's own has a way back to the
list.** The form was a dead end: its only way out was the sheet's cross,
which empties the search — rows marked before were gone. «Zurück zur
Suche» stands under the form's button, a text button like the link that
led there; what was typed in the form stays for the next look at it, and
the marked rows are still marked (`exercise-search.mjs`).

**17 · One repetition is "1 rep".** A milestone's mark, what is missing
to the next one and a best of one repetition read "1 reps" in English —
the first pull-up among them. `repsText` (`milestoneText.ts`) is the one
place a number of repetitions is put in words, with a key for one; the
German «Wdh.» is the same for any number.

**18 · The exercise detail names a comparison only where one was made.**
Under the chip «neu» stood «Letzte 3 Einheiten gegen die 3 davor» — an
exercise with one to three sessions compared nothing with anything. The
caption stands with the figure and not without it, as in the muscle
sheet; what a trend needs is said by the sentence where the line would
be.

**19 · Words that were true only of today, or only of a workout that
runs.** A workout that could not be loaded said «Heute konnte nicht
geladen werden», for a workout of another day too: «Das Training konnte
nicht geladen werden» (`error.workout.title`, the workout and its
closing). And a plan started on a day whose workout was ended said
«Heute läuft schon ein Training»: where the workout is finished the
notice is «Heute gibt es schon ein Training. Es geht dort weiter.»
(`plans.start.exists`) — it runs again only with a new set (D137).

**20 · The running week says that it runs.** Its tile wears a ring, and
the legend that names the ring is hidden from a screen reader as a
legend is; the tile's own words said only its standing. They now begin
«KW 50, läuft: …». `achievements.mjs` pinned the old wording and is
extended for the one tile.

**21 · Smaller ones.** An exercise of one's own that could not be stored
says so in a toast (`error.action`) instead of leaving a rejection
nobody handles — the sheet has gone with what was typed by then. «Plan
speichern» on the closing takes one write at a time: Enter and the
button together are one plan.

**Read, and left as questions.** A streak of nought is «–» on Erfolge
and «0 Wochen» on Home — after a break the same value is no data in one
place and a figure in the other; which reading holds is the owner's.
And a day is printed without its year on a milestone's tile, beside a
record and in «Pause seit …»: unambiguous for a year, and a question of
room on a tile after it.

### Found by a fifth read-only pass: what a phone does differently

An agent read the gestures and the focus of the night against what
WebKit on an iPhone is known to do — from knowledge, not from a device:
nothing of this was seen on one. What is small, safe in the browser the
suites run in and checkable there is built; the rest is on the list for
the device (review, section 10).

**22 · A tap that rolls is a tap.** A press on the handle became a drag
after four pixels. A thumb that taps rolls a few points on a phone, and
the handle scrolls nothing (`touch-action: none`), so nothing else takes
those points up: the tap that opens the row's steps — the second way
contract §13 asks for — was a drag that moved nothing. `DRAG_STARTS_AT`
is ten, the slop a phone allows a tap; `plans.mjs` taps the handle with
a finger that rolls six points, and fails at four.

**23 · A resting finger selects nothing.** A finger that rests on a row
before it drags starts a selection of the row's words on a phone, and
the browser then takes the gesture away (`pointercancel`; nothing is
moved or lost). `.sort-row` and `.plan-card` take no selection and no
callout, as the body's canvas does.

**24 · The search key puts the keyboard away, and a refused capture is
no error.** «Suchen» on a phone's keyboard did nothing: the list is the
answer already, so on a coarse pointer the key leaves the field and the
list and the sheet's button are seen. And `setPointerCapture` is asked
for inside a `try`, as the body's camera asks.

**Read, and left for the device and for block 6.** The arrows of the
phone's keyboard bar walk every text field of the document, whatever
covers it: from the search into a set's row under the sheet, from a
workout's first field into the plan's name under the workout — and what
is typed there is stored when the field is left (D237). The answer is
`inert` on what a standing layer covers, which touches every layer and
the return of the focus; it is not a change for the last hour of a
night. No sheet follows the keyboard (`visualViewport` is read
nowhere): a sheet's button can lie under it until the field is left.
And a number is selected when its field takes the focus (`select()`,
since block 3a): whether a phone keeps that selection through the tap
is seen only there — the owner typed sets in the 3a preview and
reported nothing of it.

## D242 — What a pull beyond a place's start uncovers is the scroll port's own ground

**Found** on the owner's iPhone on 10 December, in the installed preview of
the night run: pulled down hard, Home still showed the light ground between
the status bar's band and the stage. D218's patch — a block of the stage's
colour lying before the port's start — did not show there.

**Decision.** `.place__scroll` carries two grounds where the pull exists
(`@supports (-webkit-touch-callout: none)`, iOS): the light ground as a
layer that moves with the content (`background-attachment: local`) and
covers all of it, and under it the port's own — the stage's colour in the
upper half, the light ground in the lower. A pull beyond the start
uncovers the stage's colour, a pull beyond the end the light ground the
page ends on. And `html` is the stage's colour behind the body's light
ground, should iOS pull the whole page instead of a port. D218's block
stays; it costs nothing.

**Not measured.** Chromium has no pull. Applied by hand in Chromium, the
rule leaves every screen as it was: the content's ground is the light one,
at the start and at the end of a page. Whether the pull now uncovers
violet is the owner's check on his iPhone. If it does not, the next step
is an element of its own inside the port that carries the content's
ground, which depends on nothing a browser may or may not paint.

**What it replaces.** Nothing; it completes D218.

## D243 — The owner's answers to the review of the night run (10 December 2026)

The owner answered `stop-berichte/review-nacht-2026-12-10.md` with the
order for block 6: **every recommendation of its 52 questions stands.**
That settles the questions of STOP 3b, STOP 4 and STOP 5 and those of the
own review (D241). Three things he said beside it:

- **The check stays.** One tap per set is right, and **a set nobody
  confirmed or typed is never stored** — the rule of D233 and D237, now
  his word: a row nobody changed waits for its check, whatever closes the
  workout.
- **The seven questions of STOP 1b stay open.** The introduction is not
  touched.
- **The mend of the service worker (D217) does not go into the live app
  until he orders it** — question 5 of STOP 1b, whose recommendation was
  a first step of block 6 *that he orders*. Block 6 does not take it.

**Most recommendations were «so lassen»** and need nothing: questions 1
to 7, 9 to 13, 15, 19 to 24, 26 to 36, 38 to 46 and 48. What was built
by recommendation is now decided.

**Four wait for the device and are his to look at**, as recommended:
whether the window stays lit while an exercise holds a record today
(8), what the exercise detail lacks (14), whether ticking a single
exercise in the workout is one tap too many (18), and whether a double
tap on a check takes a set away on his iPhone (49) — the 400 ms the
review offered are not introduced until it happens to him there.
**The six distributions of block 4 stand as proposed** (17): his to read
before somebody trains them.

**Seven are to build**, each a commit of its own in the order for block
6:

| Question | What the recommendation asks |
|---|---|
| 16 | the order of a free workout is stored — a new field on the session, a line in the backup's validation, a new database for the preview |
| 25 | one word for the equipment and for the kind of load: «Körpergewicht» |
| 37 | «Zuletzt gesichert am …» — a recorded fact, set when a backup is exported |
| 47 | «Tipp» everywhere, never «Tap» |
| 50 | a streak of nought is «0 Wochen» on Erfolge as on Home, once the app is set up |
| 51 | a day of another year than the running one carries its year |
| 52 | nothing under a standing sheet can be reached by the keyboard |

**One part of a question had no recommendation and stays open:** whether
the imperatives are short or long («Wähl» or «Wähle», question 47). The
report of block 6 puts it to him again, with one.

## D244 — What lies beneath a standing layer takes no input (question 52, the owner's order of 10 December 2026)

**The finding** (D241, read from the code and not seen on a device): the
arrows above an iPhone's keyboard walk every text field of the document,
whatever covers it — from the search into a set's row under the sheet,
from the first field of a workout started from a plan into the plan's
name beneath. What is typed there is stored when the field is left
(D237): a set nobody sees, or a new name for the plan. A Tab key walked
the same way, and with a row's sheet open a screen reader found two
buttons of one name (`stop-4.md`).

**Decision.** Everything that is not the topmost standing layer is
`inert` — the browser's own word for "takes no input": out of the tab
order, out of reach of the keyboard's arrows, of a pointer and of a
screen reader. One module does it for every layer (`app/beneath.ts`):

- A layer says when it comes to stand and when it goes (`standOver`):
  every `Sheet`, the workout, its closing and the exercise detail. The
  last to stand is the top.
- From `<body>` down, every element is made inert that neither is the top
  layer nor holds it. The **toast's region** is the one thing that stands
  above every layer and is left alone (`data-above-layers`): it is a live
  region and must be heard, and a toast that carries an action is
  dismissed by every layer that opens. The banners lie in the shell's
  flow, beneath a layer, and are covered like the rest.
- The document is watched while a layer stands, so what a render puts
  beside the layer afterwards is inert as well, and a layer whose element
  is replaced — the workout by its closing — is followed.
- A sheet that is inert by its own word, leaving or suspended, is left
  alone, coming and going.
- The focus is the layer's as before: it reads who opened it **before**
  it stands and hands the focus back **after** it has gone — an inert
  element takes none.

**Not a list of fields.** `inert` is set on what lies beneath, never
`disabled` or `tabindex` on the fields of a screen: a field added to a
screen next year is covered without anyone remembering this decision.

**Held by** `beneath.test.ts` (which elements, and that each is given
back) and in the browser by `workout.mjs` (the search over the workout,
the workout over Home), `plans.mjs` (a workout started from a plan: the
plan's name takes no focus and the Tab key never reaches it — red on the
build before, where the name took the focus) and `settings.mjs` (a sheet
over the settings); each also holds that nothing is left inert once the
layer has gone.

**Not seen on a device.** That WebKit's keyboard arrows skip an inert
field follows from what `inert` means — such a field is not focusable —
and is the owner's check on his iPhone (`docs/device-tests.md`). A
browser without `inert` (Safari before 15.5) behaves as before.

**What it replaces.** The note in `stop-4.md` and in the handover that
the workout beneath a sheet is not inert.

## D245 — A free workout keeps the order of the day (question 16, the owner's order of 10 December 2026)

**Before.** A planned workout stored the order of its day in its own lines
(D239); a free one had no lines, so its order was the page's and nothing
kept it: after a reload its exercises stood in the order their first sets
were written — another order than the one the user had picked or dragged
them into — and the closing and «Als Plan speichern» followed that.

**Decision.** A free session says the order of its exercises in a field of
its own, `exerciseOrder`: the ids of the exercises **that have a set in
the session**, in the order of the page.

- **A fact about the day, not a snapshot.** A free session still has no
  lines (`exercises` stays absent): it lists what was logged, and a picked
  exercise without a set is a row on the page and no fact (D128) — it is
  never named in the order.
- **Written by the page, after every write that went through.** The
  workout screen tells the session its order when a set was stored, an
  exercise taken away or put back, or a row moved
  (`orderSessionExercises`, called from the write queue). The service
  keeps the named ids that have a set and writes only where that is
  another list than the one stored; a day that can no longer be written
  keeps the order it has. The sets and the order are two writes: between
  them the list may name an exercise without a set, and every reader
  ignores such a name.
- **Read by the screens that list the workout, and by nothing that
  scores**: `loadSession` sorts a free session's exercises by it, so the
  workout, its closing and «Als Plan speichern» show the same order. An
  exercise the list does not name comes after the named ones, in the
  order its sets were added. The overview — states, trends, records,
  volume, streak — is the same bytes whatever the order
  (`trainingPlans.test.ts`).
- **Absence is an era.** A session with a snapshot never carries it — a
  workout says its order once — and a free session stored before this
  decision lists its exercises by their first sets, as it always did.
  Nothing is backfilled.
- **An emptied session** goes with its last set and comes back as it was
  (D137), its order with it.

**The backup's check** has a line for it (`validateSession`): where the
field stands it is a list of distinct, non-empty exercise ids, and it
never stands beside a list of lines. It is not held against the sets of
the file — a name without a set says nothing. A file without the field is
a file as before. The check profile's free workouts carry their order as
the app writes it.

**No migration.** The field is new on rows that did not have it, and
their absence is read as it was. The preview of the release candidate
opens a database of its own all the same (`momentum-gym-preview-rc`,
`docs/wp4/plan.md`, «Die Datenbanken der Vorschau»), as the owner's
order says; the live app opens `momentum-gym` with the field from its
first day.

**Held by** `trainingPlans.test.ts` (the service: stored, read back,
nothing of a pending pick, nothing for the order it has, the removal and
its undo, the emptied session, the refusal beyond the window, nothing
derived moved), `backup.test.ts` (the check's line, and the round trip
with and without the field), `checkProfile.test.ts`,
`workoutScreen.test.tsx` (the page tells the session, and opens in the
order again) and in the browser `workout.mjs` (sorted, reloaded, ended,
saved as a plan).

**What it replaces.** D239's "a free workout's order is the page's and is
not stored".

## D246 — «Zuletzt gesichert am …» is a recorded fact, and the file says it too (question 37, the owner's order of 10 December 2026)

**Before.** The row «Backup exportieren» said «Als Datei sichern». When a
backup was last made stood nowhere: it cannot be derived — no set and no
session knows of a file — so the mockup's «Zuletzt gesichert am 30.
November» needed a new stored fact (stop 5, question 8).

**Decision.** The settings carry `lastBackupAt`: the moment of the latest
backup of this data, as the file states it for itself (`exportedAt`).

- **Set by the export, after the hand-over.** `exportBackup` builds the
  file; `saveBackupFile` hands it to the browser's download and then
  records the moment (`recordBackup`). A file that could not be made or
  handed over records nothing. **Whether the browser kept the file the
  app cannot know** — a download that is declined looks the same from
  inside a page — so the fact is "a backup was written", and the row says
  no more than that.
- **The file carries its own moment.** Its settings say `lastBackupAt`
  with the file's `exportedAt` — the one value of a backup that is not
  read from storage, and stored a moment later with the same value. So
  the device that wrote the file and a device that takes it in hold the
  same rows, byte for byte, and the second says when **that** backup was
  made, not when the one before it was.
- **It only moves forward**: an older moment never replaces a later one.
- **Absence is no data**: before the first backup the row says «Noch
  nicht gesichert», never a date. `deleteAllData` leaves a device before
  its introduction, which has no backup of what it holds. The check
  profile has none.
- **The backup's check** has a line for it (`validateSettings`): where
  the field stands it is a moment.
- **It changes nothing that is derived**, and `updatedAt` of the settings
  moves with it as with every write of them.

**The row** (mockup 09): «Backup exportieren», beneath it «Zuletzt
gesichert am 19. November» or «Noch nicht gesichert» — in place of «Als
Datei sichern», which said what the title says. The line «Gesichert: …»
after an export stays.

**What two exports are.** Two exports at one moment are the same bytes,
as before. Two exports at two moments now differ in their settings too,
not only in `exportedAt` — the price of a file that says when it was
made.

**Held by** `backup.test.ts` (nothing recorded by making a file; the
moment the file states; forward only; with the file to another device;
gone with the data; the check's line; export, record, wipe, import: the
same rows) and in the browser by `settings.mjs` (the row before and
after, the stored moment against the file's, the settings of the file
against the device's, after a reload).

## D247 — The words and small rules the owner's answers settle (questions 25, 47, 50 and 51, the owner's order of 10 December 2026)

Four recommendations of the night's review that change a word or a line
and store nothing. Each is its own commit; this entry grows with them.

**Question 25 — one word for the equipment and the kind of load:
«Körpergewicht».** The search's rows and its filter said «Eigengewicht»
for the equipment, the form of an exercise of one's own «Körpergewicht»
for the kind of load. Now both say «Körpergewicht» (`gym.equipment.bodyweight`).
«Eigengewicht» still finds what it found (`EQUIPMENT_WORDS`: the
screen's word first, then its synonyms). **Three exercises keep the word
in their names** — «Rudern Eigengewicht», «Kniebeuge Eigengewicht»,
«Wadenheben Eigengewicht»: a name is the catalogue's and is not a label,
and a device's stored copy keeps the name it has; renaming them is the
owner's to ask for, one line each. English said "Bodyweight" for both
already. Held by `search.test.ts` and `exercise-search.mjs` — whose check
"every row found by «eigengewicht» says «Eigengewicht»" now reads the
screen's one word, holds that no row says the old one beside its groups,
and that «körpergewicht» finds the same 32 exercises.

**Question 47 — «Tipp», never «Tap».** The workout's row said «Ein Tap
bestätigt.» (the word of the concept), the plan's hint «Ein Tipp auf den
Griff …» (the contract's). Now every German text says «Tipp»:
`workout.prefilled` and `workout.repeated` end on «Ein Tipp bestätigt.»
No other German string held the word. The introduction is not touched.
**The second half of the question stays open** — short or long
imperatives («Wähl» or «Wähle») had no recommendation; `stop-6.md` asks
again, with one.

**Question 50 — a streak of nought is «0 Wochen», on both screens.**
Erfolge showed a dash for a streak of nought and Home «0 Wochen»: one
tap apart, "no data" and a number for the same value. Nought held weeks
is a real result (absence is not failure, and a result is no absence):
Erfolge now says «0 Wochen in Folge», and «Volle Wochen» says «0» by the
same rule. **The dash stands only until the weeks are read.** Held by
`achievements.mjs`: the fresh device — where the check held the dash
before; it now holds the number — and a new block after a break (set up
with a target of one, one workout, the week after empty): Erfolge
«0 Wochen in Folge», Home «0 Wochen», and the full week still counted.

**Question 51 — a day of another year than the running one carries its
year.** A day was printed as «28. Dez.» whatever year it lay in; after
the turn of the year a record of last December and one of this one would
read alike. `formatDayAndMonth`, `formatWeekdayDate` and
`formatShortDate` take the running day as an optional third argument and
add the year where the two differ (`withYear`, `i18n/format.ts`) — the
running year is never printed. **A caller that shows a day which can lie
further back than the last seven passes it**: Erfolge (a mark's day, a
record's), Home (since when a pause runs, when a group was last
trained), the pause's line in the settings, the bodyweight's entries,
«Alle Muskelgruppen», the muscle sheet and its charts, the exercise
detail and its line, and «Zuletzt gesichert am …» with the range a
backup names before it is read. **A day that is always near is passed
without** — «Letzte 7 Tage», the workout's own day, the day a weight is
entered for: at the turn of the year such a day says «31. Dezember» and
nobody takes it for another. A day ahead in another year would carry its
year too; the app shows none. Held by `format.test.ts` (both languages,
all three forms, the running year without) and by a block of
`achievements.mjs` on the check profile read on 5 January 2027, at 320
and 393: the tiles' days say «2026», the three latest records — of
January — say none, a pause set back to last week's Monday reads «Läuft
seit Montag, 28. Dezember 2026» in the settings and «Pause seit
28. Dezember 2026» on Home, each measured at its pixels. At 320 px three
tiles stand in a row and the longest day, «13. Nov. 2026», breaks after
the month inside its tile; nothing is cut.

## D248 — The check data is packed into a preview build and into no other (WP4 block 6, the owner's order of 10 December 2026)

**Before.** «Prüfdaten laden» was a row of a preview build (D229). The
live app did not show it — `SettingsScreen` asked `isPreviewBuild()` when
it ran — and held all of it all the same: the row's code, its words in
both catalogues, and the check profile, some four hundred lines that
write a device nobody has.

**Decision.** The live build holds none of it.

- **The build's statement is a text in the source.** `vite.config.ts`
  defines `import.meta.env.VITE_MOMENTUM_PREVIEW` in every build — `"1"`
  where the build says it is the preview, `""` where it does not — and
  `PREVIEW_BUILD` (`app/preview.ts`) is a comparison of two texts. A
  bundler leaves out what stands behind a `false`; what it makes of a
  variable that is not there is its own business.
- **One place names the check data, as a file of its own**
  (`features/backup/previewOnly.ts`): the row behind an `import()` in a
  preview build, `null` in every other. The settings show what that place
  hands them. In a preview build the row stands a moment after the
  screen, once its file has arrived.
- **It has to be an `import()`.** Imported in the ordinary way and merely
  unused, the profile's tables stayed in the live build: they are made by
  calls, and a bundler keeps a call it cannot prove harmless. This was
  found at the files, not assumed — the first attempt left 459 mappings
  of `checkProfile.ts` in the live build's code.
- **The row's words left the catalogues** and stand beside the row
  (`CheckData.tsx`, German first, English against it): a catalogue is
  packed into every build.
- `isPreviewBuild()` stays for what is asked when the app runs: the
  rehearsal of the introduction, and which older database is looked for.
  **The rehearsal's row keeps its words in the catalogue**: the order
  names the check data, the introduction is not touched, and its code is
  the live app's own.

**What holds it.** `scripts/verify/release.mjs` reads both builds' files:
no file of the live build says «Prüfdaten» or "check data" or carries a
row of the profile (`check_plan_`), no source map of it was made from
`CheckData.tsx` or `checkProfile.ts`, and it has no file of the row —
while the preview build has every one of them, so the marks are real. A
source map is read for the files it lists and for the profile's rows, not
for the words: it carries the sources' comments, and a comment may say
that the check data is absent. `previewOnly.test.ts` holds what keeps it
so: one importer of the row, one of the profile, no word in a catalogue,
the statement in the build's configuration. `muscles.mjs` still holds
that the live app offers no such row.

**What it replaces.** The second half of D229's "only a preview build
offers it": offered is now also packed.

## D249 — What a pause reads, said as the code has it: it can bring a resting exercise back (WP4 block 6, a correction of words)

**Context.** `CLAUDE.md` said that two things read a pause — a muscle's
fading and the streak — and that "a pause changes no trend and no
figure"; D224 said that a group's value "changes on a training day and
never by itself". Reading the settings for block 6, both turned out to
say more than the code does. D224 itself decided that **no day of a pause
counts towards an exercise resting** — "the same number and the same way
of counting" as «nicht trainiert» — and D240 then gave the switch the
choice «Letzte Woche», which sets a pause's beginning back by up to
thirteen days. Together: a pause switched on today and set back covers
days that lie between an exercise's last session and its group's last
training day, takes them out of the count, and an exercise that rested
speaks again. On the check profile, read on 5 January 2027 with a pause
from 28 December: the back reads +0,5 % instead of −0,9 %, the biceps
+5,3 % instead of +5,5 %.

**Decision.** Nothing in the code changes — D224 is the owner's answer
(D230), and its counting is deliberate: the app has one notion of "not
for a long time", and a pause stops it everywhere. The words are put
right:

- **Three things read a pause**, all in the core: fading and «nicht
  trainiert» (K3), an exercise's rest (D224), the streak (K4).
- **A pause changes no exercise's trend, no record and no volume.** It
  can change which exercises speak for a group, and so that group's
  figure — on the day the pause is switched, never between.
- The app's own words stay as they are: «Nichts verblasst, die Streak
  bleibt.» promises nothing about a figure.

`state.test.ts` pins the case by its name; the profile's figures above
are a probe of the session and no golden file.

**What it leaves to the owner** (`stop-6.md`): whether the rest of an
exercise should count the days of a pause after all — then a pause
moves no figure at all, and a row dropped before a holiday rests when
the holiday is over. The recommendation is to leave it: a holiday is
exactly when "not for a long time" should not run.

## D250 — A day can hold more than one workout, and still counts once (the owner's order of 10 December 2026, from his iPhone)

**Context.** The owner started «Pull», ended it, tapped «Training
starten» again — and «Pull» opened again. Since D128 a day has had one
workout: a second start continued the first (D128, D137), «Training
starten» on a day whose workout was finished opened it again and asked
nothing (D233, D239), a plan started on such a day continued it and said
so (D239), «Letzte 7 Tage» showed one workout per day (D240), and the
backup refused a file with two sessions on one day («ein Tag hat ein
Training», format 4). The schema never held it: `by_date` was never a
unique index. The code did, by taking the last session of a date.

**Decision.** This replaces "a day has one workout" in D128, D137, D233,
D239 and D240.

- **«Training starten» asks again once the day's workout is ended.**
  A running workout — one with a set and without `finishedAt` — is
  continued as before, and the dock still says «Training fortsetzen»
  for it; the dock's word and what the tap does read one function
  (`runningSessionOn`). Without a running workout, «Training starten»
  asks as always: the plans, the one started last at the top, and
  «Freies Training». **The choice begins a workout of its own**, with a
  session of its own, created with its first set (D128 stays). **Every
  start for a day goes through that one decision**: a plan's card, the
  plan screen, «Freies Training» and «Letzte 7 Tage» continue a workout
  of the day that runs, as the dock does, and where the user chose
  something else they say so — «Heute läuft schon ein Training. Es geht
  dort weiter.», for another day «An diesem Tag läuft schon ein
  Training. Es geht dort weiter.» A start never continues an ended
  workout. (The first build let a plan's card begin a second running
  workout beside the first, which the dock then left behind — the
  review of 10 December.)
- **Today's ended workouts stay two taps from Home** (contract §15):
  the chooser lists them beneath «Freies Training», under «Heute», each
  a row that opens it — to look at it and to correct it, and a new set
  reopens it (D137). Without a plan, «Training starten» starts a free
  workout at once, as before — unless today has an ended workout; then
  it asks, so that the ended one can be reached. This is not in the
  owner's order; it keeps the one way there was to correct a workout of
  today, and it is a question at STOP 6.
- **«Letzte 7 Tage» shows every workout of a day**, in the order they
  began, each a row; the day's name says how many. Beneath them a
  writable day offers the plans and «Freies Training» to log another
  one — where a workout of that day still runs, the choice continues it
  and says so, as everywhere, and the words over the choices say it
  before the tap: «An diesem Tag läuft noch ein Training. Was du hier
  wählst, setzt es fort – ein weiteres beginnt nach «Beenden».» —
  «Noch ein Training» promised what none of them did (the review of the
  fixes). Running is one rule (`workoutRuns`: a set and no
  `finishedAt`), read by `runningSessionOn` and by the sheet alike.
  Otherwise the choice begins a new workout. A row
  names the time its workout began only where that time is of the
  workout's own day; a workout entered later, whose row shares its name
  with another of the day, says its place in the day's order instead,
  «Training 2 von 3».
- **A day counts once** for the week, the streak and the milestones of
  weeks, however many workouts it holds — the readers already counted
  dates (`core/streaks`, `milestones.ts`); nothing there changes. **The
  sentences that count a week say so**: they count training days —
  «Noch ein Trainingstag, und sie ist voll.», «1 von 2 Trainingstagen»
  — since a second workout of a day completes nothing, and «Noch ein
  Training» after one more would be untrue. The introduction's words
  («Ab {held} Trainings …») and the settings' hint stay as they are.
- **An exercise-day is one day** for the metric, the trend and the
  record: the sets of all workouts of the day together. The metric
  already bucketed sets by date and exercise. **The order of a day's
  sets across its workouts** is the workouts' order — `performedAt`,
  then `createdAt`, then the id — and within a workout the set order,
  so the same sets still give the same bits on every device (D150).
- **A record is judged against the day**: a set of the second workout
  carries «Rekord» when it beats the record before the day and every
  set of the day before it — the first workout's included (D238). The
  core is handed the day's earlier sets; no screen compares.
- **«Last time» is the latest earlier workout that holds the
  exercise** — earlier by its day, then by the workouts' order — never
  a later one. In a second workout of a day that is the first one, so
  the grey numbers of D251, a row standing open and «besser als letztes
  Mal» read what was done this morning. A set's place is a place in its
  workout (K6). The exercise detail's «Zuletzt» and «Davor» stay sets of
  exercise-days.
- **A closing names what this workout did**: its duration, its sets, the
  records its sets carry, and the milestones its sets reached —
  milestones reached through this workout and not without it, derived
  and stored nowhere: the marks of every set up to the end of its day,
  less the marks of the same sets but this workout's — read to its own
  day, so that a closing looked at again later names no mark that weeks
  after it reached. A second closing of a day does not repeat the first
  one's marks, and a mark two workouts of a day both reached is named by
  neither when it is closed again.
- **What Back keeps is kept per workout**: by its session, or, before
  its first set, by the day and the choice it was opened with — typed
  rows never move from one workout of a day to the other. Once the
  first set makes the session, what was kept under the choice is kept
  under the session; a workout emptied keeps its id across a Back, for
  its next set (D137). **What Back kept follows every write it did not
  wait for**: after each write of the workout's queue — stored or
  refused — it is filed again, with the page's exercises as that write
  left them, so an exercise removed while Back landed does not come
  back with the next opening (the review of the fixes).
- **The backup check «ein Tag hat ein Training» is gone.** The format
  stays 4: the rows have the same shape. A preview build of before this
  decision refuses a file with two workouts on a day as malformed — a
  build that is being replaced.
- **The preview gets a new database, `momentum-gym-preview-rc2`**, and
  no migration (`CLAUDE.md`, «Migrations»). The schema does not change;
  `DB_VERSION` stays 6. Data of `momentum-gym-preview-rc` reaches it
  through a backup.
- **The check profile holds a day with two workouts**: last Friday,
  «Pull» and in the evening a free workout — the owner's own case.

**What it leaves to the owner** (`stop-6.md`): the row «Heute» in the
chooser; whether «Letzte 7 Tage» should offer another workout on a day
that has one, and continue one of that day that was never ended; «last
time» as the latest earlier workout rather than the latest earlier day;
and the words of the week — training days in the closing and in
Erfolge, «Trainings» in the introduction and the settings.

## D251 — A row starts empty; last time stands grey in it; only what is typed is stored (the owner's order of 10 December 2026, from his iPhone)

**Context.** Since D233 the open row showed last time's working set as
its values, and one tap on the check stored them; D237 then stored a row
whose values had been changed when it was left. On his iPhone the owner
found both too easy to get wrong, and the number marked when a field was
tapped.

**Decision.** This replaces "a row starts from last time, and one tap
confirms it" (D233) and the parts of D237 that read a row's start values.

- **No field is marked.** A tap into a field of a set puts the caret
  after the number, so that it can be corrected with delete — on focus,
  and again when the tap that focused it ends, since Safari places its
  own caret then. Nothing calls `select()`.
- **The open row has empty fields.** Last time's working set at its
  place — where there is none, the set before it in this workout,
  otherwise nothing (`nextSet.ts`, as before) — stands in them only as
  a grey placeholder, in the unit of the exercise. **A field is never
  filled from its placeholder**, and nothing reads one — but for one
  thing: a weight typed to the letter as the grey number says is the
  load of the set the grey number came from, to the gram (D130). In
  pounds the grey number is rounded to two decimals, and its re-parsed
  grams made a set a gram heavier than last time's and «Rekord» for
  nothing (the review of 10 December).
- **Only what is typed is stored**: every field the row needs typed,
  and the check tapped or the row left (D237). A tap on the check of an
  empty or half-empty row stores nothing and says what is missing. A row
  with nothing typed — or typed and emptied again — waits and says
  nothing when it is left. **A row left half-typed says what is missing,
  and the tap that left it goes no further** — as for the question of
  K6 (D241): a «Beenden» or another exercise would otherwise take what
  was typed away unseen. **It holds one tap**: the next tap outside the
  row with nothing typed since goes through, and what was typed stays in
  the row; typing again holds the next tap again. The first build held
  every tap while the focus stayed in the field, and «Zurück» and
  «Beenden» could not be reached (the review of 10 December).
- The fields a row needs are the ones it needed before: weight and
  repetitions for a loaded exercise; the repetitions for a bodyweight
  one — an empty added weight is nothing added (K8), as before; the
  repetitions and the assistance for an assisted one (D137); the seconds
  of a hold.
- **The hint under the row says what the grey numbers are**: «Die
  grauen Zahlen sind dein Satz vom letzten Mal.», or «… dein Satz
  davor.» where they come from this workout. «Ein Tipp bestätigt.» is
  gone.
- **Record, «+1», the quiet note and the question of K6** stay as they
  are: they were always derived from stored sets, and a stored set is
  now always what was typed.
- A row stands open by itself until this workout has as many working
  sets as last time, one where there was no last time; then «Satz» asks
  for one more (D233; its «today» is this workout since D250).
- Nothing stored changes shape; the preview needs no database for this
  decision.

**What it leaves to the owner** (`stop-6.md`): whether an empty added
weight should have to be typed as well — the recommendation is no.

## D252 — The light ground is an element of its own inside the scroll port, and the port's ground is the stage's colour above

**Found** on the owner's iPhone on 11 December, in the installed preview of
STOP 6: pulled down hard, Home still showed the light ground between the
status bar's band and the stage — the third time (D218, D242). His rule
stands: however far one pulls, it never turns light at the top.

**Why the two tries before did not show.** D218 laid a block of the
stage's colour before the port's start; WebKit clips a scroll port's
content to what can be scrolled, so nothing before the start is painted.
D242 gave the port two grounds, the light one attached to the content
(`background-attachment: local`); iOS paints a scroll port's background
as if it were not, so the light ground covered the violet everywhere.

**Decision.** Every place's scroll port holds one element,
`.place__ground`: the light ground the cards stand on, at least as tall as
the port, with the page's foot room inside it. The port's own ground is
the stage's colour in its upper half and the light ground in its lower —
it shows only where a pull has moved the content away: violet above the
start, light below the end, where the page ends on the light ground
anyway. It depends on nothing a browser may or may not paint: an element
that moves with the content, and a ground that does not. Home, the
places, the workout and its closing screen all have it. D218's block
stays, harmless.

**Checked.** Typecheck, the unit tests and the browser suites but the tap
grid; nothing that a screen shows has moved. **Not checked:** the pull
itself, which Chromium has not. The owner's iPhone decides.

**What it replaces.** D242's two grounds on the port.

## D253 — What a pull uncovers is what lies behind the scroll port: the shell, and it is violet above

**Found** on the owner's iPhone on 12 December, after D252: pulled down
hard, Home still showed the light ground between the status bar's band
and the stage — the fourth time.

**Why D218, D242 and D252 did not show.** All three assumed that a pull
moves a scroll port's content and leaves the port's own background where
it is. On the iPhone it moves both: the content and the port's background
go down together, and the pull uncovers what lies *behind* the port —
the shell, `.app`, whose ground was the light grey (and, in the workout,
the layer `.workout`).

**Decision.** `.app` and `.workout` carry the stage's colour in their
upper half and the light grey in their lower. Nothing that is seen stands
on them: every page's content stands on `.place__ground` (D252), which is
the light grey and at least as tall as its port. So a pull beyond a
page's start shows violet, and one beyond its end the light grey the page
ends on. D252's ground and D218's block stay, harmless.

**Checked.** Typecheck, the unit tests, `wp4-shell`, `workout` and
`screens`. **Not checked:** the pull, which Chromium has not. The owner's
iPhone decides — this time from a cause read off his screenshots, not
assumed.

## D255 — V5 shares Gym and Food and separates PRs from workout scores

See [the V5 requirements](v5/README.md) and [verification status](v5/STATUS.md).
The home switch preserves the day and running workout. The former achievements
address opens the PR history. Only a positive external single counts. The
current workout still uses its own comparisons and the home streak remains.
Schema 7 adds five stores in place. Only manual attempts and the pin are new
PR facts. Backup 5 reads format 4 with empty new stores. Food snapshots carry
the original ingredients and quantities. A dated target applies until superseded.
Only a user-requested product query may contact Open Food Facts and fetch
thumbnails. The camera and decoder operate locally. The optional body experiment
stays on its own branch pending separate approval.

## D256 — «Gym» and «Food» are the title of the screen (the owner's wish of 21 December 2026)

**Asked.** The owner: the switch between Food and Gym could be nicer and
simpler.

**Found.** The head held three things that competed for one line: the
wordmark, a dark capsule with a white thumb — centred on neither the
display nor the body — and the settings. Directly below, «Vorne, Seite,
Hinten» used the same thumb, so the main switch looked like a setting.

**Decision.** The two words are the title: 28px at the title's edge, the one
in front in full white with a mark beneath it, the other stepped back. The
mark slides over once when the area changes and never when the app opens.
The wordmark and the capsule are gone; the name of the app stays as the
heading a screen reader hears. A tap, a swipe along the two words and the
keyboard change over; a swipe that begins on the body still turns the body.
The words stand in the same place in both areas at 320, 360, 393 and 430.

**Checked.** `v8-area-header.mjs` at four widths with tap, swipe, keyboard
and a drag that ends on the settings.

## D257 — The body is Forma IV: built from the owner's picture, by one command

**Asked.** To rework the 3D body after the picture of 21 December
(`docs/v5/referenzen/06-koerper-studie.webp`) — and better where possible.

**Found in Forma III.** Facets at the chest, the knee and the head, folds
where a face had been smoothed away, borders between the groups like a
staircase, shorts painted on with a hard edge, a brownish disc under the
feet.

**Decision.** `tools/body/forma/` builds the body from the free MakeHuman
data the project already uses (CC0, `MANIFEST.json`): the outline is read
from the picture as widths at 265 heights, the muscles are laid on as forms
with an origin and a course, the borders are cut along smooth lines, and the
trunks are a cloth of its own thickness with a band, a seam and a hem. No
pixel of the picture is in the file, no model was bought and no service made
one — the rule of `docs/v5/05-body.md` holds.

The file is smaller than before (580 KB for 706 KB) with twice the accuracy
where the form bends. One command builds it byte for byte
(`tools/body/forma/digest.json`), and 79 points on the body are held against
the group they belong to.

- **The light is a studio's**: one wide key light, a fill, two edges, and
  what a hollow swallows is baked into the points. The body carries no
  texture; band and seams are drawn from distances and stay sharp at every
  zoom.
- **The ground is the stage's**: a shadow under each sole and a violet
  light, never a disc of another colour.
- **A tap is as quick as before**: the finger's ray is asked of packets of
  64 triangles (`surface.ts`) and gives what the full search gives.

**Not checked.** Warmth and frame rate on the owner's iPhone.

## D258 — The preview can be one private page

**Asked.** «Nichts auf Main», and a preview the owner can check himself. The
address he uses is deployed from the `main` of another repository.

**Decision.** `tools/preview-page.mjs` turns a preview build into a page that
needs no server of its own: on a phone it is the app, on a computer the app
in the size of a phone. It takes the service worker and the manifest out,
which such a page cannot use. The data stays in the browser that opens it,
in a database of its own (`momentum-gym-v9`), and nothing of any other
preview is read or changed.

The check data now brings two weeks of Food (`core/backup/checkFood.ts`), so
that the other half of the app is not empty beside a full one — in a preview
build and in no other, as D248 has it.

On this page alone the introduction's first page has a second way on, «Mit
Beispieldaten ansehen» (`PreviewStart`): one tap, and every screen has
something to show. It asks nothing, because a device before its introduction
holds nothing to lose. Every other build has the introduction as it was.

**What it cannot be is the app one trains with.** Safari keeps what a framed
page stores only until it is closed (partitioned and ephemeral, WebKit's
tracking prevention): the page is for looking, and says so where it is handed
over.

## D259 — A colour says what training did: green early, red for a loss and for neglect

**Asked.** The owner: rework when something is green and when it is red. Who
goes to the gym and improves should see green on the body; who trains badly
or neglects a muscle should rather see red.

**Found.** The rule before (D221: the median of the last three sessions
against the median of the three before) said nothing for a new exercise until
its fourth session, let one bad evening colour a muscle for days, read more
weight with fewer repetitions as a loss, and let every neglected muscle fade
into the same grey as one nobody ever trained. Over 988 simulated days it
gave 116 wrong and 218 missed readings.

**Decision.** Everything is still derived on every load; no stored row
changed. `core/gym/trend.ts` and `core/gym/state.ts` stay the one place.
*The comparison and the limit of a fall were refined the same night: D274, D278.*

- **Compared are the best of the last two sessions and the level before
  them** — the second best of up to four; of two their mean, of one that one.
  One weak evening colours nothing, two in a row do. The same simulation:
  10 wrong, 0 missed.
- **More on the bar counts.** A load heavier than in each of the four
  sessions before, with at least two thirds of the repetitions, is worth its
  step — at most +3,0 % — for that session and the three after. Only the
  typed load counts, never the bodyweight; for an assistance, less help is
  more.
- **Green begins at +1,8 %, a fall at −2,1 %**, both on the figure that is
  shown: one small plate on 140 kg is +1,8 %.
- **A rise is said from the second session**, everything else from the
  fourth. Early progress is seen at once, and nobody is told off on thin
  data.
- **Neglect is a state of its own, «überfällig»**: from 15 counted days
  without training, for a group with at least three training days, orange
  first and fully red on day 28. A training day ends it at once; no day of a
  pause counts. A group with fewer training days is «nicht trainiert» and
  neutral.
- **Only a rise fades**, between day 11 and 14. A fall keeps its colour and
  passes into «überfällig».
- **A long break begins again**: after more than 21 days without an exercise
  and more than 2 % weaker, its comparison starts as «neu».
- **A changed order no longer stops the trend for good.** Each exercise has
  four series — done fresh, after one to four sets, after five and more,
  mixed — and the latest session's series speaks. `capturedDayV1` is still
  stored and no longer read.
- **A Sixpack-Workout counts as a training day of the core.**

**On the body** green means «stronger» and nothing else. «hält», «neu», head,
hands and feet are the figure's own porcelain; what nobody trains is the same
surface a shade duller; a loss and a neglect run from amber to coral red with
their size (`BODY_MIX`, `features/body/tokens.ts`). Nothing glows around a
muscle any more — the shimmer of D225 is gone, and a frame is always twelve
draw calls. While nobody has trained, the whole figure is one porcelain.
Reads elsewhere: the state ink of a loss is one red (`--state-down-ink`),
`--danger-*` stays for deleting, and the chest's own colour moved from coral
to plum, so that no muscle's mark can be taken for red.

**Said where one looks.** Home's card holds the three largest changes and the
group that waits longest; under the large figure stands «2 überfällig». The
sentence under «Alle Muskelgruppen» names the real limits. The detail of an
overdue group says since when it waits and offers «Training starten».

**Consequence to know.** Past percentages and colours read differently after
the update, because they are derived anew.

**Replaces** the comparison, the band and the fading of D221, the four tones
of D225, the five states of K3, and points 4 to 6 of
`docs/v8/01-krafttrend.md`.

## D260 — Small rules of the interface that now hold everywhere

- **The dock is solid white.** At 94 % the rows beneath shone through its
  words.
- **One segment control** (`components/Segmented`): a white choice on a grey
  track, the same in a sheet, in a chart, in the settings and in Food.
- **A main button that waits is grey**, not a pale violet that looks as if it
  could be tapped. It stays tappable and says what is missing.
- **A long sheet runs to the edge of the display**; its last row ends above
  the home indicator and is not cut off by an empty band.
- **The macros have three colours of their own** — protein blue,
  carbohydrates amber, fat magenta (`--macro-*`, on the stage
  `--stage-macro-*`) — for marks and never for text, always beside the name.

## D261 — The plan whose turn it is stands first

**Asked.** Ready-made plans, simple own ones, simple handling.

**Decision.**

- **Who trains by a rotation sees what comes next**: the plan whose turn it
  is stands first and says «Als Nächstes dran», read from the workouts of the
  last three weeks (`duePlanId`). Nothing of it is stored and nothing is
  chosen for the user.
- **A card has one button, and it starts the plan.** The card itself opens
  it; copying stands on the plan's own screen.
- **Ten templates in three splits** — push/pull/legs, upper/lower, full
  body — each with its exercises to look at before it is taken over. What is
  in them is this app's choice, no copy of another's.
- **A new plan begins with the search** and names itself after what is in it
  until it is given a name. A free workout opens its search once by itself.
- **The settings are four groups**: Du, Training, Daten, App. «Tagesziele»
  leads to Food's goals, and one Back leads home again.
- The Sixpack-Workout stands after the plans, and its rating opens without a
  value.

## D262 — Food's day says what was eaten

**Asked.** Colours for the macros, a nicer way to enter, a more careful look.

**Decision.** The ring is the day's energy against its target, split by the
energy of protein, carbohydrates and fat; what these three do not explain
stays white. Beneath it stands each macro with its name, its grams and a bar
in its colour. A meal says what was eaten and its energy. An empty meal
offers the same meal of the latest of the last seven days — «Wie gestern»,
«Wie Freitag» — with one tap and an undo. The middle of the dock is
«Eintragen» and opens the search for the meal of the hour. Vitamins, own
meals, goals and the weeks stand in one card beneath the meals. The weekly
history is a page of its own and says how a day is confirmed before there is
anything to show.

A value that is missing is still never a zero: «≥» before a sum and «7 von 10
Zutaten» where something is unknown.

## D263 — A food is entered by its portion

**Decision.** The page of a food opens on an amount one recognises: the last
one, otherwise a common portion («ca. 1 Banane», «2 dl»), large between minus
and plus, with up to four amounts to tap (`core/food/measures.ts`). Energy and
macros follow at once. The meal is one of four buttons, and the button at the
foot says what it does: «Zum Frühstück · 108 kcal». A second tap on it within
350 ms is the same tap.

- **The weights of a portion are estimates**, marked «ca.», and a brand's
  product gets none: only its own label says what one of it weighs.
- **An own food** has its fields in the order of a package and says beside
  the field what is missing. What was typed stands again after Back, there
  and in the editor of a meal (`sheetDraft`).
- **An own meal** is a card with a pencil and a plus. Its editor takes several
  ingredients in a row and shows what a portion holds; deleting happens at
  once, with «Rückgängig».
- **The scanner** judges a number once it is left and not while it is typed,
  offers «Nochmals scannen» after every stop, and leads from an unknown code
  to an own food in one tap.

## D264 — The Hall of Fame is a showroom for iron

**Asked.** The PR log should feel like a hall of fame without gold and
glitter: the best single reps on show, a design of its own, better handling.

**Decision.** `docs/v5/03-pr.md` says the whole of it. The room is graphite,
steel and off-white, and **what is on show is the implement itself, loaded as
it was lifted** — bar, plates in the colours lifters know, dumbbell, kettlebell,
stack — drawn from the record's own weight (`features/pr/iron/`). Beneath it
stand the exercise, the weight very large, the day and what it was more than
the record before. The pieces follow the finger; «Sammlung» shows all of them.

An attempt is entered with one button at the thumb: the record stands grey in
the field, plus and minus move by real plates, the bar loads along, and
«Geschafft» or «Nicht geschafft» stores it with one tap and an undo. A new
record is answered by the three white lights of a competition.

**An exception to D251 that belongs to this room**: «Geschafft» also stores
the grey weight nobody typed over, because it is the one number on the screen
and the bar beside it is loaded with it. A set of a workout is still stored
only as typed or tapped.

**Unchanged**: what counts as a PR (D255). **New**: the colours `--pr-*` and
`--iron-*`, which only this room may read.

## D265 — What the user says about himself: four questions, one suggestion, one page

**Asked.** The owner: entering one's own data — weight, age and so on — looks
unprofessional and cheap. It should get a quality upgrade.

**Found.** One form with eight small fields under «Berechnen», a technical
sentence about PAL beneath it, errors only at the end — and everything typed
was gone once the page was left, because `docs/v5` kept it volatile.

**Decision.**

- **Without a goal, «Ziele» asks four things, one a page**: the aim, the
  person, everyday life, the weight. Large answers to tap, a year, and for
  height and weight a figure between minus and plus over **a ruler that
  follows the finger** (`components/RulerField`, `WeightRuler`). Nothing is
  chosen for the user (D197); the button that waits says what is missing.
- **Then one suggestion**: the number, its split in the macro colours, how far
  it lies from the estimated need, and each answer one tap away. «Als Ziel
  übernehmen» stores it with «Rückgängig»; «Von Hand eingeben» is offered from
  the first page on.
- **The goals are one page** without tabs: energy, three amounts, a line that
  says whether they add up, and «Kohlenhydrate anpassen», which fills the rest
  only when it is tapped.
- **The answers are kept** in `settings.body` — optional as a whole and in
  every field, checked when a backup comes in, written only together with a
  goal. This reverses `docs/v5/STATUS.md` («Angaben zur Person bleiben
  flüchtig»): working a goal out again must not mean typing everything again.
  The weight is not in it, nor any result: the weight in force is the last
  weight entry, and need and target are derived. Schema and backup version
  stay; a file without the field is as valid as before.
- **A goal never changes by itself.** Where the weight has moved by 2 kg since,
  the page says so.
- **The bodyweight sheet** rests in grey on the last weight and stores nothing
  until it is moved or typed. A weight more than 10 % off is asked about once;
  entries of the last seven days can be corrected and removed, with an undo;
  the line has its scale and its days.

The formula and its limits (`core/food/nutrition.ts`) are unchanged. Need and
target are shown in steps of ten kilocalories: the estimate is no finer.

## D266 — The workout: a set in two taps, and a page that says what comes next

**Asked.** The owner: tracking the Gym should be very easy, fast and flexible.

**Found.** A set exactly like last time's took a tap into a field, two numbers
on the keypad and a tap on the check — although last time's numbers stood grey
in the row. The bar offered «Übung hinzufügen» at every moment and never the
exercise that comes next. The other exercises were sorted by their place, so a
skipped one stood under «Davor» and looked finished. Without a last time the
row had to be asked for after every set.

**Decision.**

- **Pills under the open row fill it**: «Wie zuletzt» (or «Wie Satz 2» where
  the grey numbers are this workout's own), «+1 Wdh.», «+2,5 kg» — «+5 lb» in
  pounds, «+5 Sek.» for a hold, and no step in load for a machine's help, since
  more help is no progress. A pill opens no keypad and **stores nothing**; the
  check does. D251 stays otherwise: a field is never filled *by itself*, the
  load is last time's to the gram, and what was typed by hand is not touched by
  «Wie zuletzt».
- **A row a pill filled waits for its check.** D237 stores a row that is left
  because it was typed; a pill may be tapped before the set as easily as after
  it. So the first tap that leads away is held once — «Satz 2 ist noch nicht
  bestätigt.» — and the next goes through, with the values still in the row.
- **The bar leads on**: «Weiter: Latzug», at the end «Training beenden», with
  «Übung hinzufügen» as the round button beside it. It is violet once the
  exercise on the stage is done and tinted before: the loudest button must not
  say "end" while a set is open.
- **The lists follow the state, not the place**: «Als Nächstes» holds whatever
  still has an open row, skipped or begun, with what comes in it («3 Sätze ·
  zuletzt 55 kg × 9»); «Erledigt» the rest. The header counts what is done.
- **«Übung tauschen»**: two taps to another exercise for the same muscle, in
  this workout only, with «Rückgängig». An exercise that has a set keeps it and
  stays; the other comes directly after it, as every added one does now.
- **Without a last time the row stands open for three sets.**
- **«Zuletzt»** says one load once («52,5 kg × 11, 10, 10») and opens how the
  exercise has gone, as a layer over the workout.
- **The display stays on** while a workout is open, where the browser can.
- On the stage the distribution is white in three strengths, with its per cent:
  the muscles' colours reach 1.1 to 1.3:1 on the violet.
- «+1» beside a set better than last time's is a small mark that can be read,
  not green text of 11px.

## D267 — The search understands what was meant

**Asked.** The owner: the search could be more intelligent («Ei» no longer
begins with «Eierlikör», «aber man könnte den Bogen noch weiter spannen»), and
finding a food should be simpler.

**Found.** Of 836 everyday queries 266 found nothing: «Brötchen», «Sahne»,
«Hörnli», «Anke», «Brokkoli». «Cola» gave rocket, «ba» balsamic vinegar.
«2 Eier», «200 g Reis» and «Zopf mit Butter» found nothing at all, and neither
did any typing error. After every food the app went back to the day.

**Decision.** One function answers, `find()` in `core/food/catalogue.ts`, and
its first row is what the plus enters.

- **Exactness is the ladder** (`search.ts`): the name itself, its first word,
  a synonym, a beginning, an ending, a word further back. How everyday a food
  is (`everyday.ts`) decides only within a step. Three letters are enough for
  the common ones.
- **What people say stands in tables** (`words.ts`), Swiss, German, Austrian
  and English. Only the same food under another name is translated without a
  word.
- **What is merely close says so**: «Ähnlich zu ‹Skyr›», «Meintest du
  Broccoli?», and a brand the database does not have finds nothing that would
  pass for it. A silent substitute would be a wrong entry.
- **An amount is understood** (`amount.ts`): «2 Eier», «200 g Reis», «1 EL
  Olivenöl», «½ Avocado» — and is what the plus enters. Without one it is the
  food's portion (D263).
- **Something put together** («Zopf mit Butter», «Spaghetti Bolognese») shows
  each part with a plus of its own.
- **A name is printed in two sizes** (`names.ts`): the food large, how it was
  prepared small beneath it — in the search and in every other list of foods.
- **The search stays open** until «Fertig», with the meal at its foot; before
  the first letter it shows what this meal usually holds (`habits.ts`). It
  opens with these lists and without the keyboard: what one eats often is one
  tap away.
- **A plus becomes a check at once** (`Plus.tsx`), so a double tap enters a
  food once, and the message says what, how much and into which meal.
- **Online** is one tap beneath the rows — above them where they are only
  close — and sends the words alone, without the amount.

**Held by** `queries.json`: what people type and what has to stand first,
among it lists that were written down before they were first run. A wrong
order there is a red test.

## D268 — Home and the muscle views say at a glance what rises, falls and waits

**Asked.** The owner: the progress should be visible on the body, everything
should look more valuable, and handling should be simple.

**Found.** «Stärkster» named one group; how many fell or had waited for weeks
stood nowhere on the stage. A streak of nought, a dash as «Leistungstrend» and
«42 Tage» over «überfällig» — read as 42 days late — said less than nothing.
The chart of a group and the chart of an exercise were two drawings with two
scales of time, both in steps, and each repeated at its end the figure that
stood at its head.

**Decision.**

- **«Muskeln» replaces «Stärkster»** on Home's stage: how many groups rise,
  fall and are overdue, each with a dot in the tone the body wears, and the way
  to all ten. It is the legend of the body beside it.
- **The card holds four answers**: the strongest rise, the strongest fall, the
  group that waits longest, and the next largest change.
- **What is not there yet is not a nought.** Until something has been compared
  the stage says «Noch keine Farbe»; the streak appears with the first week
  that was held.
- **An overdue group says «überfällig»**, and beneath its name since when it
  was not trained. A row's small line has a zero line, so a fall hangs from it.
- **One chart for a muscle and for an exercise** (`TrendChart`): the same
  scale, a time that runs evenly, the first and the last day beneath, the end
  point in the state's colour and **no second figure** beside it — the head
  carries it. The line is a smooth curve that never goes beyond the values it
  joins (`smoothPath.ts`, monotone): it invents no peak and no dip.
- **The range stands above the two charts it governs.** The exercise detail is
  one card — figure, what it compares, line, «Zuletzt», «Rekord» — and its
  order, its correction and its explanation lie behind «Wie wird verglichen?».
- **A sentence that needs no second one**: a pause says «Solange wird kein
  Muskel überfällig.»

**Replaces** the figure at the end of a chart (D228), the chart with one place
per session (D175 stays for what the line means), and «Stärkster» on Home
(D227).

## D269 — The workout ends on what was better

**Asked.** The owner: when he trains and gets better, he wants to see it.

**Found.** The closing screen said a duration, a number of sets and the
records; the rest of the page was empty. Whoever added a repetition to every
exercise and set no record read nothing about it.

**Decision** (`core/gym/marks.ts`, `againstLast`; `WorkoutDone.tsx`).

- **One line an exercise, «Heute gegen letztes Mal»**: a record, the step
  («+1 Wdh.», «+2,5 kg»), «gleich», «weniger» or «erstes Mal». The stage counts
  them: «Besser als zuletzt 3 / 4».
- **Better is what the trend calls better** (D259): the higher score, or more
  on the bar with at least two thirds of the repetitions.
- **In the workout a better set carries the same mark in green**, and the
  muscle in the window turns green with it. A record keeps its frame and its
  pulse.
- **The way back stays open**: the arrow and Back lead into the workout again,
  and the next set opens it again.
- Everything on it is derived from the sets when it is shown; nothing is
  stored.

## D270 — Food looks back over seven days

**Found.** «Wochenverlauf» was an almost empty page behind a switch: without
confirming whole days for weeks there was nothing to see, and nowhere could one
read how the last days went.

**Decision.** The page opens on the last seven days (`core/food/days.ts`,
`SevenDays.tsx`): a column a day, made of the energy of its three macros, the
goal that was in force on that day as a dashed line across it, and above it the
average a day with its macros against their goals. A tap on a column shows that
day's figures, and «Tag öffnen» leads to it; the arrows go back by seven days.

- **An average is made of days that hold something**, and it says of how many.
  An empty day has no column and is no nought; today is still running and waits
  until tomorrow.
- **Nothing here judges.** No colour says good or bad, and no day is a failure.
- The comparison with the weight (V8) stands beneath as what it is: optional,
  for whoever confirms whole days.

## D271 — The search for an exercise understands what is said in a gym

**Found.** 250 things people type for an exercise were written down before the
search was touched (`core/gym/searchWords.ts`). 116 of them found nothing —
«kniebeugen», «latziehen», «trizepsdrücken», «facepull», «hammercurl», «rdl»,
«lunges», «bankdrüken» — and with a phone's keyboard open two hits and a half
were in sight, while the button that adds what was marked stood behind the
keys.

**Decision** (`core/gym/search.ts`; it is used by the plan, the workout and the
Hall of Fame).

- **Another form is the same word** — «Kniebeugen», "squats", «Wadenheber» —,
  and so is a word written together or apart: «facepull», «bank drücken»,
  «Kurzhantelbankdrücken».
- **An exercise is found by the other names it has** (`EXERCISE_WORDS`), in
  both languages on either screen, and the row says which one: «Pushdown Seil ·
  Trizepsdrücken». A name stands there because it is the same exercise under
  another name, never because it is alike.
- **What is only close says so.** Only where nothing was found, a typing error
  is read as the word it is nearest to, and a word that fits no exercise beside
  the others is left out («Klimmzug eng» finds the Klimmzüge). The heading then
  reads «Ähnliche Übungen», and «Eigene Übung» takes over what was typed.
- **An exercise that is not here is not taken for its neighbour.** «Adduktoren»
  are one letter from the Abduktoren and find nothing.
- **What was trained lately stands before what was not** — after what the query
  names.
- **On a phone's keyboard the room is the list's**: the filters step aside while
  a name is typed and none is set, the sheet ends above the keys, and its button
  stands on them once something is marked.

**Replaces** the alphabetical order within every tier (D171), and the words of
the search kept once per screen language (D189).

## D272 — What a first round of fresh eyes corrected

Three people walked the app with the task to use it, not to read it: the Hall
of Fame, the plans and the first day; the rule of the colours; a month of data
carried over from the build the owner uses.

- **The plan whose turn it is** (D261) lets go of plans nobody goes round with:
  one never started, or tried once, is not «dran» any more once another was
  started twice since. A plan never started comes after the one done last, and
  then round again (`core/gym/duePlan.ts`).
- **An attempt carries the unit it was typed in** (`weightUnit`, as a set does,
  D232), and the unit beside the number is a button: whoever lifts in pounds on
  one machine need not change the app's setting.
- **«+5 kg» of a record is measured against the last record of an earlier
  day.** Two records in one evening are one gain (`brokenRecord`).
- **The introduction promises what the app does.** Its last page said the body
  shows from the first workout where one gets stronger; there is nothing to
  compare before the second. It says so now. And Back walks its pages instead of
  leaving the app.
- **A backup says what is in it and nothing else**: what it does not hold is not
  counted out as nought (`backupContents`).
- **A lost connection to the database is opened again.** iOS closes it for an
  app in the background; until now every write after that was refused until the
  app was loaded anew (`storage/db.ts`).
- **A template says for how many days a week it is meant.**
- **A forgotten Sixpack-Workout can be entered**, corrected and taken back for
  one of the last seven days: it counts as training of its day (V8), so
  «Letzte 7 Tage» offers it, marks the day, and storage asks it the same write
  rule as a set (`services/sixPackService.ts`).

Checked and left as it was: a backup of the build in use, written there and read
here — 286 rows in thirteen stores the same, and 31 days of Food with every
figure the same.

## D273 — The closing's body shows this workout, Home's shows the trend

**The case.** A Pull day in which all four exercises went better than last time
closed on «Besser als zuletzt 4 / 4» — beside a body all grey: it stood in the
colours of the trend, and the back's trend held. The one moment in which the
owner looks at what he has just done was the one in which the body said nothing.

**Decision** (`features/workout/WorkoutDone.tsx`, `gainTone` in
`features/body/tokens.ts`, `gained` in `loadWorkoutSummary`).

- **A group is green where one of its exercises went better than last time**, a
  record among them: all of the green where the exercise is chiefly the group's
  own (half of it or more), a lighter one where the group helped (from a fifth,
  K2). It is what the rows beneath say, on the body.
- **What was trained beside is plain, and nothing is ever red here**: one weak
  evening is no finding (D259).
- **The body stands from the side where something was better**, and where nothing
  was, from the side with more of the day's sets (D241).
- **The two lines on how the groups stand are headed «Trend».** A good evening is
  no rise yet, so «Rücken hält» can stand beside a green back — and now says of
  what.

Nothing of it is stored, and nothing that rates reads it.

**Replaces** the body in the tones of the states on the closing (D238, D269).
Home, the rows and the detail are unchanged.

## D274 — Green the same evening or step by step, red only after a whole week

**Asked.** The owner: rework once more when something is green and when it is
red, question it critically, and change it only where one can stand behind it.

**Found.** The rule of D259 was set against 40 simulated lifters and a coach's
verdict for each of their days. It was wrong or silent on 18 % of the days, and
an ordinary person would have noticed where: a planned light week was red, a
heavy, a light and a medium day a week were red on four days of ten, the same
pull-ups turned red while the user lost weight, a single set on a short evening
turned a muscle green, and whoever added a repetition a week (8 to 12, then more
weight) missed the green on four days of ten.

**Decision.** Everything is still derived on every load; no stored row changed.
`core/gym/trend.ts` stays the one place, its numbers are in `GYM_TREND`.

- **Red needs a whole week.** Today's side is the best of the last two sessions,
  and of all of the last seven days as soon as twice as many stand before them.
  It is set against the second best of those before, four at least.
- **What no evening shows, the weeks do** (`climbWorth`): the last three weeks
  against the three before, each without its weakest third, from four sessions a
  side. It only ever says a rise, and none in a week that falls.
- **Like is compared with like** (`beside`): over as many sets as both days
  have, at the later day's bodyweight, and a heavy set of few repetitions says
  nothing against a light one of many.
- **A fall begins at −2,6 %** instead of −2,1 %: a repetition less in every set
  of ten is −2,5 %, the form of a day. A rise still begins at +1,8 %.
- Unchanged: more weight as progress, a rise from the second session, the new
  start after three weeks away, the four series, neglect and pauses.

*What counts as a week, and which sets are alike, was settled last: D278.*

**Consequence.** Errors fall from 18,2 to 12,3 % of the days, colour changes from
5,3 to 3,8 in ten weeks. Of forty people over half a year, who gets stronger is
green on 82 instead of 53 % of the evenings; who stays level is red on 0,3
instead of 6,3 %; who loses 1 % a week is red on 40 instead of 22 %
(`trainingStories.test.ts`). A true step of 6 % is green the same evening as
before. The price: a step of 2,5 % shows less often the same evening at two or
three sessions a week and more often a week later, and green stays about three
weeks after progress stops. A plateau looks green as often as before.

**Said where one looks.** The caption is «Letzte Einheiten gegen die davor»; how
many they are depends on how often one trains, so no number is named. The
sentence under «Alle Muskelgruppen» says the evening, the weeks and the whole
week, and «Wie wird verglichen?» names the first and the last day compared.

**What each part buys**, taken out of the finished rule, in points of those
18,2: the whole week 2,3, the three weeks 1,5, red from −2,6 % 0,7. Equal sets,
the bodyweight and heavy against light buy little in the sum and stay, because
each removes an error one would see at once: after a change from fives to
twelves a wrong red on 12 % of the days became none, and for whoever does
pull-ups while losing weight it fell from 22 to 3 %.

**Tried and left out.** Three sessions against six, the week checked only before
red, one median over four to five weeks, a later green, and for the three weeks a
plain mean, the better half and the middle session: each made a plateau greener,
a light week red, or one lucky evening last for weeks.

**Replaces** the comparison and the limit of a fall in D259.

## D275 — What a second round of fresh eyes corrected

Four more people walked the finished state: the workout from the first tap to
its closing, Food from the search to the goals, the first four weeks of someone
new, and the look of every screen beside every other. What they found and what
became of it is in [`docs/v9/NOTIZEN.md`](v9/NOTIZEN.md), section 8; the rules
that came of it are these.

**The workout.**

- **A set and the workout it begins are one write**, and so are the last set and
  the workout that goes with it, and both undos (`addSet` with `begins`,
  `takeAway`, `bringBack` in `gymService.ts`). They were two: closed in between,
  the app left a workout without a set, which nobody saw and the week counted.
  It carries out D128 instead of trusting that nothing comes between.
- **The open row comes into sight as it opens**, with its pills and clear of the
  bar (`OpenSetRow`, `scroll-margin`). From the fourth set on it had slid beneath
  it. The focus is not moved: leaving a row stores it (D237).
- **The check of a row with something missing puts the caret into that field**,
  inside the tap itself. The sentence that says so stood behind the keyboard.
- **The closing promises what the week still has days for** — on a Sunday
  evening «Am Montag beginnt eine neue Woche.» — and a streak «beginnt» in its
  first held week and «läuft weiter» from the second. «Besser als zuletzt» is
  left out where nothing was: the rows beneath say how it went.

**Food.**

- **«Alles zusammen» enters a dish with one tap** (`Together.tsx`): up to five
  foods, only where every part is what was typed or its corrected spelling, every
  amount is known and no food comes twice. It says what it enters and how much.
- **A food eaten before stands first only where it is what the word means.**
  Milk chocolate, once eaten, was the first row for «Milch», and the plus entered
  it.
- **A word written to its end is never read as half typed**, and a compound of
  which only a part was found says so («Treffer für …»): «Linsencurry» gave plain
  lentils in silence.
- **An amount is said the way people say it**: «2 Eier zum Frühstück», «3 dl», and
  both in the meal, «2 Eier · 110 g». What was weighed stays grams.
- **Two taps within 350 ms at the foot of a page are one tap** (`useFootTap.ts`):
  the second one met the next page's button.

**The first weeks.** An empty state speaks of an exercise done a second time and
then of a clear step, never of a number of sessions: in a split the first round
is three workouts, and each group has one. A plan never started says what it
trains. After a long break the last workout's day stands under the dash of
«Leistungstrend».

**The look.** A sheet leaves the way it came: what fades is a picture of it, the
sheet itself is gone at once. A screen one comes back to begins with what it
showed last and is refreshed as the answer arrives (`useLoadable`, `keep`; in
memory, forgotten with the drafts). Switches, heads and rows look the same in
both areas. A list runs softly beneath a sheet's foot. **The body is never grey
first**: the still that stands in for it carries the states (`litStill`), and the
first picture of the canvas begins with them (`seen` in `useMuscleHighlight`).
Before, every opening of Home said for a moment that nothing had changed.

**For whoever uses no eyes or no finger.** On Home the title and Gym/Food come
before the body in the document, a word chosen by keyboard keeps the focus when
the area changes, and Food's search says how many hits there are.

**Two rules for the work itself.** An effect never returns what a scroll method
returns: newer browsers return a promise there, React calls it as a clean-up, and
the whole app went blank — found in a walk, in no commit. And a check that counts
what a page shows waits for it and asks for more than nought: one had compared
nothing with nothing, and passed.

**Left open, for the owner.** The introduction does not mention Food (its words
are his, D216). The iPhone's text size changes nothing in the app: every size is
fixed, and to follow it is a piece of work on every screen. After a set stored by
keyboard the focus falls back to the top: the obvious place, the next field, would
open a phone's keyboard after every set. «Tee mit Milch» proposes a glass of milk.
A workout left without a set by an older build still counts as a training day.
Targets typed by hand and left with Back are not kept: a page that shows what is
in force must not show what is not.

## D276 — What a code review of the whole of V9 corrected

Five readers read every changed line, each proved what they found by running it,
and others then tried to refute it. What came of it, beside faults that were
simply repaired (`docs/v9/NOTIZEN.md`, section 8):

- **More weight on the bar is compared over as many sets as both days have**,
  the heaviest of each (`bars`, `raiseWorth`). It compared the mean of the day:
  whoever left out a lighter first set, or looked at Home after the first heavy
  one, read «+3,0 %, mehr Gewicht» on a weaker evening. D274 had named that very
  case as solved; it was, for the value, and not for the raise. The simulation
  behind D274 says the same as before in every figure.
- **An exercise that begins anew draws no line.** The rise of before the break
  stood under the word «neu».
- **A double tap is one tap in the whole app** (`app/useDoubleTap.ts`; until now
  only in Food). On «Training starten» it began a free workout past the choice
  that had just opened, on «Weiter» it opened the search, in the Hall of Fame it
  stored an attempt nobody made. The check of a set is among them, which answers
  question 49: a second tap within 350 ms no longer takes the set away. To take
  that back, remove `workout-set__check` from `GIVES_WAY`.
- **An amount goes with its own food, or with none.** «Poulet 200g Reis 100g»
  gave the rice everything and «20 % Quark» was five kilograms. A line is cut at
  its amounts; a dish is counted, or its weight shared out in the usual
  proportion of its parts; what something is made of («Rührei mit 3 Eiern») is
  never entered beside it (`madeOf`); and where nothing is certain, «Alles
  zusammen» is not offered.
- **A plan is read and written in one step, and only what changed**
  (`updateTrainingPlan`). A name typed and a «Rückgängig» tapped in the same
  moment both stand; the later write had put the older name back.
- **«Rückgängig» takes the amount back as well.** A slip of 1200 g was gone from
  the day and still the food's last amount, one tap from being entered again.
- **Another comparison for the vitamins is no new goal** (`targetsSince`): the
  trend of the weeks and «Seit deinem Ziel» had begun anew with it.
- **What is written over a workout is read there too.** The workout holds back
  the signal of the store, so a correction under «Wie wird verglichen?» and a
  bodyweight taken away now tell it themselves.

## D277 — The search claims nothing in silence, and an amount is one somebody eats

A last check typed some two thousand inputs written down before anyone looked at
the tables. A typing error was in good shape; what was wrong was wrong quietly.
«200 g Butternut» booked 200 g of butter, «Weisser Spritzer» rice, «Lassi» a
fondue, and «Porridge mit Zimt» a hundred grams of cinnamon.

- **What is only close says so, or finds nothing.** A brand, a wine, a beer or a
  dish the database does not have has a neighbour in `closeFoods` and stands
  under «Ähnlich zu …». Where every neighbour would be wrong the list is empty,
  and so is the answer: a Mohrenkopf is no carrot.
- **Four letters left over are said.** «Butternut» begins like «Butter» and
  «Riesling» like «Reis»: whoever is found that way stands under «Treffer für …»
  (`before` in `single`), and two or three letters more are still a word on its way.
- **A word is found where a word begins or ends**, never in the middle of one:
  no «Lassi» in «klassisch», no «Mate» in «Tomate» (`inside`, `search.ts`).
- **Two foods made of one are one.** «Appenzeller Käse» is no Appenzeller beside a
  Gruyère, «Zopf Brot» and «Lachs Fisch» neither: the kind beside one of its own
  is left out (`sorts`, `essential`).
- **Every everyday food has a portion**, 283 more than before (`measures.ts`), the
  spices a pinch or a teaspoon. The weights are kitchen values, said with «ca.».
- **A piece is a piece.** «1 Stück Pizza» is a slice and not the whole, «6 Ravioli»
  are six and «1 Pommes» is a portion (`countedAs`). Ten cherry tomatoes are no
  ten tomatoes: where the food found is the big one, the small kind has a weight
  of its own (`small`, `catalogue.ts`). Half a chicken is half of a roast one.
- **Beside something else an amount is another one** (`company`): the milk in a
  coffee is 30 g and no glass, the pesto on a plate of pasta 45 g. An amount that
  was typed goes before it, and so does a last amount under 100 g; the glass one
  had with the cereal is no measure for a coffee, the one case that bends D263.
  This answers what D275 had left open for «Tee mit Milch».
- **«Alles zusammen» stands only where every amount is known** (`isKnownPortion`).
  The 100 g that stand in for an unknown portion are none.
- **More ways to say an amount**: «Cola 0.5», «2xApfel», «Eier (2)», «~200 g»,
  «1 Paar Wienerli», «3 Würfeli Schoggi», «1 Schuss Milch», «ein paar Mandeln».

**Checked by two who had not built it**: one proved six faults on the real page
and wrote a test for each, the other tried to refute them, confirmed all six and
found three more in the first repair («250 Cherrytomaten» were 3750 g).
`queries.json` holds 1971 inputs now, 59 of them with the grams the plus enters.

## D278 — A colour compares what is alike: whole weeks, heavy sets, days that were trained

Before the code was handed over, one who had not written the rule set ordinary
ways of training against it, each told from the sets on a device to the colour of
the body, and proved six of them wrong. What was changed was first measured on
two hundred simulated people over half a year, beside what else could be done.

- **A week reaches back to a session seven days old or more** (`todaysSide`).
  Counted up to seven days exactly, a light week was forgiven on Monday and
  Thursday and red on Monday and Friday. Where three evenings of ten fall a day
  later, light weeks are red on 5 instead of 26 % of them (two sessions a week).
- **Days are compared over their heavy sets**, from four fifths of the day's
  heaviest load (`HEAVY_FROM`, `exerciseDayValue`). Whoever does one hard set after
  a ramp nobody marked was held against his warm-ups: at a percent more a week he
  is green on 91 instead of 33 % of the evenings. The day's value stays the mean of
  its best three (K1), and nothing is taken for a warm-up (D151): a lighter set is
  only no measure for a heavy one.
- **A day is read twice, and the calmer reading counts** (`beside`): over the heavy
  sets, and over all of its best three. Where one set alone is heavy, a repetition
  more or less on it is three percent by itself. One heavy set and two lighter ones
  after it, on one level for half a year, was green on 32 and amber on 20 of 100
  evenings by the first reading alone, and is neutral on 97 by both. Only where the
  weight on the bar went the same way do the heavy sets speak alone: five kilograms
  more are a step, whatever was done behind them, and five less are none.
- **One limit for what is alike**: a heavier set with less than three quarters of
  the repetitions (`ALIKE_REPS`; it was two thirds, and only against the later
  day). Eights and twelves were held against each other, and a new block of twelves
  was red for two weeks. Now it says nothing **for** the day either: a heavy
  evening of fours among evenings of ten had been green while nothing changed.
  Only the evening is read that way. The weeks go on comparing them, or a plan that
  goes from tens to fives would never be green.
- **The seconds of a hold stand beside a hundred** (`HOLD_BESIDE_SECONDS`), as
  repetitions stand beside the thirty of the score: thirty of them take about that
  long. Read alone, five seconds of a plank were eight percent, and who held it as
  long as it goes was green, amber and red in turn. It is the second constant of
  its kind (D150) and, like the first, sets the user's own sets beside one another
  and nobody else's. Score, record and every printed second stay what they are
  (D231).
- **Training that leaves nothing to compare is training** (`OtherTraining`). A back
  trained twice a week with pull-ups was «überfällig» as long as no bodyweight had
  been typed. Such days, and those of a Sixpack-Workout, are training days of their
  groups like any other: they end a neglect, and an exercise not done for more than
  21 days rests beside them (D224) instead of lending an old green to a muscle
  trained in another way. The sheet says that a bodyweight is missing.

**Left as it is.** In the first two or three weeks of a plan with a heavy, a light
and a medium day of the same repetitions the colour can jump once: there is
nothing yet to tell a light Wednesday from a weaker one. The rules that prevent it
made plans in waves miss their green on a third of the evenings, for good.

## D279 — How a set is left on a real phone

A last reader played the workout with the focus really in its field, as a phone
does it, and proved six ways to store the wrong set or lose one. A second one tried
to refute them, confirmed all six and found a seventh (`leavingARow.test.tsx`).
Safari's part is what its rules say and not what was seen: no Safari ran here.

- **Safari hands the focus of a tapped button to the nearest thing around it that
  takes one**, which is the workout itself. The row read that as having been left
  for something else: a tap on «+1 Wdh.» or on «lb» stored it before the tap had
  done its work, 135 pounds as 135 kilograms. An element around the row names
  nothing; the finger does (`pressOrigin`), as where the focus goes nowhere.
- **A weight a pill put there stays that weight in another unit**, also after the
  repetitions were typed by hand (`loadTapped`): 60 kg had become 60 lb. A weight
  typed by hand keeps its number, as before.
- **«Fertig», and then the check, is one set.** The first had stored it, and the
  check that stood there by then took it away. For a second and a half after a row
  stored itself, a tap on its check means that row (`CHECK_AFTER_LEAVING_MS`).
  Who wants the set gone in that moment taps twice; the number is the owner's.
- **A correction with the caret still in its field is stored by Back, and by a tap
  that takes no focus.** Only the open row knew of the two.
- **A write the browser gives up is said**, and nothing closes over it: the rows
  show what is stored, what was typed stays, and «Training beenden» or «Zurück»
  leaves the workout open for a second try. A refusal of the write window stays
  silent, as it was: that row is not editable.
- **A typed row that Back kept holds the first tap away once**, as one filled by a
  pill does (D266). It stood there complete, and ending the workout dropped it
  without a word.
- **A comma typed twice is one**, in every field for a number
  (`components/typedNumber.ts`). «82,,5» was stored as 82 kg.

## D280 — Körper und Hauptseiten
V10 ersetzt D256 und D257 in diesen Punkten. Der Rücken wird breit und ruhig modelliert, die Shorts glatt. Helle Stellen an Kniekehle und Ferse vermeiden. Beim Erzeugen des Modells auch die geschlossenen Kanten und die Zuordnung prüfen. Wischen zwischen Gym und Food auf den Hauptseiten, mit Rückkehr bei kurzem Zug. Körper, vertikales Scrollen, Bildschirmrand und offene Dialoge haben Vorrang.

## D281 — Training
Abweichend von D251 und D266 bestätigt der Haken die sichtbaren Vorschläge. Eingetippte Werte haben Vorrang. Beim Verlassen keine Vorschläge übernehmen. Als Nächstes zeigt nur Namen und Muskelpunkte. Minus in der Karte, 44 Pixel Trefferfläche, Rückgängig bleibt. Kurzhanteln pro Hand anschreiben. Beim Tauschen bleibt der Plan unberührt.

## D282 — Suche
Reis vor verwandten Gerichten, Milchreis vor Flocken und Wassereis. In der Liste kurze Reisnamen, im Eintrag vollständige Produktnamen. Ratatui findet Ratatouille. Für Proteinpulver den Scan anbieten und ohne Produkt keine Werte behaupten.

## D283 — Mengen
Ersetzt die Portionsknöpfe von D263. Bei Scans gilt letzte Menge, einzelne Packung, Portion, dann 100 g oder ml. Nur bei klarer Angabe Mehrfachpackungen aufteilen. Ein Ei bleibt ein Ei. Eigene Mahlzeiten behalten ihre Einheit. Restwerte nur bei bekannten Werten und vorhandenem Ziel.

## D284 — Ziele
Statt der Schritte in D265 gilt bei neuer Berechnung ein Datum, ausser beim Halten oder wenn kein Vorschlag möglich ist. Alte 200 und 400 bleiben lesbar. Näherung mit 7700 kcal/kg. Für Abnehmen höchstens 1000 kcal Defizit, für Zunehmen höchstens 500 kcal Überschuss, dazu die bisherigen Sicherheitsgrenzen. Quellen und Beispiele in docs/v10. Das gespeicherte Tagesziel bleibt fest. Manuell gesetzte Makros bleiben beim Ziehen stehen. 20 kcal Spielraum für Rundung, unvollständige Ziele bleiben möglich. Wie gestern nur nach einer Messung vom Vortag und ohne heutigen Wert.

## D285 — PR
D264 wird im Aussehen ersetzt. Darios Wahl ist A, Portal. Violettes Licht, helle Sammlung und Zahl als Mittelpunkt. Keine gezeichneten Geräte. Wischen und Antippen, Verlauf, Scheibenrechnung und Regeln für Einzelversuche bleiben.

## D286 — Vorlagen
Die zehn bestehenden Vorlagen bleiben. Einzige Ergänzung ist Ganzkörper zu Hause mit Eigengewicht. Rudern setzt eine sichere, tragfähige Halterung voraus. Keine Pausenuhr und kein zusätzlicher Gewichtseinstieg auf der Startseite.

## D287 — Abnahme von Training und Zieldatum

Ersetzt die Position des Minus in D281. Die aktive Trainingskarte zeigt kein Minus. Über «Übung tauschen» und «Entfernen» kann auch die letzte Übung entfernt werden. «Rückgängig» bleibt verfügbar.

Ergänzt D284. Bei einem zu frühen, künftigen Zieldatum kann man den empfohlenen Tag übernehmen oder mit «Empfehlung übersteuern» den Wunschtermin behalten. Für den Vorschlag gelten weiter die bisherigen Kaloriengrenzen. Die App weist das geschätzte früheste Datum separat aus. Eingabeänderungen erfordern eine neue Bestätigung. Gespeichert wird der gewählte Termin erst bei Übernahme des Ziels. Es gibt kein neues Datenbank- oder Backupformat.
