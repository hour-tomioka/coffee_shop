import type { Currency } from "../types/payment";

export function formatUsd(amount: string | number) {
  return `$${Number(amount).toFixed(2)}`;
}

// 350 -> "$3.50"
export function formatCents(cents: number) {
  return formatUsd(cents / 100);
}

// 33800 -> "៛33,800"
export function formatKhr(riel: number) {
  return `៛${riel.toLocaleString("en-US")}`;
}

// Server amounts: cents for USD, riel for KHR
export function formatAmount(amount: number, currency: Currency) {
  return currency === "USD" ? formatCents(amount) : formatKhr(amount);
}

// "3.50" -> 350. Rounds once, so totals have no decimal mistakes.
export function toCents(amount: string | number) {
  return Math.round(Number(amount) * 100);
}
