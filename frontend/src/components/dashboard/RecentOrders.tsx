import type { CSSProperties } from "react";
import type { Dashboard } from "../../types/dashboard";
import type { OrderStatus } from "../../types/order";
import { formatCents } from "../../utils/formatCurrency";

// Status words always shown with the color, never color alone
const statusStyle: Record<OrderStatus, string> = {
  new: "bg-cream text-espresso",
  preparing: "bg-cream text-coffee",
  ready: "bg-success-light text-success",
  completed: "bg-success-light text-success",
  cancelled: "bg-danger/10 text-danger",
};

const statusLabel: Record<OrderStatus, string> = {
  new: "New",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function RecentOrders({
  orders,
}: {
  orders: Dashboard["recent_orders"];
}) {
  if (orders.length === 0) {
    return <p className="py-6 text-center">No orders yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left">
        <thead>
          <tr className="border-b border-latte/60 text-sm text-espresso/70">
            <th className="pb-2 font-semibold">Order</th>
            <th className="pb-2 font-semibold">Time</th>
            <th className="pb-2 font-semibold">Paid by</th>
            <th className="pb-2 font-semibold">Status</th>
            <th className="pb-2 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody className="stagger">
          {orders.map((order, index) => (
            <tr
              key={order.order_id}
              className="border-b border-latte/30 transition-colors last:border-0 hover:bg-cream/60"
              style={{ "--i": index } as CSSProperties}
            >
              <td className="py-3 font-bold">
                #{order.order_number.split("-").pop()}
                <span className="block text-xs font-normal text-espresso/60">
                  {order.order_type === "takeaway" ? "Takeaway" : "Dine in"}
                </span>
              </td>
              <td className="py-3 text-sm">
                {new Date(order.created_at).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </td>
              <td className="py-3 text-sm">
                {order.method === "khqr"
                  ? "KHQR"
                  : order.method === "cash"
                    ? "Cash"
                    : "-"}
              </td>
              <td className="py-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[order.status]}`}
                >
                  {statusLabel[order.status]}
                </span>
              </td>
              <td className="py-3 text-right font-semibold">
                {formatCents(order.total_cents)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
