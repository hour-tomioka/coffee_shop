import api from "./axios";
import type { Receipt } from "../types/receipt";

// The receipt is made by the server when the order is paid
export async function getReceipt(orderId: number) {
  const { data } = await api.get<Receipt>(`/orders/${orderId}/receipt`);
  return data;
}

// Count a print. Returns the receipt with the new print_count.
export async function markReceiptPrinted(receiptId: number) {
  const { data } = await api.post<Receipt>(`/receipts/${receiptId}/printed`);
  return data;
}
