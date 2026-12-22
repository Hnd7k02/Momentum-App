import { useEffect, useRef, useState } from 'react';
import { keepDraft, takeDraft } from '../../components/sheetDraft';

/**
 * What stands in a page's fields. Back takes the page away without asking,
 * so what was typed is kept in memory and stands there again when the page
 * opens next for the same thing (`components/sheetDraft.ts`).
 */
export function useDraft<T>(key: string, start: () => T) {
  const [draft, set] = useState<T>(() => {
    const kept = takeDraft<T>(key);
    if (kept !== null) keepDraft(key, kept);
    return kept ?? start();
  });
  const latest = useRef(draft),
    touched = useRef(false),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    // From here on the page holds it.
    if (takeDraft(key) !== null) touched.current = true;
    return () => {
      alive.current = false;
      if (touched.current) keepDraft(key, latest.current);
    };
    // A page is opened for one thing and stays with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return {
    draft,
    /** From what stands there now, not from the render a tap was made on. */
    change(update: (now: T) => T): T {
      latest.current = update(latest.current);
      if (alive.current) {
        touched.current = true;
        set(latest.current);
      } else if (touched.current) keepDraft(key, latest.current); // «Rückgängig» after Back
      return latest.current;
    },
    /** It was stored, or thrown away on purpose: nothing is kept. */
    settle() {
      touched.current = false;
      takeDraft(key);
    },
  };
}
