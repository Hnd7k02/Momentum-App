/**
 * Where the press under way began (D236).
 *
 * A tap is a press and a release, and a browser sends the click that
 * follows to whatever lies under the finger **by then**. The body acts on
 * the release: a tap on a muscle opens its detail, and the detail's scrim
 * is on the screen before the click arrives. A scrim that closed on any
 * click closed the detail that tap had just opened — seen in a touch
 * browser other than Safari, where the detail flashed and was gone.
 *
 * So a scrim asks where the press began, and closes only for one that began
 * on its own ground. A click nobody pressed for — one made by script, or by an
 * assistive tool that sends no pointer — has no beginning to disagree
 * with, and closes as it always did.
 */
let began: EventTarget | null = null;

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  document.addEventListener('pointerdown', (event) => { began = event.target; }, true);
  document.addEventListener('pointercancel', () => { began = null; }, true);
  // After the click has been to everyone it goes to — a handler may stop it
  // on its way up, so this listens on the way down and clears afterwards.
  window.addEventListener('click', () => { window.setTimeout(() => { began = null; }, 0); }, true);
}

/**
 * Whether the press that led to this click began in `element` and outside
 * `except` — or nobody pressed at all. A sheet's ground is everything of its
 * scrim that is not the sheet.
 */
export const pressBeganIn = (element: Element, except: Element | null = null): boolean => {
  if (began === null) return true;
  if (!(began instanceof Node)) return false;
  return element.contains(began) && !(except?.contains(began) ?? false);
};

/** For tests: forget the press. */
export const forgetPress = (): void => {
  began = null;
};
