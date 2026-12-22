import type { ReactNode } from 'react';
import './mainButton.css';

/**
 * The one main button of a page or a sheet. It is never dead: while
 * something is missing it waits, and a tap says what (contract §5).
 */
export function MainButton({ waits = false, onClick, children }: { waits?: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button type="button" className="button button--primary button--block main-button" aria-disabled={waits || undefined} onClick={onClick}>
      {children}
    </button>
  );
}
