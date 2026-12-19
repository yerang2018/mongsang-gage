"use client";

// 해몽 전 질문용 선택 칩. 하나만 고르고, 다시 누르면 선택이 풀려요 (질문은 모두 건너뛸 수 있어요)
export default function ChoiceChips<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  options: readonly T[];
  value: T | "";
  onChange: (v: T | "") => void;
}) {
  return (
    <fieldset className="mt-6">
      <legend className="text-sm font-medium text-white/85">
        {label} {hint && <span className="font-normal text-white/60">{hint}</span>}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const on = value === o;
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(on ? "" : o)}
              className={`min-h-11 rounded-full border px-4 text-sm break-keep active:scale-[0.98] ${on ? "border-moon bg-moon font-bold text-night" : "border-white/20 bg-white/5 text-white/80"}`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
