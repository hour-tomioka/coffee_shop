import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: string;
  icon: LucideIcon;
  // Compare with the period before. Leave out to show no change line.
  current?: number;
  previous?: number;
  previousLabel?: string;
}

export default function StatTile({
  label,
  value,
  icon: Icon,
  current,
  previous,
  previousLabel,
}: Props) {
  return (
    <article className="card flex flex-col gap-3 p-5 transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{label}</h3>
        <span className="grid size-10 place-items-center rounded-full bg-cream text-coffee">
          <Icon size={20} aria-hidden />
        </span>
      </div>
      <strong className="text-3xl tracking-tight">{value}</strong>
      {current !== undefined && previous !== undefined && (
        <Change
          current={current}
          previous={previous}
          previousLabel={previousLabel}
        />
      )}
    </article>
  );
}

// "↑ 12% vs yesterday". Up is green, down is red, always with an icon and words.
function Change({
  current,
  previous,
  previousLabel,
}: {
  current: number;
  previous: number;
  previousLabel?: string;
}) {
  const against = previousLabel ? ` vs ${previousLabel}` : "";

  if (previous === 0) {
    return (
      <span className="flex items-center gap-1 text-sm text-espresso/70">
        <Minus size={14} aria-hidden />
        {current === 0 ? `No change${against}` : `Nothing to compare${against}`}
      </span>
    );
  }

  const percent = Math.round(((current - previous) / previous) * 100);
  const up = percent > 0;
  const same = percent === 0;
  const Icon = same ? Minus : up ? TrendingUp : TrendingDown;

  return (
    <span
      className={`flex items-center gap-1 text-sm font-semibold ${
        same ? "text-espresso/70" : up ? "text-success" : "text-danger"
      }`}
    >
      <Icon size={14} aria-hidden />
      {same ? "Same" : `${up ? "Up" : "Down"} ${Math.abs(percent)}%`}
      <span className="font-normal text-espresso/70">{against}</span>
    </span>
  );
}
