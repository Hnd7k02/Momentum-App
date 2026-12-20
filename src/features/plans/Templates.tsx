import { useState, useRef } from 'react';
import { Sheet } from '../../components';
import { useToast } from '../../components/Toast';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { exerciseDisplayName } from '../../core/gym/catalogue';
import { copyName, templates } from '../../core/gym/templates';
import type { TrainingPlanRecord } from '../../core/model';
import { createTrainingPlan } from '../../storage/services/trainingPlanService';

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
  async function adopt(title: string, ids: readonly string[]) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const name = copyName(
        title,
        plans.map((p) => p.name),
        w('copyNumber'),
      );
      const plan = await createTrainingPlan({
        name,
        exercises: ids.map((exerciseId) => ({ exerciseId, name: label(exerciseId) })),
      });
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
  return (
    <>
      <button className="plans-place__new" onClick={() => show(true)}>
        {w('templates')}
      </button>
      <Sheet open={open} title={w('templates')} onClose={close}>
        <div className="templates">
          {templates.map(([name, focus, ids]) => {
            const active = selected === name;
            const same = plans.find((p) => p.name.trim().toLowerCase() === name.toLowerCase());
            return (
              <section key={name} className="template">
                <button
                  className="template-toggle"
                  aria-expanded={active}
                  onClick={(e) => {
                    select(active ? '' : name);
                    const target = e.currentTarget;
                    if (!active)
                      requestAnimationFrame(() => target.closest('section')?.scrollIntoView({ block: 'start' }));
                  }}
                >
                  <b>{name}</b>
                  <span>{w(focus)}</span>
                  <i aria-hidden="true">{active ? '−' : '+'}</i>
                </button>
                {active && (
                  <div className="template-contents">
                    <ol>
                      {ids.map((id, i) => (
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
                    <button
                      className="start-button start-button--block"
                      disabled={busy}
                      onClick={() => void adopt(name, ids)}
                    >
                      {same ? w('adoptCopy') : w('adoptPlan')}
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}
