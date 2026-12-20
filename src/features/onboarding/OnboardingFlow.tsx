import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BoltIcon, CalendarCheckIcon, ChartLineIcon, ChevronLeftIcon, LockIcon, PersonIcon } from '../../components/Icons';
import { WEIGHT_UNITS, type WeightUnit } from '../../core/gym/weight';
import { heldFrom } from '../../core/streaks';
import { useGreeting } from '../../app/firstName';
import { useT } from '../../i18n/I18nProvider';
import type { OnboardingSelection } from '../../storage/services/configurationService';
import { WEEKLY_TARGETS } from '../gym/TargetPicker';
import { OnboardingStar } from './OnboardingStar';
import './onboarding.css';

/**
 * The introduction (WP4 block 1b, addendum §3, variant A).
 *
 * ```
 *   Willkommen  →  Frage 1: Wochenziel  →  Frage 2: Einheit  →  Alles bereit  →  Home
 * ```
 *
 * Four pages on the gradient of the app icon, the icon's star glowing on
 * each, and two questions — the only two things the app cannot begin
 * without. There is no tutorial and no 3D body: the body is Home's.
 *
 * **Nothing is chosen for the user** (D197). The seven marks and the two
 * units open with none chosen, and the page's button waits: it can be
 * tapped, and a tap says what it waits for instead of going on. It is
 * never greyed out without a reason (contract §5).
 *
 * **Glass with a blur stands here, and only here** (addendum §3, contract
 * §2.5): no body runs under the introduction, so nothing moving is blurred.
 * Where a browser has no `backdrop-filter`, or less transparency is asked
 * for, the cards are a solid tone (`onboarding.css`).
 *
 * The flow holds two values and hands them over once, at the end
 * (`onFinish`); until then nothing is written. A rehearsal in the preview
 * walks the same flow with an `onFinish` that stores nothing.
 */

type Step = 'welcome' | 'target' | 'unit' | 'done';
const ORDER: readonly Step[] = ['welcome', 'target', 'unit', 'done'];
/** The two pages that ask something, for «Frage 1 von 2». */
const QUESTIONS: readonly Step[] = ['target', 'unit'];

/**
 * The violet ground reaches what lies beyond the flow, too: an overscroll
 * shows `<body>`. The document carries the mark while the flow is mounted.
 */
function useOnboardingGround(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-onboarding', '');
    return () => root.removeAttribute('data-onboarding');
  }, []);
}

