/** A row of buttons where one is always chosen. */
export function Choices<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <span className="mb-1 block text-[15px] font-medium">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className="chip">
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
