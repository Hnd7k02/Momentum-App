import { MUSCLE_GROUPS, type ExerciseLoadType, type Language, type MuscleGroup } from '../model';
import { distance } from '../food/text';
import { catalogueEntry, type Equipment, type Movement } from './catalogue';

/**
 * The search for an exercise (block 7D, D171; what it understands: D271).
 *
 * One pure function over what is offered: the names in both languages, the
 * other names people have for it, the anatomical detail, the primary muscle
 * groups with their synonyms, the movement, the equipment, and "bodyweight".
 * It computes nothing that is scored, and it guesses nothing from a name: the
 * movement and the equipment of a built-in are written on its catalogue
 * entry, like its muscles; a user's own exercise is found by its name, its
 * groups and whether it is loaded by body weight, which is all it has.
 *
 * **Every word the search knows stands here** — the synonyms of the groups,
 * the words of the movements, of the equipment and of body weight, once per
 * language, and the other names of a built-in (`EXERCISE_WORDS`). A test
 * holds that each group and each piece of equipment is found under the very
 * label the screen shows for it, and `searchWords.ts` holds what people type.
 *
 * How a query matches:
 *
 * - **Case, umlauts and their spellings do not matter.** "RÜCKEN",
 *   "rücken", "ruecken" and "rucken" are one word; "gesass" is "Gesäss".
 * - **The beginning of a word is enough**, and so is another form of it:
 *   "zieh" finds what "ziehen" finds, "Kniebeugen" the Kniebeuge, "squats"
 *   the squat.
 * - **Written together or apart is the same**: "facepull", "bank drücken",
 *   "Kurzhantelbankdrücken".
 * - **Several words narrow**: each must be found somewhere — "kabel brust"
 *   is the chest exercises on a cable.
 * - **Any part of the name still finds**, in the middle of a word too.
 * - **A group is found by its primary role only.** "bauch" lists the
 *   exercises that train the core and no other: a push-up names the core
 *   among its groups but is not a core exercise. The row still shows every
 *   group, so the reason for a hit is in sight.
 * - **Only where nothing was found, what is close is offered, and said to be
 *   no more than that** (`similar`): a word with a typing error is read as
 *   the word it is nearest to, and one that fits no exercise beside the
 *   others is left out — «Klimmzug eng» finds the Klimmzüge.
 *
 * The order (`rank`): what the query names comes first — by its name, then by
 * another name it has —, then what one has trained lately, then a name that
 * begins with it, one that holds it, and last what is found by another name,
 * its group, its detail, its movement or its equipment; alphabetically within
 * each.
 */

/* ── The words ───────────────────────────────────────────────────────── */

/** Each group's words: its label as the screen shows it, then its synonyms. */
export const GROUP_WORDS: Record<Language, Record<MuscleGroup, readonly string[]>> = {
  de: {
    chest: ['Brust', 'Brustmuskel', 'Pecs'],
    back: ['Rücken', 'Latissimus', 'Lat', 'Trapez', 'Nacken'],
    shoulders: ['Schultern', 'Schulter', 'Delta'],
    biceps: ['Bizeps', 'Arme', 'Arm', 'Oberarm'],
    triceps: ['Trizeps', 'Arme', 'Arm', 'Oberarm'],
    core: ['Rumpf', 'Bauch', 'Bauchmuskeln', 'Core', 'Abs', 'Sixpack'],
    quadriceps: ['Quadrizeps', 'Quads', 'Beine', 'Bein', 'Oberschenkel'],
    hamstringsGlutes: ['Beinbeuger und Gesäss', 'Beinbeuger', 'Gesäss', 'Po', 'Hintern', 'Glutes', 'Hamstrings', 'Beine', 'Bein', 'Oberschenkel'],
    calves: ['Waden', 'Wade', 'Beine', 'Bein', 'Unterschenkel'],
    forearms: ['Unterarme', 'Unterarm', 'Griff', 'Griffkraft', 'Arme', 'Arm'],
  },
  en: {
    chest: ['Chest', 'Pecs'],
    back: ['Back', 'Lats', 'Traps'],
    shoulders: ['Shoulders', 'Shoulder', 'Delts'],
    biceps: ['Biceps', 'Arms', 'Arm'],
    triceps: ['Triceps', 'Arms', 'Arm'],
    core: ['Core', 'Abs', 'Abdominals', 'Stomach'],
    quadriceps: ['Quadriceps', 'Quads', 'Legs', 'Leg', 'Thighs', 'Thigh'],
    hamstringsGlutes: ['Hamstrings and glutes', 'Hamstrings', 'Glutes', 'Butt', 'Legs', 'Leg', 'Thighs', 'Thigh'],
    calves: ['Calves', 'Calf', 'Legs', 'Leg'],
    forearms: ['Forearms', 'Forearm', 'Grip', 'Arms', 'Arm'],
  },
};

