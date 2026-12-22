# The body

**The app ships Forma IV: [`forma/README.md`](forma/README.md)** (D257,
22 December 2026). It is built from the data in `makehuman/` by one command
and needs nothing from another branch. `measure-body.mjs`, `glb.mjs`,
`region-boxes.mjs` and `checkpoints.mjs` in this folder read it. What
follows is the history of the bodies before it.

## V8 · Forma III (historical)

The approved sculpture is the isolated study at `codex/momentum-v5-body` commit
`b926b6a`. Rebuild `.artifacts/sculpt/forma.glb` there using its
`tools/sculpt/README.md` and pinned Python dependencies. Leave the worktrees
separate. In V8 use the same Python environment and run

```sh
python3 tools/body/study.py ../body/.artifacts/sculpt/forma.glb public/models/momentum-body.glb
node tools/body/region-boxes.mjs
npm run validate:body
# With Vite on 5173 and CHROMIUM_PATH pointing at Chromium
BODY_OUT=.artifacts/body3 node tools/render-body-lit.mjs .89
node scripts/verify/v8-body.mjs
```

Copy the generated `assets/` and `litRegions.ts` together into
`src/features/body/` after visual inspection. Remove obsolete pictures.
Keep the triangle counts in `muscleMeshMap.ts` aligned with the validation report.

The packer accepts only the approved source digest. It reduces the surface
to fit the mobile budget, divides it at the anatomical landmarks, transfers
normals and occlusion from nearby source triangles and packs shared
attributes with KHR_mesh_quantization. Output SHA-256
`078d4c8a466a3ec6a02fd6c2d9eac0aa7d89a4952dbfd84f6ea2818461551b4e`.
The renderer uses the original studio shader with live app colours and a
13° lens. Keep the shorts' curved boundary in sync with ray picking.

For the approved pose the hand spans 9.2% of height, the neck/head width
ratio is 0.64 and elbow flexion is 3.9°. The validator selects these
intervals for the Forma III source. All other measures and the size, topology,
surface, mapping, neutral-zone and licensing checks still apply.

## Original WP4 pipeline (historical)

### The body pipeline

Builds the Momentum body model from the MakeHuman base mesh, by script only:
no Blender, no hand work, the same bytes every time. Decision D165; the guide
it follows is `koerper-anleitung-7a.md` on the owner's reference page.

**Status in WP4.** The owner chose the athletic body type with head A at
the gate (D165), with three corrections; `momentum-body` is that body, and
`public/models/momentum-body.glb` is its build, byte for byte.

## One command

```sh
python3 tools/body/build.py momentum-body --install   # builds, checks the digest, copies to public/models/
python3 tools/body/build.py momentum-body             # builds only → tools/body/out/momentum-body.glb
node tools/validate-body-glb.mjs public/models/momentum-body.glb
```

Needs Python 3 with numpy, and Node. Built and recorded with Python 3.13.18,
numpy 2.5.3 and Node 22.23.

A build compares its result with the digest recorded in `digests.json` and
ends with exit code 1 where the bytes differ. A deliberate change is recorded
with `--record`.

## What is here

| | |
|---|---|
| `build.py` | the command: shape → relief → pose → regions → subdivide → thin the inert zone → GLB → `refine-body.mjs` |
| `bodylib.py` | everything the build does, as functions; numpy and the standard library only |
| `candidates.json` | the bodies that can be built: targets, pose, relief, options. An entry may be `like` another |
| `regions.json` | the muscle region of each of the 13,380 vertices of the MakeHuman body. Stored, not derived: every build reads it |
| `regionrules.py` | the rules `regions.json` was made from. They run only with `build.py <candidate> --relabel` |
| `refine-body.mjs` | borders along the grooves, stray patches handed back, the baked shade, quantization |
| `refine-body.test.mjs` | its tests; they run with `npm run test` (vitest project `tools`) |
| `digests.json` | size and sha256 of every candidate, written by `build.py --record` |
| `makehuman/` | the MakeHuman files the candidates read, with their licence and a manifest |
| `vendor.py` | copies those files from the unpacked wheel, and checks the copies |
| `measure-body.mjs`, `MEASURES.md` | the body measured at landmarks; the targets, today's body and the proof |
| `preview.html`, `render.mjs` | stills of any GLB through the Vite dev server, for comparing candidates |
| `out/` | build results; ignored by git |

## Where the data comes from, and its licence

