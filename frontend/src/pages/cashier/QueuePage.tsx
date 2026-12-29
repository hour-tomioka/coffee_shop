import { useEffect, useState, type CSSProperties } from "react";
import {
  BellRing,
  Check,
  ChefHat,
  Clock,
  HandPlatter,
  Inbox,
  Play,
  RefreshCw,
  ShoppingBag,
  Utensils,
  X,
  type LucideIcon,
} from "lucide-react";
import { getQueue, updateOrderStatus } from "../../api/orderApi";
import type { Order, OrderStatus } from "../../types/order";
import { formatCents } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";

// Check for new orders this often
const REFRESH_MS = 15_000;

interface Column {
  status: OrderStatus;
  title: string;
  hint: string;
  icon: LucideIcon;
}

const columns: Column[] = [
  { status: "new", title: "New", hint: "Start or cancel", icon: Inbox },
  {
    status: "preparing",
    title: "Preparing",
    hint: "Mark ready",
    icon: ChefHat,
  },
  {
    status: "ready",
    title: "Ready",
    hint: "Give to customer",
    icon: BellRing,
  },
];

export default function QueuePage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [reloadKey, setReloadKey] = useState(0);
  // Phones and small tablets show one column at a time
  const [activeColumn, setActiveColumn] = useState<Column["status"]>("new");

  useEffect(() => {
    let active = true;

    function load() {
      getQueue()
        .then((list) => {
          if (!active) return;
          setOrders(list);
          setNow(Date.now());
          setError("");
        })
        .catch((err) => active && setError(getErrorMessage(err)))
        .finally(() => active && setLoading(false));
    }

    load();
    const timer = setInterval(load, REFRESH_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [reloadKey]);

  async function changeStatus(order: Order, status: OrderStatus) {
    if (
      status === "cancelled" &&
      !window.confirm(`Cancel order ${shortNumber(order.order_number)}?`)
    ) {
      return;
    }

    setBusyId(order.order_id);
    setError("");
    try {
      const saved = await updateOrderStatus(order.order_id, status);
      // Completed and cancelled orders leave the queue
      setOrders((list) =>
        saved.status === "completed" || saved.status === "cancelled"
          ? list.filter((o) => o.order_id !== saved.order_id)
          : list.map((o) => (o.order_id === saved.order_id ? saved : o)),
      );
    } catch (err) {
      setError(getErrorMessage(err));
      // Someone else may have changed it, so show the real queue
      setReloadKey((key) => key + 1);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1>Order queue</h1>
          <p className="mt-1">
            {orders.length} {orders.length === 1 ? "order" : "orders"} waiting
          </p>
        </div>
        <button
          className="btn-light flex items-center gap-2"
          onClick={() => setReloadKey((key) => key + 1)}
        >
          <RefreshCw size={16} aria-hidden />
          Refresh
        </button>
      </div>

      {error && (
        <p className="mt-4 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}

      {/* Phones and small tablets: tabs to pick a column. Big screens show all three. */}
      {!loading && (
        <nav
          className="sticky top-2 z-20 mt-5 grid grid-cols-3 gap-1 rounded-full bg-white p-1 shadow-sm lg:hidden"
          aria-label="Queue columns"
        >
          {columns.map(({ status, title, icon: Icon }) => {
            const count = orders.filter((o) => o.status === status).length;
            const active = activeColumn === status;
            return (
              <button
                key={status}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 py-2.5 text-sm font-semibold transition-colors duration-200 sm:text-base ${
                  active
                    ? status === "ready"
                      ? "bg-success text-white"
                      : "bg-coffee text-white"
                    : "hover:bg-cream"
                }`}
                onClick={() => setActiveColumn(status)}
                aria-pressed={active}
              >
                <Icon size={16} className="hidden sm:block" aria-hidden />
                {title}
                <span
                  key={count}
                  className={`grid size-6 animate-pop place-items-center rounded-full text-xs font-bold ${
                    active ? "bg-white text-espresso" : "bg-cream"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {loading ? (
        <p className="mt-6">Loading...</p>
      ) : (
        <div className="mt-4 grid items-start gap-6 lg:mt-6 lg:grid-cols-3">
          {columns.map((column) => {
            const list = orders.filter((o) => o.status === column.status);
            const Icon = column.icon;

            return (
              <section
                key={column.status}
                className={`rounded-3xl bg-white/60 p-3 sm:p-4 lg:block ${
                  activeColumn === column.status ? "animate-fade-in" : "hidden"
                }`}
                aria-labelledby={`queue-${column.status}`}
              >
                <header className="flex items-center gap-3 px-2 pb-4">
                  <span
                    className={`grid size-11 place-items-center rounded-full text-white ${
                      column.status === "ready" ? "bg-success" : "bg-coffee"
                    }`}
                  >
                    <Icon size={20} aria-hidden />
                  </span>
                  <div className="flex-1">
                    <h2
                      id={`queue-${column.status}`}
                      className="text-xl font-bold"
                    >
                      {column.title}
                    </h2>
                    <span className="text-sm">{column.hint}</span>
                  </div>
                  {/* The key makes the number pop when it changes */}
                  <span
                    key={list.length}
                    className="grid size-9 animate-pop place-items-center rounded-full bg-cream font-bold"
                  >
                    {list.length}
                  </span>
                </header>

                {list.length === 0 && (
                  <p className="animate-fade-in rounded-3xl border-2 border-dashed border-latte/60 py-8 text-center text-sm">
                    No orders
                  </p>
                )}

                {/* Cards rise in, also when an order moves to this column */}
                <ul className="stagger grid gap-4 md:grid-cols-2 lg:grid-cols-1">
                  {list.map((order, index) => (
                    <li
                      key={order.order_id}
                      style={{ "--i": index } as CSSProperties}
                    >
                      <OrderCard
                        order={order}
                        now={now}
                        busy={busyId === order.order_id}
                        onChangeStatus={(status) => changeStatus(order, status)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

interface OrderCardProps {
  order: Order;
  now: number;
  busy: boolean;
  onChangeStatus: (status: OrderStatus) => void;
}

function OrderCard({ order, now, busy, onChangeStatus }: OrderCardProps) {
  const minutes = Math.max(
    0,
    Math.floor((now - new Date(order.created_at).getTime()) / 60_000),
  );
  const TypeIcon = order.order_type === "takeaway" ? ShoppingBag : Utensils;

  return (
    <article
      className={`card p-5 transition-shadow duration-200 hover:shadow-md ${
        order.status === "ready" ? "ring-2 ring-success" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <strong className="block text-2xl">
            {shortNumber(order.order_number)}
          </strong>
          <span className="flex items-center gap-1 text-sm">
            <Clock size={14} aria-hidden />
            {minutes < 1 ? "Just now" : `${minutes} min ago`}
          </span>
        </div>
        <span className="flex items-center gap-1.5 rounded-full border border-latte px-3 py-1 text-sm font-semibold">
          <TypeIcon size={14} aria-hidden />
          {order.order_type === "takeaway" ? "Takeaway" : "Dine in"}
        </span>
      </div>

      <ul className="mt-4 grid gap-1 border-t border-latte/40 pt-3">
        {order.items.map((line) => (
          <li key={line.order_item_id} className="flex gap-3">
            <span className="min-w-8 font-bold">{line.quantity}×</span>
            <span>{line.item_name}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex justify-between border-t border-latte/40 pt-3 font-semibold">
        <span>Total</span>
        <span>{formatCents(order.total_cents)}</span>
      </div>

      <div className="mt-4 flex gap-2">
        {order.status === "new" && (
          <>
            <ActionButton
              icon={Play}
              label="Start"
              busy={busy}
              onClick={() => onChangeStatus("preparing")}
            />
            <button
              className="btn-light flex items-center gap-2 text-danger"
              onClick={() => onChangeStatus("cancelled")}
              disabled={busy}
            >
              <X size={16} aria-hidden />
              Cancel
            </button>
          </>
        )}
        {order.status === "preparing" && (
          <ActionButton
            icon={Check}
            label="Mark ready"
            busy={busy}
            onClick={() => onChangeStatus("ready")}
          />
        )}
        {order.status === "ready" && (
          <ActionButton
            icon={HandPlatter}
            label="Give to customer"
            busy={busy}
            green
            onClick={() => onChangeStatus("completed")}
          />
        )}
      </div>
    </article>
  );
}

interface ActionButtonProps {
  icon: LucideIcon;
  label: string;
  busy: boolean;
  // Green for the last step, handing the order to the customer
  green?: boolean;
  onClick: () => void;
}

function ActionButton({
  icon: Icon,
  label,
  busy,
  green = false,
  onClick,
}: ActionButtonProps) {
  return (
    <button
      className={`btn flex flex-1 items-center justify-center gap-2 py-2.5 ${
        green ? "bg-success hover:bg-success/90 disabled:hover:bg-success" : ""
      }`}
      onClick={onClick}
      disabled={busy}
    >
      <Icon size={18} aria-hidden />
      {busy ? "Saving..." : label}
    </button>
  );
}

// "20261226-007" -> "#007", the number the cashier calls out
function shortNumber(orderNumber: string) {
  return `#${orderNumber.split("-").pop()}`;
}
