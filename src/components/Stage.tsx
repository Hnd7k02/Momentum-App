import { type ReactNode } from 'react';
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
  return (
    <>
      <header className="stage-header">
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
      <StageBand />
    </>
  );
}

/** A fixed strip of stage colour behind the iOS status bar. */
export function StageBand() {
  return <div className="stage-band" aria-hidden="true" />;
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
