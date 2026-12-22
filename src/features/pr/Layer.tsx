import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { useBackLayer } from '../../app/backLayer';
import { standOver } from '../../app/beneath';
import { ChevronLeftIcon, CloseIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';

/** The bar at the top of the room and of everything that opens in it. */
export function Head({
  title,
  detail,
  close,
  onBack,
  children,
}: {
  title?: string;
  detail?: string;
  close?: boolean;
  onBack(): void;
  children?: ReactNode;
}) {
  const t = useT();
  return (
    <header className="pr-head">
      <button aria-label={t(close ? 'common.close' : 'common.back')} onClick={onBack}>
        {close ? <CloseIcon size={22} /> : <ChevronLeftIcon size={22} />}
      </button>
      {title && (
        <h1>
          {title}
          {detail && <small>{detail}</small>}
        </h1>
      )}
      {children}
    </header>
  );
}

/** What scrolls. Once it has, the clock of the phone gets a dark ground (`.pr-scroll::after`). */
export function Port({ port, children }: { port?: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <div
      ref={port}
      className="pr-scroll"
      data-scroll-port
      onScroll={({ currentTarget }) => currentTarget.toggleAttribute('data-moved', currentTarget.scrollTop > 16)}
    >
      {children}
    </div>
  );
}

/**
 * What opens in the room lies over it: the room keeps its place beneath and
 * takes no input, Back closes the layer, and the focus goes back to where it
 * came from.
 */
export function Layer({ label, look, onBack, children }: { label: string; look: string; onBack(): void; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useBackLayer(true, onBack);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const leave = standOver(() => root.current);
    root.current?.focus({ preventScroll: true });
    return () => {
      leave();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div ref={root} className={`pr pr-layer ${look}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
      <Port>{children}</Port>
    </div>
  );
}