/** Each movement's words (D171: drücken, ziehen, rudern, beugen, strecken, heben, and the four the flys, the core and the carry need). */
export const MOVEMENT_WORDS: Record<Language, Record<Movement, readonly string[]>> = {
  de: {
    push: ['drücken'],
    pull: ['ziehen', 'Zug'],
    row: ['rudern'],
    bend: ['beugen'],
    extend: ['strecken'],
    raise: ['heben'],
    fly: ['Flys', 'Fliegende', 'Butterfly'],
    rotate: ['drehen', 'Rotation'],
    hold: ['halten'],
    carry: ['tragen'],
  },
  en: {
    push: ['push', 'press'],
    pull: ['pull'],
    row: ['row'],
    bend: ['bend', 'flex'],
    extend: ['extend', 'extension'],
    raise: ['raise', 'lift'],
    fly: ['fly', 'flys', 'flyes'],
    rotate: ['rotate', 'rotation', 'twist'],
    hold: ['hold'],
    carry: ['carry'],
  },
};

/** Each piece of equipment's words: its label as the screen shows it, then its synonyms. */
export const EQUIPMENT_WORDS: Record<Language, Record<Equipment, readonly string[]>> = {
  de: {
    barbell: ['Langhantel', 'LH'],
    dumbbell: ['Kurzhantel', 'KH'],
    cable: ['Kabel', 'Kabelzug', 'Seilzug'],
    machine: ['Maschine'],
    smith: ['Smith Machine', 'Multipresse'],
    // One word on the screen for the equipment and the kind of load (question 25); the other still finds.
    bodyweight: ['Körpergewicht', 'Eigengewicht'],
    ezBar: ['SZ-Stange', 'SZ', 'EZ'],
    kettlebell: ['Kettlebell', 'Kugelhantel'],
    wristRoller: ['Unterarmroller', 'Wrist Roller'],
  },
  en: {
    barbell: ['Barbell'],
    dumbbell: ['Dumbbell'],
    cable: ['Cable'],
    machine: ['Machine'],
    smith: ['Smith machine'],
    bodyweight: ['Bodyweight', 'Body weight'],
    ezBar: ['EZ bar'],
    kettlebell: ['Kettlebell'],
    wristRoller: ['Wrist roller'],
  },
};

/** The words of an exercise loaded by the body's own weight, built-in or the user's own. */
export const BODYWEIGHT_WORDS: Record<Language, readonly string[]> = {
  de: EQUIPMENT_WORDS.de.bodyweight,
  en: EQUIPMENT_WORDS.en.bodyweight,
};

/**
 * Other names one built-in is known by, which its own names do not say
 * (D189, D271), in both languages: whoever trains here says «Latziehen» and
 * "OHP" on either screen. The entry keeps its name and its id; these words
 * only find it. A name stands here because it is the same exercise under
 * another name — one that is merely alike has no place, because the search
 * would present it as the one that was meant.
 */