The base mesh, the default rig with its weights, the vertex groups and the
targets come from the PyPI wheel **`anny` 0.6.2**
(`anny-0.6.2-py3-none-any.whl`, sha256
`bad70bdc2be0dfa9880d60129c3a1339678f08f493184f637dc2825c3e27b8d2`), and from
its folder `anny/data/mpfb2/` only. None of the wheel's code is used or kept.

What was read, in full, on 11 and 12 November 2026:

- **The folder's own `LICENSE.md`** (sha256 `f6089cba…956d2c`, copied to
  `makehuman/LICENSE.md`): the complete text of **CC0 1.0 Universal**, the
  public domain dedication, and nothing else.
- **The wheel's licence file**: the Apache License 2.0, for "the code of
  Anny, Copyright (c) 2025 NAVER Corp." — the code, which is not used here.
- **The wheel's own statement about the folder**: "*Anny* relies on MakeHuman
  assets adapted from MPFB2 that are licensed under the CC0 1.0 Universal
  License."

So the files are **MakeHuman's assets as the Anny project adapted them from
MPFB2**, not MPFB2's files byte for byte. Which of them differ from MPFB2's
own was not checked — with one exception that says so itself:

- **`rigs/standard/weights.default.json` is the Anny project's own work.** Its
  header reads: name "Anny default skinning weights", "Copyright (C) 2025
  NAVER Corp.", "license": "CC0", "symmetrized and island-free, baked from
  weights.legacy.json". The pose of the body is skinned with these weights.

All of it is CC0: no attribution is required, for MakeHuman or for Anny. The
model's `asset.copyright` names both all the same, and so does
`THIRD-PARTY-NOTICES.md`.

The files are kept in the repository (21 files, 4.3 MB) rather than fetched
from the wheel at build time, for three reasons: the build then runs offline
and gives the same bytes when the package is no longer on PyPI; the wheel is
sixty megabytes of which the code must never come near this repository; and
the licence text lies beside the data it covers. `makehuman/MANIFEST.json`
holds each file's sha256, so every copy can be traced to the wheel.

```sh
python3 tools/body/vendor.py --check                       # the copies against the manifest
python3 tools/body/vendor.py <unpacked>/anny/data/mpfb2 --wheel <the .whl>
```

The second form is needed only when a candidate reads a target that is not
here yet: a build that misses a file says so. It shapes every candidate
against the full folder and copies exactly the files that were opened.

## The same bytes every time

Everything between the input files and the GLB is deterministic: no random
start, no threads, no timestamp in the file. `digests.json` records the
result, and two builds in a row were compared byte for byte.

| body | bytes | sha256 |
|---|---|---|
| `momentum-body` | 706,392 | `b47c392b9aefa9438efe6760a6a9befac731b704d402e8643192705f0a274de1` |

`digests.json` holds the same figures for the build to check, and
`public/models/momentum-body.glb` has the sha256 of `momentum-body`. The digests hold for the
versions named above: another numpy may add in another order, and the last
bit of a position can then land on the other side of a rounding.

## The contract with the app

Unchanged from the model of D156, and checked by `tools/validate-body-glb.mjs`
on every build: one mesh; eleven primitives, one per region; the material name
is the muscle-group id (`none` for head, neck, hands and feet); one shared
position and normal list; `KHR_mesh_quantization`. The validator also holds
where each region lies, the five straight cuts of the inert zone and the two
of each lower leg, the check
points of the regions (`checkpoints.mjs`, contract §14), the measures whose
targets are confirmed, the size and the licence notice;
`tools/validate-body-glb.test.mjs` holds the validator.

The baked shade is a vertex colour (`COLOR_0`). The app's two body materials
read it where a model brings one —
`material.vertexColors = mesh.geometry.hasAttribute('color')`, in
`BodyModel.tsx` and `useMuscleHighlight.ts` — and only then: today's model has
no such attribute and is drawn as before.

## The regions

A region belongs to a vertex of MakeHuman's fixed topology, so one stored
labelling serves every body shape. `regions.json` is that labelling. It was
made by `regionrules.py` on the posed candidate `athletisch-a` — planes and
distances at the joints, the dominant bone of each vertex — and is read, never
recomputed, by an ordinary build.

Two things are secured there, because the proof lost them:

- **The upper trapezius belongs to the back.** In the proof, the slope
  between neck and shoulder was a piece of `back` cut off from the rest, and
  `refine-body.mjs` handed its 688 triangles to the neighbours as a stray
  patch. The neck rule now keeps it connected, and `build.py` stops when
  `refine-body.mjs` hands back any piece of 100 triangles or more.
