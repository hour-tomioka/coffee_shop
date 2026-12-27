import type { OrderType } from "./order";
import type { Currency, PaymentMethod } from "./payment";

// Payment amounts are in cents for USD and riel for KHR
export interface Receipt {
  receipt_id: number;
  receipt_number: string;
  print_count: number;
  issued_at: string;
  shop: {
    name: string;
    footer: string | null;
    wifi_password: string | null;
  };
  cashier: string | null;
  order: {
    order_id: number;
    order_number: string;
    order_type: OrderType;
    total_cents: number;
    items: {
      item_name: string;
      quantity: number;
      unit_price_cents: number;
      line_total_cents: number;
    }[];
  };
  payment: {
    method: PaymentMethod;
    currency: Currency;
    amount: number;
    received_amount: number | null;
    change_amount: number | null;
    exchange_rate: number;
    bakong_ref: string | null;
    paid_at: string | null;
  };
  total: { USD: number; KHR: number };
}
