export const numeric = (s: string) =>
  /^(?:\d+([.,]\d*)?|[.,]\d+)$/.test(s.trim()) ? Number(s.replace(',', '.')) : NaN;
export function Field({
  label,
  value,
  change,
  unit = '',
  text = false,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  unit?: string;
  text?: boolean;
}) {
  return (
    <label className="food-row">
      <span className="stretch">{label}</span>
      <input
        maxLength={text ? 120 : 13}
        inputMode={text ? 'text' : 'decimal'}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {unit}
    </label>
  );
}
export function Choices<T extends string | number>({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T | undefined;
  change(value: T): void;
}) {
  return (
    <div className="goal-choices" role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        {options.map(([v, text]) => (
          <button key={v} aria-pressed={value === v} onClick={() => change(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
