import { useEffect, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Banknote,
  LoaderCircle,
  QrCode,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { getTransaction, payCash, startKhqr } from "../../api/paymentApi";
import type { Order } from "../../types/order";
import type { Currency, PaymentMethod, Transaction } from "../../types/payment";
import { formatAmount, formatKhr, toCents } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";

interface Props {
  order: Order;
  onPaid: (transaction: Transaction) => void;
  // Go back to the cart. The unpaid order is cancelled.
  onBack: () => Promise<void>;
}

// Ask the server about the KHQR this often
const CHECK_MS = 3000;

// Notes the customer often pays with
const NOTES: Record<Currency, number[]> = {
  USD: [500, 1000, 2000, 5000, 10000],
  KHR: [10000, 20000, 50000, 100000, 200000],
};

const methods: { value: PaymentMethod; label: string; icon: LucideIcon }[] = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "khqr", label: "KHQR", icon: QrCode },
];

const currencies: Currency[] = ["USD", "KHR"];

export default function PaymentPanel({ order, onPaid, onBack }: Props) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const due = order.amount_due[currency];

  function choose(next: { method?: PaymentMethod; currency?: Currency }) {
    if (next.method) setMethod(next.method);
    if (next.currency) setCurrency(next.currency);
    setError("");
  }

  async function handleBack() {
    setBusy(true);
    setError("");
    try {
      await onBack();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <aside className="card flex animate-slide-in flex-col p-5 lg:sticky lg:top-6 lg:min-h-[calc(100vh-8.5rem)]">
      <div className="flex min-h-11 items-center gap-3">
        <button
          className="grid size-11 cursor-pointer place-items-center rounded-full border border-latte hover:bg-cream"
          onClick={handleBack}
          disabled={busy}
          aria-label="Back to the order"
          title="Back to the order"
        >
          <ArrowLeft size={18} aria-hidden />
        </button>
        <div>
          <h2 className="text-xl font-bold leading-tight">Payment</h2>
          <span className="text-sm">
            Order #{order.order_number.split("-").pop()}
          </span>
        </div>
      </div>

      <div className="mt-4 rounded-3xl bg-cream p-5 text-center">
        <span className="text-sm">Total to pay</span>
        <strong className="block text-3xl">
          {formatAmount(due, currency)}
        </strong>
        <span className="text-sm">
          {currency === "USD"
            ? `= ${formatKhr(order.amount_due.KHR)}`
            : `= ${formatAmount(order.amount_due.USD, "USD")}`}{" "}
          · $1 = {formatKhr(order.amount_due.khr_per_usd)}
        </span>
      </div>

      <div
        className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-cream p-1"
        role="group"
        aria-label="Payment method"
      >
        {methods.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-full py-3 font-semibold transition-colors duration-200 ${
              method === value ? "bg-coffee text-white" : "hover:bg-white"
            }`}
            onClick={() => choose({ method: value })}
            aria-pressed={method === value}
            disabled={busy}
          >
            <Icon size={18} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div
        className="mt-3 grid grid-cols-2 rounded-full border border-coffee"
        role="group"
        aria-label="Currency"
      >
        {currencies.map((value) => (
          <button
            key={value}
            className={`cursor-pointer rounded-full py-2.5 font-semibold transition-colors duration-200 ${
              currency === value ? "bg-coffee text-white" : ""
            }`}
            onClick={() => choose({ currency: value })}
            aria-pressed={currency === value}
            disabled={busy}
          >
            {value === "USD" ? "USD ($)" : "KHR (៛)"}
          </button>
        ))}
      </div>

      {/* A new key resets the form when the method or currency changes */}
      {method === "cash" ? (
        <CashForm
          key={currency}
          order={order}
          currency={currency}
          due={due}
          busy={busy}
          setBusy={setBusy}
          setError={setError}
          onPaid={onPaid}
        />
      ) : (
        <KhqrBox
          key={currency}
          order={order}
          currency={currency}
          busy={busy}
          setBusy={setBusy}
          setError={setError}
          onPaid={onPaid}
        />
      )}

      {error && (
        <p className="mt-3 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}
    </aside>
  );
}

interface FormProps {
  order: Order;
  currency: Currency;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  setError: (message: string) => void;
  onPaid: (transaction: Transaction) => void;
}

function CashForm({
  order,
  currency,
  due,
  busy,
  setBusy,
  setError,
  onPaid,
}: FormProps & { due: number }) {
  const [text, setText] = useState("");

  // What the cashier typed, in cents (USD) or riel (KHR)
  const received =
    text === ""
      ? 0
      : currency === "USD"
        ? toCents(text)
        : Math.round(Number(text));
  const change = received - due;
  const notes = NOTES[currency].filter((note) => note > due).slice(0, 3);

  function fill(amount: number) {
    setText(currency === "USD" ? (amount / 100).toFixed(2) : String(amount));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onPaid(await payCash(order.order_id, currency, received));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-5 flex flex-1 animate-fade-in flex-col"
      onSubmit={handleSubmit}
    >
      <label htmlFor="cash-received" className="font-semibold">
        Cash received
      </label>
      <input
        id="cash-received"
        className="input mt-2 text-xl"
        type="number"
        inputMode="decimal"
        min={currency === "USD" ? "0.01" : "100"}
        step={currency === "USD" ? "0.01" : "100"}
        placeholder={currency === "USD" ? "0.00" : "0"}
        value={text}
        onChange={(e) => setText(e.target.value)}
        required
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-light" onClick={() => fill(due)}>
          Exact
        </button>
        {notes.map((note) => (
          <button
            key={note}
            type="button"
            className="btn-light"
            onClick={() => fill(note)}
          >
            {formatAmount(note, currency)}
          </button>
        ))}
      </div>

      <div className="mt-5 flex justify-between text-xl font-bold">
        <span>Change</span>
        <span className={change < 0 ? "text-danger" : ""}>
          {received === 0
            ? "-"
            : change < 0
              ? `${formatAmount(-change, currency)} short`
              : formatAmount(change, currency)}
        </span>
      </div>

      <button
        className="btn mt-auto flex items-center justify-center gap-3 py-4"
        type="submit"
        disabled={busy || received < due}
      >
        <Banknote size={20} aria-hidden />
        {busy ? "Saving..." : "Confirm cash payment"}
      </button>
    </form>
  );
}

function KhqrBox({
  order,
  currency,
  busy,
  setBusy,
  setError,
  onPaid,
}: FormProps) {
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const waiting = transaction?.status === "pending";
  const transactionId = transaction?.transaction_id;

  // While the QR is shown, ask the server if Bakong received the money
  useEffect(() => {
    if (!waiting || transactionId === undefined) return;

    let active = true;
    const check = setInterval(() => {
      getTransaction(transactionId)
        .then((latest) => {
          if (!active) return;
          setError("");
          if (latest.status === "paid") {
            onPaid(latest);
          } else {
            // Keep the QR text, which the server sends only once
            setTransaction((current) =>
              current ? { ...latest, qr: current.qr } : latest,
            );
          }
        })
        .catch((err) => active && setError(getErrorMessage(err)));
    }, CHECK_MS);

    return () => {
      active = false;
      clearInterval(check);
    };
  }, [waiting, transactionId, onPaid, setError]);

  // The countdown under the QR
  useEffect(() => {
    if (!waiting) return;
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(clock);
  }, [waiting]);

  async function makeQr() {
    setBusy(true);
    setError("");
    try {
      setTransaction(await startKhqr(order.order_id, currency));
      setNow(Date.now());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!transaction || !waiting) {
    return (
      <div className="mt-5 flex flex-1 animate-fade-in flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-latte p-6 text-center">
        <QrCode className="text-coffee" size={56} aria-hidden />
        {transaction?.status === "expired" && (
          <p role="status">This QR has expired. Make a new one.</p>
        )}
        {transaction?.status === "failed" && (
          <p className="animate-shake text-danger" role="alert">
            The payment did not go through. Make a new QR and try again.
          </p>
        )}
        {!transaction && (
          <p>The customer scans the QR with any Bakong or bank app.</p>
        )}
        <button
          className="btn flex items-center gap-2"
          onClick={makeQr}
          disabled={busy}
        >
          <QrCode size={18} aria-hidden />
          {busy ? "Making QR..." : transaction ? "New QR" : "Show KHQR"}
        </button>
      </div>
    );
  }

  const secondsLeft = transaction.expires_at
    ? Math.max(
        0,
        Math.round((new Date(transaction.expires_at).getTime() - now) / 1000),
      )
    : 0;

  return (
    <div className="mt-5 flex flex-1 flex-col items-center">
      <div className="animate-pop rounded-3xl border border-latte bg-white p-4 text-center shadow-sm">
        <span className="block text-sm font-bold tracking-widest text-coffee">
          KHQR
        </span>
        <QRCodeSVG
          className="mt-2"
          value={transaction.qr ?? ""}
          size={220}
          level="M"
          marginSize={2}
          title={`KHQR for ${formatAmount(transaction.amount, currency)}`}
        />
        <strong className="mt-2 block text-xl">
          {formatAmount(transaction.amount, currency)}
        </strong>
      </div>

      <p
        className="mt-4 flex items-center gap-2 font-semibold"
        role="status"
        aria-live="polite"
      >
        <LoaderCircle className="animate-spin" size={18} aria-hidden />
        Waiting for the customer to pay...
      </p>
      <p className="mt-1 flex items-center gap-1 text-sm">
        <Timer size={14} aria-hidden />
        {secondsLeft > 0
          ? `QR works for ${Math.floor(secondsLeft / 60)}:${String(
              secondsLeft % 60,
            ).padStart(2, "0")} more`
          : "Checking one last time..."}
      </p>
    </div>
  );
}
