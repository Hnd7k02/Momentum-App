/**
 * What lies beneath a standing layer takes no input (D244; question 52 of
 * the night's review, the owner's order of 10 December 2026).
 *
 * A sheet, the workout, the exercise detail and the closing cover the
 * screen they lie on, and until block 6 only a finger knew: the arrows
 * above an iPhone's keyboard walk every text field of the document,
 * whatever covers it — from the search into a set's row under the sheet,
 * from a workout's first field into the name of the plan under the workout
 * — and what is typed there is stored when the field is left (D237). A Tab
 * key walked the same way, and a screen reader found two buttons of one
 * name.
 *
 * So everything that is not the topmost standing layer is `inert`: out of
 * the tab order, out of reach of a keyboard's arrows, a pointer and a
 * screen reader — the browser's own word for it, and no list of fields to
 * keep. One module does it for every layer:
 *
 * - A layer says when it comes to stand (`standOver`) and when it goes; the
 *   last to stand is the top. What it names is read when it is needed, so a
 *   layer whose element is replaced is followed.
 * - From `<body>` down, every element is made inert that neither is the top
 *   layer nor holds it — nor is one of the few things that stand **above**
 *   every layer and must still be heard (`data-above-layers`: the toast's
 *   live region; a toast with an action is dismissed by every layer that
 *   opens).
 * - What a render puts beside the layer afterwards is inert as well: the
 *   document is watched while a layer stands.
 * - An element that is inert by somebody else's word — a sheet that is
 *   leaving or suspended — is left alone, coming and going.
 *
 * Nothing here touches the focus: a layer takes it after it stands and
 * hands it back **after** it has gone — an inert element cannot be focused.
 */

interface Standing {
  element(): HTMLElement | null;
}

const standing: Standing[] = [];
/** What this module made inert, and nobody else. */
let marked = new Set<HTMLElement>();
let observer: MutationObserver | null = null;

const ABOVE = '[data-above-layers]';
/** A sheet says so itself while it leaves or is suspended (`Sheet`). */
const OWN_WORD = '[data-leaving], [data-suspended]';

function topLayer(): HTMLElement | null {
  for (let at = standing.length - 1; at >= 0; at -= 1) {
    const element = standing[at]!.element();
    if (element?.isConnected) return element;
  }
  return null;
}

function collect(container: Element, keep: Element[], into: Set<HTMLElement>): void {
  for (const child of Array.from(container.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (keep.includes(child)) continue;
    if (keep.some((kept) => child.contains(kept))) {
      collect(child, keep, into);
      continue;
    }
    // Inert already, and not by this module: its owner takes it back.
    if (child.hasAttribute('inert') && !marked.has(child)) continue;
    into.add(child);
  }
}

function settle(): void {
  if (typeof document === 'undefined') return;
  const top = topLayer();
  const wanted = new Set<HTMLElement>();
  if (top) collect(document.body, [top, ...Array.from(document.querySelectorAll(ABOVE))], wanted);
  for (const element of marked) {
    if (wanted.has(element)) continue;
    if (!element.matches(OWN_WORD)) element.removeAttribute('inert');
  }
  for (const element of wanted) {
    if (!marked.has(element)) element.setAttribute('inert', '');
  }
  marked = wanted;
}

function watch(): void {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
  if (standing.length === 0) {
    observer?.disconnect();
    observer = null;
    return;
  }
  if (observer) return;
  // Only what is added or removed: the attribute this module sets is not
  // watched, so it never wakes itself.
  observer = new MutationObserver(settle);
  observer.observe(document.body, { childList: true, subtree: true });
}

/**
 * The layer `element()` names stands from now on; call what is returned
 * when it goes — **before** the focus is handed back to what lay beneath.
 */
export function standOver(element: () => HTMLElement | null): () => void {
  const layer: Standing = { element };
  standing.push(layer);
  settle();
  watch();
  return () => {
    const at = standing.indexOf(layer);
    if (at === -1) return;
    standing.splice(at, 1);
    settle();
    watch();
  };
}

/** For tests: no layer stands, and nothing is inert by this module. */
export function resetStanding(): void {
  standing.length = 0;
  settle();
  watch();
}