- **Hands and feet are inert** from the wrist and the ankle on. They are
  small beside an unthinned head, and `refine-body.mjs` would hand them to
  the forearms and calves as strays of `none`; the build passes
  `--straymax 150`, above which no piece is a stray.

## The straight cuts

The owner's correction at the gate: "at the base of the neck a calm, nearly
level cut without a V and without waves; at wrist and ankle a straight cut."
A border that `refine-body.mjs` draws follows the grooves and is smoothed; it
is never straight. These five are therefore cut by the build itself
(`bodylib.cut_planes`, `bodylib.cut`):

| cut | where | which way |
|---|---|---|
| neck | 6 mm below the neck joint — the lowest height at which the neck is still a column | tilted 5°, the front lower |
| wrist, each side | at the wrist joint | across the forearm |
| ankle, each side | 35 mm above the ankle joint, so that the ankle bones go with the foot | across the shin |

Every triangle a plane crosses is split, so the plane's line on the body is a
loop of edges; no vertex moves. Beyond the plane everything is inert, before
it nothing is. `regionrules.py` labels the vertices by the same planes, and
`refine-body.mjs --freeze none` leaves these borders where they are. The
build stops if the inert zone is not exactly five pieces.

Below the neck's cut, the pit of the throat between the two collarbones goes
with the chest, and the trapezius begins at the side of the neck.

**The knee** is the sixth and seventh cut: the plane through the joint that
halves the angle of thigh and shin. Beyond it lies the calf
(`bodylib.cut_into`), before it the thigh, front and back.

## The lines on the trunk

After the owner had accepted the body he asked for two things more: the
chest's lower edge ran to a point under the breastbone, and the borders at
the knee and at the outer end of the collarbone were in steps. The app never
turns its colours off (D166): as soon as two neighbours stand in different
states, their border is a line on the screen.

The steps were the base mesh. A region belongs to a vertex of MakeHuman's
topology, a border therefore ran along the edges of its quads, two
centimetres each, and `refine-body.mjs` could smooth such a staircase but
not straighten it: pulled hard to its place it kept the teeth, pulled
loosely it wandered — at the collarbone it ate the trapezius.

So the build draws the lines the rules mean, on the fine mesh. Each is a
field over the posed body, zero on the line (`regionrules.Lines`):

| line | what it is |
|---|---|
| the pectoral's lower edge | lowest in the fold under the nipple, 14.2 cm below the shoulder joints; level from there to the middle, 6 mm higher over the breastbone; to the side an arc up to the fold of the armpit |
| the collarbone | from the pit of the throat out to the deltoid's edge, 2 cm above the line of the bone's joints |
| the pit of the throat | its two edges, from the heads of the collarbones up to the neck's cut |
| the deltoid's edge against the trunk | one plane: in front from the armpit's fold up over the collarbone, over the top of the shoulder, and down the back. The pectoral lies against it below the collarbone, the trapezius above, the back behind |

`bodylib.cut_field` splits every triangle a line crosses — no vertex moves —
and `Lines.paint` then gives each triangle near a line to the side its
middle lies on. These cuts, and the knee's, come after the last step of the
build that moves a vertex (`relief.sharpest`): a cut leaves short edges
beside it, and that step, run after them, moved four vertices at the
armpit by a tenth of a millimetre. As it is, every vertex of the body the
owner accepted is where it was, to the last digit of the file. The rules label the base mesh by the same fields, so
`regions.json` and the cuts cannot part. Each line is cut on its own: a
corner made of two fields in one (`min`) is interpolated wrongly on the
edges beside it, and came out with three teeth.

Every vertex a cut puts on its line is marked, and the marks go to
`refine-body.mjs` as the attribute `_EXACT` of the raw file. Where two
regions meet at marked vertices, that script leaves the border on its edges,
and a line of marked vertices is a wall no region is handed a vertex across.
The build checks it: after `refine-body.mjs`, every edge of a cut line must
still part two regions, or the build stops (`build.lines_kept`); with the
script as it was before, 509 of 1,064 such edges had moved. It also stops if
a cut has left an edge that is not shared by two triangles.

How smooth a border is, measured as its distance from itself smoothed over
14 mm (root mean square and largest, in millimetres, before and after):

| border | before | after |
|---|---|---|
| chest and core | 0.36 / 2.7 | 0.10 / 0.3 |
| chest and shoulders | 0.53 / 1.6 | 0.29 / 1.0 |
| back and shoulders | 0.51 / 2.3 | 0.22 / 0.8 |
| calves and quadriceps | 0.49 / 1.5 | 0.27 / 0.8 |
| calves and hamstrings | 0.46 / 1.8 | 0.20 / 0.5 |

