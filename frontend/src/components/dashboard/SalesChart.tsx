import { useState } from "react";
import type { Dashboard } from "../../types/dashboard";
import { formatCents } from "../../utils/formatCurrency";

interface Props {
  sales: Dashboard["sales"];
  // "hour" for today, "day" for 7 or 30 days
  unit: "hour" | "day";
}

const PLOT_HEIGHT = 220;

// Sales over time as columns. One series, so no legend: the title says it.
export default function SalesChart({ sales, unit }: Props) {
  const [active, setActive] = useState<number | null>(null);

  const maxCents = Math.max(0, ...sales.map((s) => s.revenue_cents));
  const ticks = niceTicks(maxCents);
  const top = ticks[ticks.length - 1] || 1;
  const peak = sales.findIndex((s) => s.revenue_cents === maxCents);
  // Show fewer labels when there are many bars, so they never overlap
  const labelEvery = sales.length > 20 ? 5 : sales.length > 10 ? 2 : 1;

  if (maxCents === 0) {
    return (
      <p className="grid h-[220px] place-items-center rounded-3xl border-2 border-dashed border-latte/60 text-center">
        No sales in this period yet.
      </p>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        {/* Y axis: clean dollar amounts */}
        <div
          className="relative w-12 shrink-0 text-right text-xs text-espresso/60"
          style={{ height: PLOT_HEIGHT }}
          aria-hidden
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {formatTick(tick)}
            </span>
          ))}
        </div>

        <div className="relative flex-1" style={{ height: PLOT_HEIGHT }}>
          {/* Hairline grid lines */}
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute inset-x-0 h-px bg-latte/30"
              style={{ bottom: `${(tick / top) * 100}%` }}
              aria-hidden
            />
          ))}

          <div
            className="absolute inset-0 flex items-end"
            onMouseLeave={() => setActive(null)}
            aria-hidden
          >
            {sales.map((bucket, index) => {
              const height = (bucket.revenue_cents / top) * 100;
              const isActive = active === index;

              return (
                // The whole column is the hover target, bigger than the bar
                <div
                  key={bucket.start}
                  className="relative flex h-full flex-1 cursor-default items-end justify-center"
                  onMouseEnter={() => setActive(index)}
                >
                  {bucket.revenue_cents > 0 && (
                    <div
                      className={`w-[70%] max-w-6 origin-bottom animate-grow-y rounded-t-[4px] transition-colors duration-150 ${
                        isActive ? "bg-espresso" : "bg-coffee"
                      }`}
                      style={{
                        height: `${height}%`,
                        animationDelay: `${Math.min(index, 30) * 20}ms`,
                      }}
                    />
                  )}

                  {/* Only the best bar gets its value written on it */}
                  {index === peak && active === null && (
                    <span
                      className="absolute -translate-y-1 text-xs font-bold whitespace-nowrap"
                      style={{ bottom: `${height}%` }}
                    >
                      {formatCents(bucket.revenue_cents)}
                    </span>
                  )}

                  {isActive && (
                    <div
                      className="pointer-events-none absolute z-10 mb-2 w-max animate-fade-in rounded-2xl bg-espresso px-3 py-2 text-sm text-white shadow-lg"
                      style={{ bottom: `${Math.max(height, 0)}%` }}
                    >
                      <strong className="block">{bucket.label}</strong>
                      {formatCents(bucket.revenue_cents)} · {bucket.orders}{" "}
                      {bucket.orders === 1 ? "order" : "orders"}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* X axis */}
      <div className="ml-14 flex text-xs text-espresso/60" aria-hidden>
        {sales.map((bucket, index) => (
          <span
            key={bucket.start}
            className="flex-1 pt-2 text-center whitespace-nowrap"
          >
            {index % labelEvery === 0 ? bucket.label : ""}
          </span>
        ))}
      </div>

      {/* The same numbers as a table, for screen readers */}
      <table className="sr-only">
        <caption>Sales by {unit}</caption>
        <thead>
          <tr>
            <th>{unit === "hour" ? "Hour" : "Day"}</th>
            <th>Sales</th>
            <th>Orders</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((bucket) => (
            <tr key={bucket.start}>
              <td>{bucket.label}</td>
              <td>{formatCents(bucket.revenue_cents)}</td>
              <td>{bucket.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Round axis steps: $0, $5, $10... about 4 lines
function niceTicks(maxCents: number): number[] {
  if (maxCents <= 0) return [0];
  const rough = maxCents / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ??
    10 * power;
  const ticks: number[] = [];
  for (let tick = 0; tick < maxCents + step; tick += step) ticks.push(tick);
  return ticks;
}

function formatTick(cents: number) {
  const dollars = cents / 100;
  if (dollars >= 10000) return `$${Math.round(dollars / 1000)}K`;
  return `$${dollars.toLocaleString("en-US", { maximumFractionDigits: dollars < 10 ? 2 : 0 })}`;
}