export const EXERCISE_WORDS: Readonly<Record<string, readonly string[]>> = {
  ex_bench_press: ['Flachbankdrücken', 'Flachbank', 'Bench'],
  ex_dumbbell_bench_press: ['Flachbankdrücken Kurzhantel', 'Flachbank Kurzhantel'],
  ex_incline_press: ['Schrägbankdrücken', 'Schrägbankdrücken Kurzhantel'],
  ex_incline_bench_press: ['Schrägbankdrücken', 'Schrägbankdrücken Langhantel', 'Incline Bench', 'Incline Press'],
  ex_incline_press_machine: ['Schrägbankdrücken Maschine'],
  ex_decline_bench_press: ['Negativbankdrücken', 'Bankdrücken negativ'],
  ex_chest_fly: ['Cable Crossover', 'Crossover', 'Kabelkreuzen', 'Fliegende Kabel', 'Kabelzug über Kreuz'],
  ex_dumbbell_fly: ['Fliegende', 'Fliegende Kurzhantel', 'Butterfly Kurzhantel'],
  ex_pec_deck: ['Butterfly', 'Fliegende Maschine', 'Pec Fly', 'Machine Fly'],
  ex_push_up: ['Liegestütz', 'Press-Up'],
  ex_close_grip_push_up: ['Enge Liegestütze', 'Diamond Push-Up'],
  ex_lat_pulldown: ['Latziehen'],
  ex_lat_pulldown_wide: ['Latzug breit', 'Latziehen breit'],
  ex_lat_pulldown_close: ['Latziehen eng'],
  ex_lat_pulldown_neutral: ['Latzug Parallelgriff', 'Latziehen Parallelgriff'],
  ex_straight_arm_pulldown: ['Überzüge', 'Überzug Kabel', 'Pullover', 'Straight-Arm Pulldown'],
  ex_barbell_row: ['Rudern Langhantel', 'Vorgebeugtes Rudern', 'Bent-Over Row'],
  ex_one_arm_dumbbell_row: ['Rudern Kurzhantel', 'Einarmiges Rudern', 'Dumbbell Row'],
  ex_close_cable_row: ['Kabelrudern', 'Rudern Kabel', 'Rudern sitzend', 'Ruderzug', 'Cable Row', 'Seated Cable Row'],
  ex_seated_row_machine: ['Rudern sitzend', 'Seated Row', 'Machine Row'],
  ex_inverted_row: ['Australische Klimmzüge', 'Australian Pull-Up'],
  ex_assisted_pull_up: ['Klimmzüge mit Hilfe', 'Klimmzüge mit Unterstützung', 'Klimmzugmaschine'],
  ex_hyperextension: ['Rückenstrecker', 'Rückenstrecken', 'Back Extension'],
  ex_dumbbell_shrug: ['Schulterheben', 'Nackenheben'],
  ex_barbell_shrug: ['Schulterheben', 'Nackenheben'],
  // The catalogue's name stays «Overhead Press» (D171); the search knows
  // what people call it (WP4, Festlegung 1e).
  ex_overhead_press: ['Schulterdrücken Langhantel', 'Überkopfdrücken', 'Nackendrücken', 'Military Press', 'Militärpresse', 'OHP', 'Barbell Shoulder Press'],
  ex_shoulder_press_machine: ['Schulterdrücken Maschine'],
  ex_lateral_raise: ['Seitenheben', 'Side Raise'],
  ex_reverse_fly_machine: ['Reverse Butterfly', 'Butterfly Reverse', 'Reverse Pec Deck'],
  ex_dumbbell_reverse_fly: ['Vorgebeugtes Seitheben', 'Rear Delt Fly'],
  // «Curls» without another word are the biceps curls.
  ex_biceps_curl: ['Curls', 'Kurzhantelcurls', 'Dumbbell Curl'],
  ex_barbell_curl: ['Langhantelcurls'],
  ex_ez_bar_curl: ['EZ Curl'],
  ex_cable_curl: ['Kabelcurls'],
  ex_preacher_curl: ['Bizepsmaschine', 'Biceps Machine', 'Scott-Curls'],
  ex_triceps_pushdown: ['Trizepsdrücken', 'Trizepsdrücken Seil', 'Trizepsdrücken Kabel', 'Rope Pushdown'],
  ex_bar_pushdown: ['Trizepsdrücken', 'Trizepsdrücken Stange', 'Trizepsdrücken Kabel'],
  ex_skullcrusher: ['Stirndrücken', 'French Press'],
  ex_triceps_extension_machine: ['Trizepsstrecken Maschine'],
  ex_overhead_cable_extension: ['Trizepsstrecken über Kopf Kabel'],
  ex_dumbbell_overhead_extension: ['Trizepsstrecken über Kopf Kurzhantel'],
  ex_dip: ['Barrenstütz'],
  ex_close_grip_bench_press: ['Bankdrücken eng'],
  ex_squat: ['Squat', 'Barbell Squat'],
  ex_bodyweight_squat: ['Kniebeuge ohne Gewicht', 'Air Squat'],
  ex_lunge: ['Walking Lunge', 'Gehende Ausfallschritte'],
  ex_bulgarian_split_squat: ['Bulgarische Kniebeuge', 'Split Squat'],
  ex_leg_curl: ['Beinbeuger liegend', 'Beincurls', 'Lying Leg Curl'],
  ex_romanian_deadlift: ['RDL', 'Gestrecktes Kreuzheben', 'Stiff-Leg Deadlift'],
  ex_glute_bridge: ['Beckenheben'],
  ex_hip_abduction_machine: ['Abduktoren', 'Abduktorenmaschine', 'Abduktion', 'Abductor Machine'],
  ex_calf_raise: ['Wadenheben stehend', 'Wadenmaschine', 'Standing Calf Raise'],
  ex_plank: ['Unterarmstütz'],
  ex_side_plank: ['Seitlicher Unterarmstütz', 'Side Bridge'],
  ex_hanging_leg_raise: ['Beinheben hängend', 'Leg Raise'],
  ex_lying_leg_raise: ['Leg Raise'],
  ex_ab_wheel_rollout: ['Ab Roller', 'Bauchrad'],
  ex_cable_crunch: ['Kabelcrunch', 'Crunches am Kabel'],
  ex_cable_woodchop: ['Holzhacker'],
  ex_wrist_curl: ['Handgelenkcurls'],
  ex_dead_hang: ['Aushängen', 'Bar Hang'],
};

