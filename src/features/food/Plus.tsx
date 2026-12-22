import { useEffect, useState } from 'react';
import { CheckIcon, PlusIcon } from '../../components/Icons';

/** How long the plus stays a check. */
const ADDED_MS = 1500;

/**
 * Enters a food in the amount its row says. The check is no plus: a double
 * tap adds a food once. `add` says `false` where it only led further.
 */
export function Plus({ name, add, round }: { name: string; add: () => boolean | void; round?: boolean }) {
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), ADDED_MS);
    return () => clearTimeout(timer);
  }, [added]);
  return (
    <button
      className={round ? 'round' : 'food-plus'}
      data-added={added || undefined}
      aria-label={name + ' +'}
      // A press does not take the focus out of the field: the keyboard stays for the next food.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        if (!added && add() !== false) setAdded(true);
      }}
    >
      {added ? <CheckIcon /> : <PlusIcon />}
    </button>
  );
}
