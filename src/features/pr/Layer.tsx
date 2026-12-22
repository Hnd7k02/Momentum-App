import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { useBackLayer } from '../../app/backLayer';
import { standOver } from '../../app/beneath';
import { ChevronLeftIcon, CloseIcon } from '../../components/Icons';
import { useDismissToast } from '../../components/Toast';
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
 * A phone lays its keyboard over the page and leaves the page as tall as it
 * was. While one stands, the port ends above it: the bar at its foot stays
 * under the thumb, and the end of a list can be reached.
 */
function endAboveKeyboard(layer: HTMLElement): () => void {
  const view = window.visualViewport;
  const port = layer.querySelector<HTMLElement>('.pr-scroll');
  if (!view || !port) return () => undefined;
  const fit = () => {
    const keyboard = view.scale === 1 && layer.clientHeight - view.height > 100;
    port.toggleAttribute('data-keyboard', keyboard);
    port.style.height = keyboard ? `${view.height}px` : '';
    port.style.top = keyboard ? `${view.offsetTop}px` : '';
  };
  fit();
  view.addEventListener('resize', fit);
  view.addEventListener('scroll', fit);
  return () => {
    view.removeEventListener('resize', fit);
    view.removeEventListener('scroll', fit);
  };
}

/**
 * What opens in the room lies over it: the room keeps its place beneath and
 * takes no input, Back and Escape close the layer, and the focus goes back
 * to where it came from. An undo that still floats goes: it could change
 * what the layer shows. `keep` is told of Back alone, a gesture an iPhone
 * makes by accident: what was typed is not lost by it (D200).
 */
export function Layer({
  label,
  look,
  onBack,
  keep,
  children,
}: {
  label: string;
  look: string;
  onBack(): void;
  keep?(): void;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const dismissToast = useDismissToast();
  useBackLayer(true, () => {
    keep?.();
    onBack();
  });
  useEffect(() => {
    dismissToast();
    const opener = document.activeElement as HTMLElement | null;
    const leave = standOver(() => root.current);
    root.current?.focus({ preventScroll: true });
    const release = root.current ? endAboveKeyboard(root.current) : undefined;
    return () => {
      release?.();
      leave();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [dismissToast]);
  return (
    <div
      ref={root}
      className={`pr pr-layer ${look}`}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onBack();
      }}
    >
      <Port>{children}</Port>
    </div>
  );
}