/**
 * Exercises the catalogue does not hold, one letter or one ending away from
 * one it does: «Adduktoren» are not the Abduktoren, a thruster is no hip
 * thrust. Such a word is never read as the other.
 */
const ANOTHER: readonly string[] = ['adduktoren', 'adduktion', 'adductors', 'adduction', 'thrusters'];

/** Words a query can do without: «Trizepsdrücken am Kabel», "row with a dumbbell", «Übungen für die Brust». */
const FILLERS = new Set(['ubung', 'ubungen', 'training', 'workout', 'exercise', 'exercises', 'fur', 'am', 'an', 'auf', 'beim', 'das', 'dem', 'den', 'der', 'die', 'im', 'mit', 'und', 'vom', 'von', 'zum', 'zur', 'at', 'for', 'in', 'of', 'on', 'the', 'with']);

/* ── Folding ─────────────────────────────────────────────────────────── */

/**
 * A text as the search compares it: lower case, "ß" as "ss", an umlaut and
 * its spelt-out form ("ü", "ue") both as the bare vowel ("u"), and any
 * other accent dropped. Applied to the query and to every word alike, so
 * "RÜCKEN", "ruecken" and "rucken" all read "rucken".
 */
export function foldText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ae/g, 'a')
    .replace(/oe/g, 'o')
    .replace(/ue/g, 'u')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** The words of a text as the search compares them: what lies between anything that is not a letter or a digit. */
