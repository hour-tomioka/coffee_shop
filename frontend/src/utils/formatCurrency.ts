export function formatUsd(amount: string | number) {
  return `$${Number(amount).toFixed(2)}`;
}