export function OnboardingFlow({
  onFinish,
  failed = false,
}: {
  onFinish(selection: OnboardingSelection): void;
  /** The last attempt to save the setup did not get through. */
  failed?: boolean;
}) {
  const t = useT();
  useOnboardingGround();

  const [firstName, setFirstName] = useState('');
  const greeting = useGreeting(firstName);
  const [step, setStep] = useState<Step>('welcome');
  const [target, setTarget] = useState<number | null>(null);
  const [unit, setUnit] = useState<WeightUnit | null>(null);
  // What the waiting button said when it was tapped; gone with the next choice.
  const [reminded, setReminded] = useState(false);

  // A new page is announced by its heading, which takes the focus: a screen
  // reader reads it, and Tab goes on from the top of the page.
  const heading = useRef<HTMLHeadingElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // iOS reduces the visual viewport for its keyboard without resizing
  // the layout viewport. Limit only this step to the visible area, and
  // never reposition the page while a user is pinch-zooming.
  useLayoutEffect(() => {
    const port = scroller.current;
    const view = window.visualViewport;
    const shell = port?.parentElement;
    if (step !== 'welcome' || !port || !shell || !view) return;
    // Some browsers resize the entire layout. Retain the pre-keyboard
    // height until it returns, including the blur before a tap on Next.
    let fullHeight = view.height;
    const fit = () => {
      if (!port.hasAttribute('data-keyboard') && !port.querySelector('input:focus')) {
        fullHeight = view.height;
      }
      const keyboard = view.scale === 1 && Math.max(shell.clientHeight, fullHeight) - view.height > 100;
      port.toggleAttribute('data-keyboard', keyboard);
      port.style.height = keyboard ? view.height + 'px' : '';
      port.style.top = keyboard ? view.offsetTop + 'px' : '';
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
      port.removeAttribute('data-keyboard');
      port.style.height = '';
      port.style.top = '';
    };
  }, [step]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [step]);

  const go = (next: Step) => {
    setReminded(false);
    setStep(next);
  };
  const index = ORDER.indexOf(step);
  const back = () => go(ORDER[Math.max(0, index - 1)]!);

  /** Why this page's button waits, or `null` where it does not. */
  const waitingFor =
    step === 'target' && target === null
      ? t('onboarding.target.waiting')
      : step === 'unit' && unit === null
        ? t('onboarding.unit.waiting')
        : null;

  const advance = () => {
    if (waitingFor !== null) {
      setReminded(true);
      return;
    }
    if (step === 'done') {
      // Both are chosen: the two pages before this one waited for them.
      if (target !== null && unit !== null) onFinish({
        weeklyTarget: target, weightUnit: unit, ...(firstName.trim() ? { firstName: firstName.trim() } : {}),
      });
      return;
    }
    go(ORDER[index + 1]!);
  };

  const buttonLabel =
    step === 'unit' ? t('onboarding.start') : step === 'done' ? t('onboarding.toHome') : t('common.continue');
  const question = QUESTIONS.indexOf(step);

  let body: ReactNode;
  if (step === 'welcome') {
    body = (
      <>
        <OnboardingStar className="onboarding-star--welcome" />
        <h1 className="onboarding__title onboarding__title--hero" ref={heading} tabIndex={-1}>
          {t('onboarding.welcome.title')}
        </h1>
        <ul className="onboarding-glass onboarding-points">
          <Point icon={<ChartLineIcon size={22} />} up title={t('onboarding.welcome.track.title')} body={t('onboarding.welcome.track.body')} />
          <Point icon={<BoltIcon size={22} />} title={t('onboarding.welcome.quick.title')} body={t('onboarding.welcome.quick.body')} />
          <Point icon={<CalendarCheckIcon size={22} />} title={t('onboarding.welcome.weekly.title')} body={t('onboarding.welcome.weekly.body')} />
        </ul>
        <label className="onboarding-glass onboarding-name">
          <PersonIcon size={21} />
          <input
            type="text"
            className="onboarding__name"
            autoComplete="given-name"
            maxLength={32}
            enterKeyHint="next"
            aria-label={t('settings.firstName')}
            placeholder={t('settings.firstName')}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                advance();
              }
            }}
          />
        </label>
      </>
    );
  } else if (step === 'target') {
    body = (
      <>
        <OnboardingStar className="onboarding-star--question" />
        <p className="onboarding__count">{t('onboarding.question', { step: question + 1, total: QUESTIONS.length })}</p>
        <h1 className="onboarding__title" ref={heading} tabIndex={-1}>
          {t('onboarding.target.title')}
        </h1>
        <p className="onboarding__lead">{t('onboarding.target.lead')}</p>
        <div className="onboarding-glass onboarding-target">
          <div className="onboarding-marks" role="group" aria-label={t('settings.weeklyTarget')}>
            {WEEKLY_TARGETS.map((value) => (
              <button
                key={value}
                type="button"
                className="onboarding-mark"
                aria-pressed={value === target}
                aria-label={t('target.perWeek', { count: value })}
                onClick={() => {
                  setTarget(value);
                  setReminded(false);
                }}
              >
                <span className="onboarding-mark__disc">{value}</span>
              </button>
            ))}
          </div>
          {/* What the number will mean (K4). A new element when it changes,
              so glass never repaints a sentence in place (D199). */}
          <p className="onboarding-target__held" key={target ?? 'none'} role="status">
            {target === null
              ? t('onboarding.target.none')
              : target === 1
                ? t('onboarding.target.one')
                : heldFrom(target) === 1
                  ? t('onboarding.target.heldOne', { target })
                  : t('onboarding.target.held', { held: heldFrom(target), target })}
          </p>
        </div>
      </>
    );
  } else if (step === 'unit') {
    body = (
      <>
        <OnboardingStar className="onboarding-star--question" />
        <p className="onboarding__count">{t('onboarding.question', { step: question + 1, total: QUESTIONS.length })}</p>
        <h1 className="onboarding__title" ref={heading} tabIndex={-1}>
          {t('onboarding.unit.title')}
        </h1>
        <p className="onboarding__lead">{t('onboarding.unit.lead')}</p>
        <div className="onboarding-units" role="group" aria-label={t('settings.weightUnit')}>
          {WEIGHT_UNITS.map((option) => (
            <button
              key={option}
              type="button"
              className="onboarding-glass onboarding-unit"
              aria-pressed={option === unit}
              onClick={() => {
                setUnit(option);
                setReminded(false);
              }}
            >
              <span className="onboarding-unit__symbol">{t(`unit.${option}`)}</span>
              <span className="onboarding-unit__name">{t(`unit.${option}.name`)}</span>
            </button>
          ))}
        </div>
      </>
    );
  } else {
    body = (
      <>
        <OnboardingStar className="onboarding-star--done" />
        <h1 className="onboarding__title onboarding__title--hero" ref={heading} tabIndex={-1}>
          {greeting ? t('onboarding.done.named', { name: greeting }) : t('onboarding.done.title')}
        </h1>
        {target !== null && unit !== null ? (
          <p className="onboarding__summary">
            {t('onboarding.done.summary', { target, unit: t(`unit.${unit}.name`) })}
          </p>
        ) : null}
        <p className="onboarding__lead onboarding__lead--done">{t('onboarding.done.body')}</p>
      </>
    );
  }

  return (
    <div className="onboarding" data-step={step}>
      <div className="onboarding__scroll" data-scroll-port ref={scroller}>
        <div className="onboarding__page">
          {question >= 0 ? (
            <div className="onboarding__bar">
              <button type="button" className="onboarding-glass onboarding__back" onClick={back} aria-label={t('common.back')}>
                <ChevronLeftIcon size={24} />
              </button>
              {/* Where in the flow this page stands: decoration beside «Frage 1 von 2». */}
              <div className="onboarding__dots" aria-hidden="true">
                {ORDER.slice(0, 3).map((entry) => (
                  <i key={entry} className="onboarding__dot" data-current={entry === step ? '' : undefined} />
                ))}
              </div>
            </div>
          ) : null}

          <div className="onboarding__body">{body}</div>

          <div className="onboarding__foot">
            {/* Why the button waits, once it has been asked; and a save that failed. */}
            <p className="onboarding__hint" role="status">
              {failed && step === 'done' ? t('onboarding.failed') : reminded && waitingFor !== null ? waitingFor : ''}
            </p>
            {step === 'welcome' ? (
              <p className="onboarding__note">
                <LockIcon size={18} />
                {t('onboarding.welcome.local')}
              </p>
            ) : null}
            {step === 'done' ? <p className="onboarding__note">{t('onboarding.done.next')}</p> : null}
            <button
              type="button"
              className="onboarding__button"
              data-waiting={waitingFor !== null ? '' : undefined}
              aria-disabled={waitingFor !== null || undefined}
              aria-describedby={waitingFor !== null ? 'onboarding-waiting' : undefined}
              onClick={advance}
            >
              {buttonLabel}
            </button>
            {/* The reason, for a reader that does not see the button's look. */}
            {waitingFor !== null ? (
              <span id="onboarding-waiting" className="visually-hidden">
                {waitingFor}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function Point({ icon, title, body, up = false }: { icon: ReactNode; title: string; body: string; up?: boolean }) {
  return (
    <li className="onboarding-point">
      <span className="onboarding-point__icon" data-up={up ? '' : undefined} aria-hidden="true">
        {icon}
      </span>
      <span className="onboarding-point__text">
        <strong className="onboarding-point__title">{title}</strong>
        <span className="onboarding-point__body">{body}</span>
      </span>
    </li>
  );
}