function words(text: string): string[] {
  const all = foldText(text)
    .split(/[^a-z0-9]+/)
    // «Rückenübungen», «Beintraining»: what they are for.
    .map((word) => word.replace(/(...)(?:ubung(?:en)?|training)$/, '$1'))
    .filter(Boolean);
  const said = all.filter((word) => !FILLERS.has(word));
  return said.length > 0 ? said : all;
}

/**
 * A word and what is left of it without an ending: «Kniebeugen» and
 * «Kniebeuge» share «kniebeug», "raises" and "raise" "rais", "ups" and "up".
 * Two words are one where they share a form.
 */
function forms(word: string): string[] {
  if (ANOTHER.some((other) => word.length > 4 && other.startsWith(word))) return [word];
  const found = [word];
  if (word.length > 2 && word.endsWith('s') && !word.endsWith('ss')) found.push(word.slice(0, -1));
  for (const ending of ['en', 'er', 'es', 'e', 'n']) if (word.length - ending.length >= 4 && word.endsWith(ending)) found.push(word.slice(0, -ending.length));
  return found;
}

/* ── What is searched ────────────────────────────────────────────────── */

/** One exercise as the search sees it. */
export interface SearchableExercise {
  id: string;
  /** The name the screen shows. */
  name: string;
  /** The stored record's name: the English anchor of a built-in, the user's own name otherwise. */
  storedName: string;
  /** The anatomical detail in the language shown; `null` for the user's own exercise. */
  detail: string | null;
  /** The groups the exercise trains primarily. */
  primary: readonly MuscleGroup[];
  movement: readonly Movement[];
  equipment: Equipment | null;
  /** Loaded by the body's own weight. */
  bodyweight: boolean;
}

/**
 * An exercise the picker offers, as the search sees it: a built-in by its
 * catalogue entry, the user's own by its record. A record of the user's own
 * written before roles existed names no primary group; all its groups are
 * read as primary, as the rating reads them (D92).
 */
export function searchableExercise(
  record: { id: string; name: string; muscles: readonly MuscleGroup[]; primaryMuscles?: readonly MuscleGroup[]; loadType?: ExerciseLoadType },
  shownName: string,
  language: Language,
): SearchableExercise {
  const entry = catalogueEntry(record.id);
  if (entry) {
    return {
      id: record.id,
      name: shownName,
      storedName: record.name,
      detail: entry.detail[language],
      primary: entry.primary,
      movement: entry.movement,
      equipment: entry.equipment,
      bodyweight: (entry.loadType ?? 'external') === 'bodyweight',
    };
  }
  return {
    id: record.id,
    name: shownName,
    storedName: record.name,
    detail: null,
    primary: record.primaryMuscles && record.primaryMuscles.length > 0 ? record.primaryMuscles : record.muscles,
    movement: [],
    equipment: null,
    bodyweight: record.loadType === 'bodyweight',
  };
}

/** Words an exercise is found by, and all their forms. */
interface Known {
  words: readonly string[];
  forms: ReadonlySet<string>;
}
const known = (all: readonly string[]): Known => ({ words: all, forms: new Set(all.flatMap(forms)) });

/** Everything an exercise can be found by. */
interface Indexed {
  language: Language;
  /** The names shown and stored, and the built-in's in both languages, each as its words. */
  names: readonly string[][];
  /** The other names it is known by. */
  others: readonly string[][];
  /** The names as one looks inside them. */
  folded: readonly string[];
  /** The words of its names; with its other names; and with its detail, its groups, its movement and its equipment. */
  byName: Known;
  byOther: Known;
  byAll: Known;
}

/** The words of names, and each name written in one: «Hammer Curls», «hammercurls». */
const spoken = (names: readonly string[][]): string[] => names.flatMap((name) => (name.length > 1 ? [...name, name.join('')] : name));

