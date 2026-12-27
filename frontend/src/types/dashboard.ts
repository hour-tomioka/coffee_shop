import type { OrderStatus, OrderType } from "./order";
import type { PaymentMethod } from "./payment";

export type DashboardPeriod = "today" | "7d" | "30d";

// All money is in USD cents
export interface DashboardTotals {
  revenue_cents: number;
  orders: number;
  avg_order_cents: number;
  items_sold: number;
}

export interface Dashboard {
  period: DashboardPeriod;
  from: string;
  to: string;
  kpis: DashboardTotals & {
    cancelled: number;
    // The same length of time just before, to compare
    previous: DashboardTotals;
  };
  // One bar per hour (today) or per day (7 or 30 days)
  sales: {
    label: string;
    start: string;
    revenue_cents: number;
    orders: number;
  }[];
  payments: Record<
    PaymentMethod,
    { orders: number; revenue_cents: number; usd: number; khr: number }
  >;
  order_types: Record<OrderType, number>;
  top_items: { item_name: string; quantity: number; revenue_cents: number }[];
  queue: { new: number; preparing: number; ready: number };
  recent_orders: {
    order_id: number;
    order_number: string;
    order_type: OrderType;
    status: OrderStatus;
    total_cents: number;
    method: PaymentMethod | null;
    created_at: string;
  }[];
}
