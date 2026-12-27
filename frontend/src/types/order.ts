import type { MenuItem } from "./menu";
import type { AmountDue, Transaction } from "./payment";

export type OrderType = "takeaway" | "dine_in";

// new -> preparing -> ready -> completed. Only a new order can be cancelled.
export type OrderStatus =
  "new" | "preparing" | "ready" | "completed" | "cancelled";

// One line in the cashier's cart, before the order is sent
export interface CartLine {
  item: MenuItem;
  quantity: number;
}

// Money from the server is in cents: 350 means $3.50
export interface OrderItem {
  order_item_id: number;
  item_id: number;
  item_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
}

export interface Order {
  order_id: number;
  order_number: string;
  order_type: OrderType;
  status: OrderStatus;
  total_cents: number;
  amount_due: AmountDue;
  created_at: string;
  items: OrderItem[];
  // The payment that paid the order, or null before payment
  payment: Transaction | null;
}
