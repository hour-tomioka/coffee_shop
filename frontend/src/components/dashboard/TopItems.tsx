import type { Dashboard } from "../../types/dashboard";
import { formatCents } from "../../utils/formatCurrency";

// Best sellers as bars. One color: only the length matters.
export default function TopItems({ items }: { items: Dashboard["top_items"] }) {
  if (items.length === 0) {
    return (
      <p className="py-6 text-center">No items sold in this period yet.</p>
    );
  }

  const most = items[0].quantity;

  return (
    <ol className="grid gap-4">
      {items.map((item, index) => (
        <li key={item.item_name}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">
              <span className="mr-2 text-espresso/50">{index + 1}</span>
              {item.item_name}
            </span>
            <span className="text-sm text-espresso/70">
              {formatCents(item.revenue_cents)}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-2.5 flex-1">
              <div
                className="h-full origin-left animate-grow-x rounded-r-[4px] bg-coffee"
                style={{
                  width: `${(item.quantity / most) * 100}%`,
                  animationDelay: `${index * 80}ms`,
                }}
              />
            </div>
            <span className="w-12 text-right text-sm font-bold">
              {item.quantity} sold
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
