import { useId } from "react";
import type { VisitFilterValue } from "@/hooks/useFilters";

const options = [
  ["all", "הכל"],
  ["visited", "ביקרתי"],
  ["unvisited", "טרם ביקרתי"],
] as const;

export function VisitFilter({ value, onChange }: {
  value: VisitFilterValue;
  onChange: (value: VisitFilterValue) => void;
}) {
  const name = useId();
  return (
    <fieldset className="mt-4 border-t border-border pt-2">
      <legend className="text-xs text-muted-foreground">ביקורים בדרכון</legend>
      <div className="flex flex-wrap gap-1">
        {options.map(([option, label]) => (
          <label key={option} className="relative cursor-pointer">
            <input type="radio" className="peer absolute inset-0 size-full cursor-pointer opacity-0" name={name} value={option} checked={option === value} onChange={() => onChange(option)} />
            <span className="flex min-h-11 items-center rounded-full px-2.5 text-xs font-medium text-foreground peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
