import type { Receipt } from "../../types/receipt";
import {
  formatAmount,
  formatCents,
  formatKhr,
} from "../../utils/formatCurrency";

// An 80 mm receipt. The same layout is shown on screen and printed.
export default function ReceiptView({ receipt }: { receipt: Receipt }) {
  const { shop, order, payment } = receipt;
  const issued = new Date(receipt.issued_at);

  return (
    <div className="w-[72mm] bg-white text-[12px] leading-snug text-black">
      <div className="text-center">
        <strong className="block text-base uppercase">{shop.name}</strong>
        {receipt.print_count > 1 && (
          <span className="mt-1 inline-block border border-black px-2 text-[11px] font-bold">
            REPRINT
          </span>
        )}
      </div>

      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 border-t border-dashed border-black pt-2">
        <dt>Receipt</dt>
        <dd className="text-right">{receipt.receipt_number}</dd>
        <dt>Date</dt>
        <dd className="text-right">
          {issued.toLocaleDateString("en-GB")}{" "}
          {issued.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </dd>
        <dt>Order</dt>
        <dd className="text-right font-bold">
          #{order.order_number.split("-").pop()} ·{" "}
          {order.order_type === "takeaway" ? "Takeaway" : "Dine in"}
        </dd>
        {receipt.cashier && (
          <>
            <dt>Cashier</dt>
            <dd className="text-right">{receipt.cashier}</dd>
          </>
        )}
      </dl>

      <table className="mt-2 w-full border-t border-dashed border-black">
        <thead>
          <tr className="text-left">
            <th className="pt-2 font-semibold">Item</th>
            <th className="pt-2 text-center font-semibold">Qty</th>
            <th className="pt-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((line, index) => (
            <tr key={index} className="align-top">
              <td className="py-0.5 pr-1">
                {line.item_name}
                <span className="block text-[10px]">
                  {formatCents(line.unit_price_cents)} each
                </span>
              </td>
              <td className="py-0.5 text-center">{line.quantity}</td>
              <td className="py-0.5 text-right">
                {formatCents(line.line_total_cents)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-2 border-t border-dashed border-black pt-2">
        <div className="flex justify-between text-sm font-bold">
          <span>Total (USD)</span>
          <span>{formatCents(receipt.total.USD)}</span>
        </div>
        <div className="flex justify-between text-sm font-bold">
          <span>Total (KHR)</span>
          <span>{formatKhr(receipt.total.KHR)}</span>
        </div>
        <div className="flex justify-between text-[10px]">
          <span>Rate</span>
          <span>$1 = {formatKhr(payment.exchange_rate)}</span>
        </div>
      </div>

      <div className="mt-2 border-t border-dashed border-black pt-2">
        <div className="flex justify-between">
          <span>Paid by</span>
          <span className="font-bold">
            {payment.method === "khqr" ? "KHQR (Bakong)" : "Cash"}{" "}
            {payment.currency}
          </span>
        </div>
        {payment.method === "cash" ? (
          <>
            <div className="flex justify-between">
              <span>Received</span>
              <span>
                {formatAmount(payment.received_amount ?? 0, payment.currency)}
              </span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Change</span>
              <span>
                {formatAmount(payment.change_amount ?? 0, payment.currency)}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-between">
              <span>Amount</span>
              <span>{formatAmount(payment.amount, payment.currency)}</span>
            </div>
            {payment.bakong_ref && (
              <div className="flex justify-between">
                <span>Bakong ref</span>
                <span>{payment.bakong_ref}</span>
              </div>
            )}
          </>
        )}
      </div>

      {(shop.wifi_password || shop.footer) && (
        <div className="mt-2 border-t border-dashed border-black pt-2 text-center">
          {shop.wifi_password && (
            <p>
              WiFi password: <strong>{shop.wifi_password}</strong>
            </p>
          )}
          {shop.footer && <p className="mt-1 font-semibold">{shop.footer}</p>}
        </div>
      )}
    </div>
  );
}
