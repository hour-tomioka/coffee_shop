import { useState, type ReactNode } from "react";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { createOrder } from "../../api/orderApi";
import type { CartLine, Order, OrderType } from "../../types/order";
import { formatCents, formatUsd, toCents } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";

interface Props {
  cart: CartLine[];
  onChangeQuantity: (itemId: number, quantity: number) => void;
  onClear: () => void;
  // Called when the order is saved and is ready to pay
  onPlaced: (order: Order) => void;
  // Shown when the cart is empty, like "#007 was paid"
  notice?: ReactNode;
}

const orderTypes: { value: OrderType; label: string }[] = [
  { value: "takeaway", label: "Takeaway" },
  { value: "dine_in", label: "Dine in" },
];

export default function CartPanel({
  cart,
  onChangeQuantity,
  onClear,
  onPlaced,
  notice,
}: Props) {
  const [orderType, setOrderType] = useState<OrderType>("takeaway");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  // Calculate in cents to avoid decimal mistakes
  const totalCents = cart.reduce(
    (sum, line) => sum + toCents(line.item.base_price) * line.quantity,
    0,
  );

  // The cart stays until the order is paid, so the cashier can go back
  async function handlePlaceOrder() {
    setSending(true);
    setError("");
    try {
      onPlaced(await createOrder(orderType, cart));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <aside className="card flex animate-slide-in flex-col p-5 lg:sticky lg:top-6 lg:h-[calc(100vh-8.5rem)]">
      <div className="flex min-h-11 items-center justify-between">
        <h2 className="text-xl font-bold">Current order</h2>
        {cart.length > 0 && (
          <button
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-latte hover:bg-cream"
            onClick={onClear}
            disabled={sending}
            aria-label="Clear order"
            title="Clear order"
          >
            <Trash2 size={18} aria-hidden />
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 rounded-full border border-coffee">
        {orderTypes.map((type) => (
          <button
            key={type.value}
            className={`cursor-pointer rounded-full py-3 font-semibold transition-colors duration-200 ${
              orderType === type.value ? "bg-coffee text-white" : ""
            }`}
            onClick={() => setOrderType(type.value)}
            aria-pressed={orderType === type.value}
          >
            {type.label}
          </button>
        ))}
      </div>

      <ul className="mt-5 min-h-40 flex-1 divide-y divide-latte/50 overflow-y-auto rounded-3xl border border-latte px-4">
        {cart.length === 0 && (
          <li className="py-8 text-center">
            {notice ?? "Click an item to add it."}
          </li>
        )}

        {cart.map(({ item, quantity }) => (
          <li key={item.item_id} className="animate-slide-in py-4">
            <div className="flex justify-between gap-3 font-semibold">
              <span>{item.name}</span>
              <span>{formatCents(toCents(item.base_price) * quantity)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm">{formatUsd(item.base_price)} each</span>
              <div className="flex items-center gap-1 rounded-full bg-cream p-1">
                <button
                  className="btn-icon"
                  aria-label={`Remove one ${item.name}`}
                  onClick={() => onChangeQuantity(item.item_id, quantity - 1)}
                >
                  <Minus size={16} aria-hidden />
                </button>
                <span className="min-w-8 text-center font-semibold">
                  {quantity}
                </span>
                <button
                  className="btn-icon"
                  aria-label={`Add one ${item.name}`}
                  onClick={() => onChangeQuantity(item.item_id, quantity + 1)}
                  disabled={quantity >= 99}
                >
                  <Plus size={16} aria-hidden />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex justify-between">
        <span>Items</span>
        <span className="font-semibold">{itemCount}</span>
      </div>
      <div className="mt-2 flex justify-between text-xl font-bold">
        <span>Total</span>
        <span>{formatCents(totalCents)}</span>
      </div>

      {error && (
        <p className="mt-3 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}

      <button
        className="btn mt-4 flex items-center justify-center gap-3 py-4"
        onClick={handlePlaceOrder}
        disabled={cart.length === 0 || sending}
      >
        {sending ? "Sending..." : "Place order and pay"}
        <ArrowRight size={20} aria-hidden />
      </button>
    </aside>
  );
}
