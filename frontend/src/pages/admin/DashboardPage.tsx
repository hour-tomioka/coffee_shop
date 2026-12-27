import { useEffect, useState, type ReactNode } from "react";
import {
  CircleX,
  DollarSign,
  Package,
  Receipt,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { getDashboard } from "../../api/dashboardApi";
import PaymentSplit from "../../components/dashboard/PaymentSplit";
import QueueNow from "../../components/dashboard/QueueNow";
import RecentOrders from "../../components/dashboard/RecentOrders";
import SalesChart from "../../components/dashboard/SalesChart";
import StatTile from "../../components/dashboard/StatTile";
import TopItems from "../../components/dashboard/TopItems";
import { useAuth } from "../../context/AuthContext";
import type { Dashboard, DashboardPeriod } from "../../types/dashboard";
import { formatCents } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";

// Load new numbers this often while the page is open
const REFRESH_MS = 60_000;

const periods: { value: DashboardPeriod; label: string; before: string }[] = [
  { value: "today", label: "Today", before: "yesterday" },
  { value: "7d", label: "7 days", before: "the 7 days before" },
  { value: "30d", label: "30 days", before: "the 30 days before" },
];

export default function DashboardPage() {
  const { staff } = useAuth();
  const [period, setPeriod] = useState<DashboardPeriod>("today");
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    function load() {
      setLoading(true);
      getDashboard(period)
        .then((result) => {
          if (!active) return;
          setData(result);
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
  }, [period, reloadKey]);

  const before = periods.find((p) => p.value === period)?.before;
  const kpis = data?.kpis;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-espresso/70">
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <h1>Hello, {staff?.full_name?.split(" ")[0] ?? "there"}</h1>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex gap-1 rounded-full bg-white p-1"
            role="group"
            aria-label="Time period"
          >
            {periods.map((p) => (
              <button
                key={p.value}
                className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
                  period === p.value ? "bg-coffee text-white" : "hover:bg-cream"
                }`}
                onClick={() => setPeriod(p.value)}
                aria-pressed={period === p.value}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            className="btn-icon size-11"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh"
            title="Refresh"
            disabled={loading}
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
              aria-hidden
            />
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-4 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}

      {!data ? (
        !error && <p className="mt-8">Loading...</p>
      ) : (
        // A new key replays the animations when the period changes
        <div key={period} className="mt-6 grid gap-6">
          <section
            className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Key numbers"
          >
            <div style={{ "--i": 0 } as React.CSSProperties}>
              <StatTile
                label="Sales"
                value={formatCents(kpis!.revenue_cents)}
                icon={DollarSign}
                current={kpis!.revenue_cents}
                previous={kpis!.previous.revenue_cents}
                previousLabel={before}
              />
            </div>
            <div style={{ "--i": 1 } as React.CSSProperties}>
              <StatTile
                label="Orders"
                value={String(kpis!.orders)}
                icon={Receipt}
                current={kpis!.orders}
                previous={kpis!.previous.orders}
                previousLabel={before}
              />
            </div>
            <div style={{ "--i": 2 } as React.CSSProperties}>
              <StatTile
                label="Average order"
                value={formatCents(kpis!.avg_order_cents)}
                icon={ShoppingBag}
                current={kpis!.avg_order_cents}
                previous={kpis!.previous.avg_order_cents}
                previousLabel={before}
              />
            </div>
            <div style={{ "--i": 3 } as React.CSSProperties}>
              <StatTile
                label="Items sold"
                value={String(kpis!.items_sold)}
                icon={Package}
                current={kpis!.items_sold}
                previous={kpis!.previous.items_sold}
                previousLabel={before}
              />
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-3">
            <Panel
              className="xl:col-span-2"
              title={period === "today" ? "Sales by hour" : "Sales by day"}
              note="Paid orders, in USD"
            >
              <SalesChart
                sales={data.sales}
                unit={period === "today" ? "hour" : "day"}
              />
            </Panel>

            <Panel title="Payment methods" note="Share of sales">
              <PaymentSplit payments={data.payments} />
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-latte/40 pt-4 text-center">
                <div>
                  <strong className="block text-xl">
                    {data.order_types.takeaway}
                  </strong>
                  <span className="text-sm">Takeaway</span>
                </div>
                <div>
                  <strong className="block text-xl">
                    {data.order_types.dine_in}
                  </strong>
                  <span className="text-sm">Dine in</span>
                </div>
              </div>
              {kpis!.cancelled > 0 && (
                <p className="mt-4 flex items-center justify-center gap-2 text-sm text-danger">
                  <CircleX size={16} aria-hidden />
                  {kpis!.cancelled} cancelled{" "}
                  {kpis!.cancelled === 1 ? "order" : "orders"}
                </p>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Panel title="Best sellers" note="By number sold">
              <TopItems items={data.top_items} />
            </Panel>

            <div className="grid content-start gap-6 xl:col-span-2">
              <Panel title="Queue right now" note="Paid orders waiting">
                <QueueNow queue={data.queue} />
              </Panel>
              <Panel title="Recent orders">
                <RecentOrders orders={data.recent_orders} />
              </Panel>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Panel({
  title,
  note,
  className = "",
  children,
}: {
  title: string;
  note?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`card animate-rise p-6 ${className}`}>
      <header className="mb-5">
        <h2 className="text-xl font-bold">{title}</h2>
        {note && <p className="text-sm text-espresso/70">{note}</p>}
      </header>
      {children}
    </section>
  );
}
