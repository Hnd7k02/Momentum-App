import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ChevronLeftIcon } from './Icons';
import { useT } from '../i18n/I18nProvider';
import './stage.css';

/**
 * The stage at the top of a screen (WP4 block 1a, contract §8, addendum §2).
 *
 * Every screen begins with one: the status bar of iOS lies over the app
 * (`black-translucent`) and its clock is white, so the top of the screen is
 * the stage's violet wherever the user is. On Home it is large and carries
 * the body; on every other place it is this header — back, the title and,
 * where there is one, a line beneath it.
 */
export function StageHeader({
  title,
  heading,
  subtitle,
  onBack,
  trailing,
  children,
}: {
  title: string;
  /** What stands in the title's place where the title is a field (a plan's name). */
  heading?: ReactNode;
  subtitle?: ReactNode;
  /** Leaves the place: the stage's round back button. */
  onBack(): void;
  /** A control at the top right, beside the back button's row. */
  trailing?: ReactNode;
  /** What stands under the title on the stage. */
  children?: ReactNode;
}) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  return (
    <>
      <header className="stage-header" ref={ref}>
        <div className="stage-header__bar">
          <button type="button" className="stage-button" onClick={onBack} aria-label={t('common.back')}>
            <ChevronLeftIcon size={22} />
          </button>
          {trailing}
        </div>
        {heading ?? <h1 className="stage-header__title">{title}</h1>}
        {subtitle ? <p className="stage-header__subtitle">{subtitle}</p> : null}
        {children}
      </header>
      <StageBand stage={ref} />
    </>
  );
}

/**
 * The band behind the status bar while a page scrolls (block 1a).
 *
 * The stage scrolls away with its page; the status bar does not, and its
 * clock is white. So a band as tall as the safe area above the page stays
 * where the status bar is, painted with the stage's own layers at the
 * stage's own size: while the page stands at its top the band is the very
 * strip of the stage beneath it, and once the page has moved it keeps the
 * clock on violet. On a screen without a safe area at the top it is
 * nothing.
 */
export function StageBand({ stage }: { stage: RefObject<HTMLElement> }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return undefined;
    const measure = () => {
      const box = element.getBoundingClientRect();
      setSize((previous) =>
        previous && previous.width === box.width && previous.height === box.height
          ? previous
          : { width: box.width, height: box.height },
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [stage]);
  return (
    <div
      className="stage-band"
      aria-hidden="true"
      style={size ? { backgroundSize: `${size.width}px ${size.height}px` } : undefined}
    />
  );
}

/**
 * A place of the app other than Home (contract §15): its stage header and
 * its content in one scroll port that runs to the screen's edges. The
 * content keeps the one side margin.
 */
export function PlaceScreen({
  title,
  heading,
  subtitle,
  onBack,
  trailing,
  stage,
  className,
  children,
}: {
  title: string;
  heading?: ReactNode;
  subtitle?: ReactNode;
  onBack(): void;
  trailing?: ReactNode;
  /** What stands under the title on the stage. */
  stage?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={className ? `place ${className}` : 'place'}>
      <div className="place__scroll" data-scroll-port>
        {/* The ground the content stands on; the port's own shows only beyond it (D252). */}
        <div className="place__ground">
        <StageHeader title={title} heading={heading} subtitle={subtitle} onBack={onBack} trailing={trailing}>
          {stage}
        </StageHeader>
        <div className="place__body">{children}</div>
        </div>
      </div>
    </div>
  );
}
