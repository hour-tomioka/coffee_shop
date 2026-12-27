import { useEffect, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { CircleCheck, Plus, Printer } from "lucide-react";
import { getReceipt, markReceiptPrinted } from "../../api/receiptApi";
import type { Order } from "../../types/order";
import type { Transaction } from "../../types/payment";
import type { Receipt } from "../../types/receipt";
import { formatAmount } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";
import ReceiptView from "../receipt/ReceiptView";

interface Props {
  order: Order;
  transaction: Transaction;
  onNewOrder: () => void;
}

// Shown after the payment: "Payment successful", then the receipt
export default function PaymentSuccess({
  order,
  transaction,
  onNewOrder,
}: Props) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    let active = true;
    getReceipt(order.order_id)
      .then((data) => active && setReceipt(data))
      .catch((err) => active && setError(getErrorMessage(err)));
    return () => {
      active = false;
    };
  }, [order.order_id]);

  async function handlePrint() {
    if (!receipt) return;
    setPrinting(true);
    setError("");
    try {
      const counted = await markReceiptPrinted(receipt.receipt_id);
      // Show the new count ("REPRINT") before the print dialog opens
      flushSync(() => setReceipt(counted));
      window.print();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPrinting(false);
    }
  }

  return (
    <aside className="card flex animate-slide-in flex-col p-5 lg:sticky lg:top-6 lg:h-[calc(100vh-8.5rem)]">
      <div
        className="rounded-3xl bg-success-light px-4 py-5 text-center text-success"
        role="status"
      >
        <span className="relative mx-auto grid size-18 animate-pop place-items-center rounded-full bg-success text-white shadow-lg shadow-success/30">
          {/* A soft ring that grows out once */}
          <span
            className="absolute inset-0 animate-ping rounded-full bg-success/40"
            style={{ animationIterationCount: 2 }}
            aria-hidden
          />
          <CircleCheck
            className="check-draw relative"
            size={44}
            strokeWidth={2}
            aria-hidden
          />
        </span>
        <h2 className="mt-3 animate-rise text-2xl font-bold [animation-delay:250ms]">
          Payment successful
        </h2>
        <p className="animate-rise text-espresso [animation-delay:350ms]">
          {transaction.method === "khqr" ? "Paid by KHQR" : "Paid in cash"}:{" "}
          <strong>
            {formatAmount(transaction.amount, transaction.currency)}
          </strong>
        </p>
        {transaction.method === "cash" && (
          <p className="mt-3 animate-rise rounded-full bg-white py-2 text-xl font-bold text-espresso [animation-delay:450ms]">
            Change:{" "}
            {formatAmount(transaction.change_amount ?? 0, transaction.currency)}
          </p>
        )}
      </div>

      <div className="mt-4 grid min-h-40 flex-1 justify-items-center overflow-y-auto rounded-3xl border border-latte bg-cream/50 p-3">
        {receipt ? (
          <div className="h-fit animate-rise rounded-xl bg-white p-3 shadow-sm [animation-delay:500ms]">
            <ReceiptView receipt={receipt} />
          </div>
        ) : (
          !error && <p className="self-center">Loading receipt...</p>
        )}
      </div>

      {error && (
        <p className="mt-3 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          className="btn-light flex items-center justify-center gap-2 py-3 font-semibold"
          onClick={handlePrint}
          disabled={!receipt || printing}
        >
          <Printer size={18} aria-hidden />
          {receipt && receipt.print_count > 0 ? "Print again" : "Print receipt"}
        </button>
        <button
          className="btn flex items-center justify-center gap-2"
          onClick={onNewOrder}
        >
          <Plus size={18} aria-hidden />
          New order
        </button>
      </div>

      {/* Only this is printed. The rest of the app is hidden when printing. */}
      {receipt &&
        createPortal(
          <div className="hidden print:block">
            <ReceiptView receipt={receipt} />
          </div>,
          document.body,
        )}
    </aside>
  );
}
