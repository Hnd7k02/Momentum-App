/**
 * A phone's keyboard makes the page shorter a moment after a field took the
 * focus (`app/useKeyboardFit.ts`). The field that is typed into stays in sight.
 */
export function keepInSight(field: HTMLElement) {
  const view = window.visualViewport;
  if (!view) return;
  const show = () =>
    requestAnimationFrame(() => {
      if (field === document.activeElement) field.scrollIntoView({ block: 'center' });
    });
  view.addEventListener('resize', show, { once: true });
  field.addEventListener('blur', () => view.removeEventListener('resize', show), { once: true });
}