const indices = new WeakMap<SearchableExercise, Indexed>();
function indexed(entry: SearchableExercise, language: Language): Indexed {
  const before = indices.get(entry);
  if (before && before.language === language) return before;
  const builtIn = catalogueEntry(entry.id);
  const names = [...new Set([entry.name, entry.storedName, ...(builtIn ? [builtIn.names.de, builtIn.names.en] : [])])];
  const others = (EXERCISE_WORDS[entry.id] ?? []).map(words);
  const extra: string[] = [];
  if (entry.detail) extra.push(entry.detail);
  for (const group of MUSCLE_GROUPS) if (entry.primary.includes(group)) extra.push(...GROUP_WORDS[language][group]);
  for (const movement of entry.movement) extra.push(...MOVEMENT_WORDS[language][movement]);
  if (entry.equipment) extra.push(...EQUIPMENT_WORDS[language][entry.equipment]);
  if (entry.bodyweight) extra.push(...BODYWEIGHT_WORDS[language]);
  const byName = spoken(names.map(words));
  const byOther = [...byName, ...spoken(others)];
  const index: Indexed = {
    language,
    names: names.map(words),
    others,
    folded: names.map(foldText),
    byName: known(byName),
    byOther: known(byOther),
    byAll: known([...byOther, ...extra.flatMap(words)]),
  };
  indices.set(entry, index);
  return index;
}

/* ── How well it is found ────────────────────────────────────────────── */

/** One of the words begins with it, or is it in another form. */
const said = (word: string, by: Known): boolean => forms(word).some((form) => by.forms.has(form)) || by.words.some((candidate) => candidate.startsWith(word));

/**
 * A word of the query is found by a word known — or, written as one, by two:
 * «Kurzhantelbankdrücken», «Trizepsdrücken». The first of the two is written
 * out, the second may still be being typed and has at least `rest` letters.
 */
function fits({ word, rest }: Sought, by: Known): boolean {
  if (said(word, by)) return true;
  for (let cut = 3; cut <= word.length - rest; cut += 1) {
    if (forms(word.slice(0, cut)).some((form) => by.forms.has(form)) && said(word.slice(cut), by)) return true;
  }
  return false;
}

/**
 * A word of the query, and how many letters its second half has at least
 * where it is read as two. What stands in a name is one word: «Latzug» is not
 * whatever pulls the lats. What is only known otherwise is taken apart where
 * both halves say something — «Trizepsstrecken», not «Arm-e» —, and what
 * nobody knows as one word, from the first letter of the second.
 */
interface Sought {
  word: string;
  rest: number;
}

/**
 * The word somebody meant who made a typing error, or `null`: it begins with
 * the same letter and is one letter away — two from eight letters on. From
 * five letters on it may still be being typed; four are held against whole
 * words only. Of two equally near the shorter one is taken.
 */
function nearest(word: string, vocabulary: readonly string[]): string | null {
  if (word.length < 4 || ANOTHER.some((other) => other.startsWith(word) || word.startsWith(other))) return null;
  const max = word.length >= 8 ? 2 : 1;
  let best: string | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const candidate of vocabulary) {
    if (candidate[0] !== word[0] || candidate.length < word.length - max) continue;
    let steps = distance(word, candidate, max);
    if (steps > max && word.length >= 5) {
      for (let end = word.length - max; end <= Math.min(word.length + max, candidate.length - 1); end += 1) {
        const begun = distance(word, candidate.slice(0, end), max);
        if (begun <= max) steps = Math.min(steps, begun + 0.5);
      }
    }
    if (steps < least && steps <= max + 0.5) [best, least] = [candidate, steps];
    else if (steps === least && best !== null && candidate.length < best.length) best = candidate;
  }
  return best;
}

