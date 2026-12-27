import { Banknote, QrCode, type LucideIcon } from "lucide-react";
import type { Dashboard } from "../../types/dashboard";
import type { PaymentMethod } from "../../types/payment";
import { formatCents } from "../../utils/formatCurrency";

// Fixed colors per method, so cash is always caramel and KHQR always blue
const methods: {
  key: PaymentMethod;
  label: string;
  icon: LucideIcon;
  bar: string;
}[] = [
  { key: "cash", label: "Cash", icon: Banknote, bar: "bg-chart-cash" },
  { key: "khqr", label: "KHQR", icon: QrCode, bar: "bg-chart-khqr" },
];

export default function PaymentSplit({
  payments,
}: {
  payments: Dashboard["payments"];
}) {
  const total = payments.cash.revenue_cents + payments.khqr.revenue_cents;

  if (total === 0) {
    return <p className="py-6 text-center">No payments in this period yet.</p>;
  }

  return (
    <div>
      {/* One stacked bar. The white gap separates the two parts. */}
      <div
        className="flex h-6 origin-left animate-grow-x gap-0.5 overflow-hidden rounded-[4px]"
        role="img"
        aria-label={methods
          .map(
            (m) =>
              `${m.label} ${Math.round((payments[m.key].revenue_cents / total) * 100)}%`,
          )
          .join(", ")}
      >
        {methods.map((m) =>
          payments[m.key].revenue_cents > 0 ? (
            <div
              key={m.key}
              className={m.bar}
              style={{ flexGrow: payments[m.key].revenue_cents }}
              title={`${m.label}: ${formatCents(payments[m.key].revenue_cents)}`}
            />
          ) : null,
        )}
      </div>

      {/* Legend with the numbers: names never rely on color alone */}
      <ul className="mt-5 grid gap-3">
        {methods.map(({ key, label, icon: Icon, bar }) => {
          const data = payments[key];
          const percent = Math.round((data.revenue_cents / total) * 100);

          return (
            <li key={key} className="flex items-center gap-3">
              <span
                className={`size-3 shrink-0 rounded-full ${bar}`}
                aria-hidden
              />
              <Icon size={18} className="shrink-0 text-coffee" aria-hidden />
              <div className="flex-1 leading-tight">
                <strong className="block">{label}</strong>
                <span className="text-sm text-espresso/70">
                  {data.orders} {data.orders === 1 ? "order" : "orders"}
                  {data.orders > 0 &&
                    ` · ${data.usd} in USD, ${data.khr} in KHR`}
                </span>
              </div>
              <div className="text-right leading-tight">
                <strong className="block">
                  {formatCents(data.revenue_cents)}
                </strong>
                <span className="text-sm text-espresso/70">{percent}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
