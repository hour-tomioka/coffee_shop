export type Currency = "USD" | "KHR";

export type PaymentMethod = "cash" | "khqr";

export type TransactionStatus = "pending" | "paid" | "expired" | "failed";

// Amounts are in cents for USD and in riel for KHR
export interface Transaction {
  transaction_id: number;
  order_id: number;
  method: PaymentMethod;
  currency: Currency;
  amount: number;
  received_amount: number | null;
  change_amount: number | null;
  exchange_rate: number;
  status: TransactionStatus;
  paid_at: string | null;
  expires_at: string | null;
  // Only sent when a KHQR is made
  qr?: string;
}

export interface AmountDue {
  USD: number;
  KHR: number;
  khr_per_usd: number;
}