/** A word nobody knows as it was probably meant: another word, two where two were written as one — or `null`. */
function reread(word: string, vocabulary: Known): string[] | null {
  const whole = nearest(word, vocabulary.words);
  if (whole !== null) return [whole];
  const spelt = (part: string): boolean => forms(part).some((form) => vocabulary.forms.has(form));
  for (let cut = word.length - 4; cut >= 4; cut -= 1) {
    const [first, second] = [word.slice(0, cut), word.slice(cut)];
    const [begin, end] = [spelt(first) ? first : nearest(first, vocabulary.words), said(second, vocabulary) ? second : nearest(second, vocabulary.words)];
    if (begin !== null && end !== null && (begin === first || end === second)) return [begin, end];
  }
  return null;
}

/** The same words, in whatever order — or run together, or in another form. */
function isNamed(query: readonly string[], name: readonly string[]): boolean {
  const same = (a: string, b: string): boolean => forms(a).some((form) => forms(b).includes(form));
  return same(query.join(''), name.join('')) || (query.length === name.length && query.every((word) => name.some((own) => same(word, own))));
}

/**
 * How well an exercise answers a query — 0 is best — or `null` where it does
 * not: 0 the query is its name, 1 it is another name of it, 2 its name begins
 * with it, 3 every word is found in its name, 4 in anything it is found by,
 * and 5 only inside a word of its name.
 *
 * The last tier keeps what the search found before block 7D, which matched
 * any part of a name, and puts it where it belongs: «rücken» lies inside
 * «Bankdrücken», and a search for the back is not to list bench presses
 * before the pull-ups. Beside another word, a few letters inside a word are
 * chance: «enge Kniebeuge» is not «Kniebeuge Eig·enge·wicht».
 */
function rank(item: Indexed, query: readonly Sought[]): number | null {
  const typed = query.map(({ word }) => word);
  if (item.names.some((name) => isNamed(typed, name))) return 0;
  if (item.others.some((name) => isNamed(typed, name))) return 1;
  if (item.names.some((name) => name.join('').startsWith(typed.join('')))) return 2;
  if (query.every((part) => fits(part, item.byName))) return 3;
  if (query.every((part) => fits(part, item.byAll))) return 4;
  const inside = (word: string): boolean => (query.length === 1 || word.length > 4) && item.folded.some((name) => name.includes(word));
  return query.every((part) => inside(part.word) || fits(part, item.byAll)) ? 5 : null;
}

/** What answers a query, best first. */
export interface FoundExercises<T> {
  hits: T[];
  /** Nothing answers it as it was typed: what stands here is only close — a typing error, or a word left out. */
  similar: boolean;
  /** The words it was searched by: what was typed, or how it was read. */
  read: string;
}

/**
 * The exercises that answer `query`, best first. What was trained lately
 * (`used`, the latest first) stands before what was not — but after what the
 * query names — and the rest alphabetically within an equal answer, by the
 * name shown, in the language shown. An empty query answers everything,
 * alphabetically.
 */
