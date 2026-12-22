import { useState, useRef } from 'react';
import { Sheet } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { ChevronDownIcon } from '../../components/Icons';
import { useToast } from '../../components/Toast';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { exerciseDisplayName } from '../../core/gym/catalogue';
import { copyName, planOfTemplate, templateGroups, type PlanTemplate } from '../../core/gym/templates';
import type { TrainingPlanRecord } from '../../core/model';
import { createTrainingPlan } from '../../storage/services/trainingPlanService';
import { MuscleDot } from '../gym/MuscleRows';
import { planCountText, planGroups } from './planSummary';

/**
 * «Vorlagen»: ready plans to take over, in three splits, each with the days
 * a week it suits. A closed card says
 * what is in it — how many exercises, what comes first, the groups they
 * train —, a tap shows the exercises, and only «Übernehmen» makes a plan.
 */
export function Templates({
  plans,
  onOpen,
}: {
  plans: readonly TrainingPlanRecord[];
  onOpen: (id: string) => void;
}) {
  const [open, show] = useState(false);
  const [selected, select] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const { language, w } = useWords();
  const toast = useToast(),
    t = useT();
  const close = () => {
    if (!lock.current) {
      show(false);
      select('');
    }
  };
  const label = (id: string) => exerciseDisplayName(id, id, language);
  const linesOf = (template: PlanTemplate) =>
    template.exercises.map((exerciseId, order) => ({ exerciseId, name: label(exerciseId), order }));
  async function adopt(template: PlanTemplate) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const name = copyName(
        template.names[language],
        plans.map((p) => p.name),
        w('copyNumber'),
      );
      const plan = await createTrainingPlan({ name, exercises: linesOf(template) });
      show(false);
      select('');
      onOpen(plan.id);
    } catch {
      toast({ message: t('error.action') });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const card = (template: PlanTemplate) => {
    const name = template.names[language];
    const active = selected === name;
    const same = planOfTemplate(template, plans);
    return (
      <section key={name} className="template">
        <button
          className="template-toggle"
          aria-expanded={active}
          onClick={(e) => {
            select(active ? '' : name);
            const target = e.currentTarget;
            if (!active)
              requestAnimationFrame(() => target.closest('section')?.scrollIntoView({ block: 'nearest' }));
          }}
        >
          <span className="plan-card__main">
            <span className="plan-card__name">{name}</span>
            <span className="plan-card__meta">
              {planCountText(template.exercises.length, t)} · {w(template.focus)}
            </span>
            <span className="plan-card__groups">
              {planGroups({ exercises: linesOf(template) }, new Map()).map((group) => (
                <span key={group} className="plan-card__group">
                  <MuscleDot id={group} small />
                  {t(MUSCLE_LABEL_KEYS[group])}
                </span>
              ))}
            </span>
          </span>
          <ChevronDownIcon size={20} className="template-toggle__mark" />
        </button>
        {active && (
          <div className="template-contents">
            <ol>
              {template.exercises.map((id, i) => (
                <li key={id}>
                  <span>{i + 1}</span>
                  {label(id)}
                </li>
              ))}
            </ol>
            {same && (
              <button
                className="plans-place__new"
                disabled={busy}
                onClick={() => {
                  close();
                  onOpen(same.id);
                }}
              >
                {w('openSame')}
              </button>
            )}
            <button className="start-button start-button--block" disabled={busy} onClick={() => void adopt(template)}>
              {same ? w('adoptCopy') : w('adoptPlan')}
            </button>
          </div>
        )}
      </section>
    );
  };
  return (
    <>
      <button className="plans-place__new" onClick={() => show(true)}>
        {w('templates')}
      </button>
      <Sheet open={open} title={w('templates')} onClose={close}>
        {templateGroups.map((group) => (
          <section key={group.title} className="templates">
            <h3 className="place__label">
              {w(group.title)}
              <small>{w(group.days)}</small>
            </h3>
            {group.templates.map(card)}
          </section>
        ))}
      </Sheet>
    </>
  );
}