A loop cut on a plane reads 0.4 / 1.3 at the ankle by the same measure: the
skin it runs over is not flat. The borders the build does not draw — along
the arm, at the elbow, the waistband, the groin, the side of the trunk and
of the thigh — are `refine-body.mjs`'s as before, between 0.2 and 0.4.

## The body

Four pairs of body type and head were shown at the gate — `schlank-a`,
`athletisch-a`, `athletisch-b`, `kraeftig-a`; their pictures are in
`docs/design/wp3/7a-gate/`. The owner chose `athletisch-a`: muscle 0.9,
weight 0.35, head A. With his three corrections at the gate and the two of
its second sheet (see "After the gate") that is `momentum-body`; the other
three are no longer built, and git has them.

- **Head A** is MakeHuman's head with the eye sockets closed: the pocket
  behind each pair of lids is turned inside out into a calm eyeball
  (`fill_eyes`). Head B, the same head softened to a mannequin's
  (`smooth_face`), was the alternative at the gate and is still a setting.
- **The height** is 1.75 m, the height of the model it replaced, so that
  the body stands in the viewer's frame exactly where that one stood. The
  candidates of the gate were shown at 1.78 m; every measure is a share of
  the height and is the same.
- **The pose** is the guide's with the arms a little closer: upper arms 17°
  from the trunk (16° at the joint; 21° until the second sheet), elbows
  bent (20° at the joints, which reads as 7° on the arm), palms to the
  thighs, fingers together and curled 28° a joint, the thumb laid on, legs
  nearly straight, toes 8° out.
- **The arms** are shaped with MakeHuman's own targets: the forearm's
  length at the mean of 14.6 % of the height, and its muscle a little
  stronger (88 mm across at its thickest).
- **The relief** is MakeHuman's own: the difference between the body at full
  and at average muscle, high-passed so that the bulk goes and the lines
  stay, softened over the neighbours twice so that the narrowest lines go
  too, added three and a half times and bounded softly at 4 mm — inside the
  guide's 2–6 mm for a groove. Until the second sheet it was bounded at
  9 mm and not softened, and it folded: "After the gate" has the
  measurements. The nipples are smoothed away and the navel is a soft
  hollow.
- **The triangles**: the muscle regions are subdivided once (Catmull-Clark),
  and with them two rings of the inert zone beside them — a border that runs
  along the seam between fine and coarse mesh is cut in saw teeth. Hands and
  feet are thinned to 45 % by a quadric edge collapse; the head is left as it
  is, because a face with half its triangles shows them as flat panels.
  The rounding of that step runs out across the two rings instead of
  ending in a step. 50,152 triangles, 33 % of them in the inert zone,
  706,392 bytes — 690 KB as this project counts (the model of D156:
  478,008 bytes, "467 KB").

## After the gate: the surface and the arms

The owner added two corrections after the gate (D165). They were built as
a candidate, `gate-2`, beside the body of STOP 7A and shown on a second
sheet (`docs/design/wp3/7a-gate-2/`); on his word that candidate became
**`momentum-body`**, the body the app ships. What follows is why each
setting is what it is. Two bodies were kept buildable beside it until he
had accepted it, and are gone from `candidates.json` since: `stop-7a`, the
body of STOP 7A (the "shipped body" of the measurements below), and
`gate-2-b`, the alternative of the sheet. Commit `8537f79` has both.

**The surface.** The folds at the collarbone, under the chest, on the belly
and in the groin are the relief, not the base body — a body built without
relief has none of them. Three things made them, each measured:

- *The relief's narrowest lines.* In multiples, a line one vertex wide is a
  crease. `relief.soften` averages the displacement over the neighbours
  before it is laid on (2 passes), which takes the narrow lines out and
  leaves the forms. `relief.smooth` is the same with Taubin's two steps,
  for a sharper cut; the shipped body does not use it.
- *The relief's bound.* At the waist the displacement ran into its bound of
  9 mm from both sides: a ridge of 8 mm with a trough of 5 mm right above
  it, a step of 13 mm round the whole body, which read as a belt. No amount of smoothing removes what is
  clipped at the bound; the bound does. At 4 mm (`relief.limit_mm`) the
  line across the back is as strong as on a body with no relief at all
  (2.0 lightness steps per row in the stage, for 5.2 on the shipped body and
  2.7 at 6 mm — "the shipped body" in these figures is `stop-7a`). 4 mm is
  inside the guide's 2–6 mm. `gate-2-b` is the same body at 6 mm, the
  sheet's alternative.
