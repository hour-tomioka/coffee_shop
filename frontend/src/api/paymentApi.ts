import api from "./axios";
import type { Currency, Transaction } from "../types/payment";

// receivedAmount: cents for USD, riel for KHR
export async function payCash(
  orderId: number,
  currency: Currency,
  receivedAmount: number,
) {
  const { data } = await api.post<Transaction>(
    `/orders/${orderId}/payments/cash`,
    { currency, received_amount: receivedAmount },
  );
  return data;
}

// Makes a KHQR. The answer includes the QR text in `qr`.
export async function startKhqr(orderId: number, currency: Currency) {
  const { data } = await api.post<Transaction>(
    `/orders/${orderId}/payments/khqr`,
    { currency },
  );
  return data;
}

// The server asks Bakong if the KHQR was paid
export async function getTransaction(transactionId: number) {
  const { data } = await api.get<Transaction>(`/transactions/${transactionId}`);
  return data;
}