export function findExercises<T extends SearchableExercise>(entries: readonly T[], query: string, language: Language, used: readonly string[] = []): FoundExercises<T> {
  const byName = (a: T, b: T): number => a.name.localeCompare(b.name, language);
  const typed = words(query);
  const read = typed.join(' ');
  if (typed.length === 0) return { hits: query.trim() === '' ? [...entries].sort(byName) : [], similar: false, read };

  const items = entries.map((entry) => ({ entry, item: indexed(entry, language) }));
  const seek = (word: string): Sought => {
    const rest = items.some(({ item }) => said(word, item.byName)) ? Number.POSITIVE_INFINITY : items.some(({ item }) => said(word, item.byAll)) ? 4 : 1;
    return { word, rest };
  };
  const lately = new Map(used.map((id, at) => [id, at]));
  const when = ({ id }: T): number => lately.get(id) ?? Number.MAX_SAFE_INTEGER;
  /** What the query names, what it finds, and what only holds its letters. */
  const block = (at: number): number => (at < 2 ? at : at < 5 ? 2 : 3);
  const ranked = (sought: readonly Sought[]) =>
    items.map(({ entry, item }) => ({ entry, rank: rank(item, sought) })).filter((hit): hit is { entry: T; rank: number } => hit.rank !== null);
  const answers = (sought: readonly Sought[]): T[] =>
    ranked(sought)
      .sort((a, b) => block(a.rank) - block(b.rank) || when(a.entry) - when(b.entry) || a.rank - b.rank || byName(a.entry, b.entry))
      .map((hit) => hit.entry);

  const hits = answers(typed.map(seek));
  if (hits.length > 0) return { hits, similar: false, read };

  // Nothing answers it as it stands. A word nobody knows is read as the one
  // it is nearest to; then the words are taken in the order of how well each
  // names an exercise by itself — «Klimmzug» before «eng» — and one that
  // leaves nothing over is left out.
  const vocabulary = known([...new Set(items.flatMap(({ item }) => item.byAll.words))]);
  const equipment = known(Object.values(EQUIPMENT_WORDS[language]).flat().flatMap(words));
  const told = typed
    .map(seek)
    .flatMap((sought) => (items.some(({ item }) => fits(sought, item.byAll)) ? [sought] : (reread(sought.word, vocabulary) ?? []).map(seek)))
    .map((sought) => ({ sought, best: said(sought.word, equipment) ? 4 : Math.min(...ranked([sought]).map((hit) => hit.rank)) }))
    .sort((a, b) => a.best - b.best || b.sought.word.length - a.sought.word.length);
  // What says only which muscle or which equipment is no exercise that was meant.
  if (!told[0] || (told[0].best >= 4 && told.length < typed.length)) return { hits: [], similar: false, read };
  const taken: Sought[] = [];
  for (const { sought } of told) if (ranked([...taken, sought]).length > 0) taken.push(sought);
  const close = answers(taken);
  return close.length > 0 ? { hits: close, similar: true, read: taken.map(({ word }) => word).join(' ') } : { hits: [], similar: false, read };
}

/** The exercises alone, for whoever does not ask how close they are. */
export const searchExercises = <T extends SearchableExercise>(entries: readonly T[], query: string, language: Language, used: readonly string[] = []): T[] =>
  findExercises(entries, query, language, used).hits;

/**
 * The other name an exercise was found by, where its own do not say why it
 * stands here: «Pushdown Seil» for «Trizepsdrücken», «Hyperextensions» for
 * «Rückenstrecker».
 */
export function otherName(entry: SearchableExercise, read: string, language: Language): string | null {
  const typed = words(read);
  const shown = foldText(entry.name);
  const item = indexed(entry, language);
  if (typed.length === 0 || typed.every((word) => shown.includes(word) || said(word, item.byName))) return null;
  return (EXERCISE_WORDS[entry.id] ?? []).find((other) => typed.every((word) => said(word, known(spoken([words(other)]))))) ?? null;
}

/**
 * Where a name holds what was searched, as pairs of beginning and end: every
 * word of the query, whatever its case and its umlauts.
 */
export function markedIn(name: string, query: string): [from: number, to: number][] {
  // In the units `slice` counts: an emoji is two of them.
  const letters = name.split('').flatMap((letter, at) => [...foldText(letter)].map((folded) => ({ folded, at })));
  const plain = letters.map(({ folded }) => folded).join('');
  const found: [number, number][] = [];
  for (const word of words(query)) {
    const whole = plain.search(new RegExp(`\\b${word}`));
    const from = whole === -1 ? plain.indexOf(word) : whole;
    if (from !== -1) found.push([letters[from]!.at, letters[from + word.length - 1]!.at + 1]);
  }
  return found
    .sort((a, b) => a[0] - b[0] || b[1] - a[1])
    .filter(([from], index, all) => all.slice(0, index).every(([, to]) => from >= to));
}