- *The nipples and the navel.* MakeHuman models them in rings of edges one
  or two millimetres long; with the relief on top they were spikes that
  caught the light. `spots` finds them as the sharpest vertices of chest
  and core (mean curvature above 40 1/m — eight and six vertices), takes
  everything within 25 and 20 mm of them, and relaxes it between its rim:
  80 passes take the nipples out, 8 leave the navel as a soft hollow.

`relief.sharpest` (40 1/m) is a guard on top: after the cuts, no place on
the muscles may bend harder than that. It moves a handful of vertices by a
millimetre or two and nothing else; it is what `limit_curvature` does.

**The rings at wrist and ankle** were the subdivision. A Catmull-Clark step
rounds the surface, and it was applied in full up to the last ring of the
fine mesh and not at all beyond: the rounding ended in a step, two rings
into the hand. With `seam_fade` a vertex takes all of the rounding on the
muscles, half of it one ring into the inert zone and none where the coarse
mesh begins.

**The shade** painted the folds darker than they were: it measured every
groove against the deepest 3 % of the same body, so the shallowest body
still had its grooves painted in full, down to 55 % of the base colour.
`refine-body.mjs` has three options for it now. `--shadedepth` measures a
groove in metres (2.5 mm counts as a full one); `--shadefine` weighs the
fine scale, which draws lines, at 0.15 instead of 0.65 against the broad
one, which draws forms; `--shadesmooth` averages the result four times
instead of once. With `--white 0.7` and `--floor 0.6` the shade lies
broader and never darker than 60 %. The three options are written into the
file's record only where they are used, so a body built without them is
the file it was: `stop-7a` differs from the model of STOP 7A in its name
inside the file, eight bytes, and in nothing else.

What that does, measured on the white body in the real stage at 393 px
(the new body against `stop-7a`, one stage pixel about 3 mm):
what is 1.5–6 cm across — the muscles — reads 27.3 for 26.7, unchanged;
what is under 1 cm across — wrinkles, lines, speckle — reads 1.37 for 2.81.

**The arms** use MakeHuman's own targets: `arms/measure-lowerarm-length-decr`
at 0.2 and `arms/{l,r}-lowerarm-muscle-incr` at 0.8, three files more from
the same folder under the same CC0 text. The forearm reads 14.6 % of the
height for 15.2 % and is 88 mm across at its thickest for 84; the pose
holds the upper arm 17.0° from the trunk for 21.1° (`arm` 16 for 20) and
bends the fingers a little more (`fingers` 28 for 20).

All three bodies passed `tools/validate-body-glb.mjs` as it stood then: the
envelopes, the five cuts, all 33 check points and the eleven measures.

## What changed against the scripts of the reference page

- `build_mh.py` and `label_mh.py` were proof scripts. Their steps live in
  `bodylib.py` and `regionrules.py` now, behind `build.py`.
- `refine-body.mjs` is the script of the reference page with **five
  changes**. The first is a correction. Where a border crossing was snapped onto a vertex, the
  remaining quad was split along a diagonal that made a triangle without
  area; that triangle was dropped, and the crossing on the other edge was
  left as a T-junction. The body was no longer closed: 30 open edges in the
  proof, 84 in the first candidate. The quad is now split from the other
  corner, and `refine-body.test.mjs` holds the body closed. The second is
  the option `--straymax` (see "The regions"): without a value it changes
  nothing. The third is `--freeze <region>`: the borders of that region
  stay exactly on the edges they lie on. The build passes `--freeze none`,
  because it has cut the inert zone's borders itself (see "The straight
  cuts"). The fourth is the three options of the shade (see "After the
  gate"); without them the shade is the reference page's. The fifth is the
  marks of the builder (see "The lines on the trunk"): a file without the
  attribute `_EXACT` is refined as before.
- `bpy` (Blender as a Python module, which the guide names) installs from
  PyPI here but does not import: the container lacks `libtbb.so.12`. Nothing
  in the pipeline needs it. Subdivision, skinning, the thinning of the inert
  zone and the relief are written out in numpy.

## Stills

```sh
npx vite --port 5173 &
node tools/body/render.mjs tools/body/out/athletisch-a.glb /tmp/athletisch-a.png \
  '{"views":[{"yaw":0},{"yaw":90},{"yaw":180},{"yaw":35}],"bg":"#22222c","w":330,"h":640}'
```

`preview.html` is a plain page with the lights of `BodyViewer.tsx`; it is a
tool for comparing files and no part of the app.
