import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { ChevronDown, Search, ShoppingBag } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { getCategories, getMenuItems } from "../../api/menuApi";
import { updateOrderStatus } from "../../api/orderApi";
import CartPanel from "../../components/pos/CartPanel";
import PaymentPanel from "../../components/pos/PaymentPanel";
import PaymentSuccess from "../../components/pos/PaymentSuccess";
import type { Order } from "../../types/order";
import type { Transaction } from "../../types/payment";
import CategoryCard from "../../components/pos/CategoryCard";
import ProductCard from "../../components/pos/ProductCard";
import type { CashierOutletContext } from "../../layouts/CashierLayout";
import type { Category, MenuItem } from "../../types/menu";
import { formatCents, toCents } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function PosPage() {
  const { cart, setCart, unpaidOrder, setUnpaidOrder } =
    useOutletContext<CashierOutletContext>();
  // The order that was just paid. Shows "Payment successful" and the receipt.
  const [paid, setPaid] = useState<{
    order: Order;
    transaction: Transaction;
  } | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Phones: the order panel is a sheet that slides up from the bottom
  const [sheetOpen, setSheetOpen] = useState(false);
  // While paying or after paying, the panel must stay in view
  const showSheet = sheetOpen || unpaidOrder !== null || paid !== null;
  const cartOnly = !unpaidOrder && !paid;

  // Phones: stop the menu behind the sheet from scrolling
  useEffect(() => {
    if (!showSheet || !window.matchMedia("(max-width: 47.99rem)").matches) {
      return;
    }
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [showSheet]);

  // Escape closes the sheet (only the cart: payment must finish or go back)
  useEffect(() => {
    if (!sheetOpen || !cartOnly) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen, cartOnly]);

  function closeSheet() {
    if (unpaidOrder) return;
    setPaid(null);
    setSheetOpen(false);
  }

  useEffect(() => {
    Promise.all([getCategories(), getMenuItems()])
      .then(([categoryList, itemList]) => {
        setCategories(categoryList.filter((c) => c.is_active));
        setItems(itemList);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  // Hidden categories are not in the list, so their items are not shown
  const menuItems = items.filter((item) =>
    categories.some((c) => c.category_id === item.category_id),
  );

  // A search looks in every category
  const keyword = search.trim().toLowerCase();
  const visibleItems = menuItems.filter((item) =>
    keyword
      ? item.name.toLowerCase().includes(keyword) ||
        item.code.toLowerCase().includes(keyword)
      : selectedId === null || item.category_id === selectedId,
  );

  const cards = [
    { id: null, name: "All", items: menuItems },
    ...categories.map((c) => ({
      id: c.category_id,
      name: c.name,
      items: menuItems.filter((item) => item.category_id === c.category_id),
    })),
  ];

  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  // Only for the bar on phones. The server works out the real total.
  const cartCents = cart.reduce(
    (sum, line) => sum + toCents(line.item.base_price) * line.quantity,
    0,
  );

  function selectCategory(id: number | null) {
    setSelectedId(id);
    setSearch("");
  }

  // Paid (cash or KHQR): empty the cart, show the success and the receipt
  const handlePaid = useCallback(
    (transaction: Transaction) => {
      if (unpaidOrder) setPaid({ order: unpaidOrder, transaction });
      setUnpaidOrder(null);
      setCart([]);
    },
    [unpaidOrder, setCart, setUnpaidOrder],
  );

  // Back to the cart: cancel the unpaid order, keep the cart to change it
  async function handleBackToCart() {
    if (!unpaidOrder) return;
    await updateOrderStatus(unpaidOrder.order_id, "cancelled");
    setUnpaidOrder(null);
  }

  function addToCart(item: MenuItem) {
    // The order is already saved, so the cart cannot change during payment
    if (unpaidOrder) return;
    // Clicking an item after a payment starts the next order
    setPaid(null);
    setCart((lines) => {
      const exists = lines.some((line) => line.item.item_id === item.item_id);
      if (!exists) return [...lines, { item, quantity: 1 }];

      return lines.map((line) =>
        line.item.item_id === item.item_id
          ? { ...line, quantity: Math.min(line.quantity + 1, 99) }
          : line,
      );
    });
  }

  function changeQuantity(itemId: number, quantity: number) {
    setCart((lines) =>
      quantity < 1
        ? lines.filter((line) => line.item.item_id !== itemId)
        : lines.map((line) =>
            line.item.item_id === itemId ? { ...line, quantity } : line,
          ),
    );
  }

  return (
    // Phones: one column and the order in a sheet. Tablets and up: side by side.
    <div className="grid items-start gap-6 pb-24 md:grid-cols-[minmax(0,1fr)_320px] md:pb-0 xl:grid-cols-[minmax(0,1fr)_380px]">
      {/* The product grid fits its own width, so it works with or without the side menu */}
      <section className="@container min-w-0">
        <label className="relative block">
          <Search
            className="absolute top-1/2 left-5 -translate-y-1/2"
            size={20}
            aria-hidden
          />
          <input
            className="input py-3 pl-13 sm:py-4"
            type="search"
            aria-label="Search the menu"
            placeholder="Search by name or code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="mt-4 flex snap-x gap-3 overflow-x-auto p-1 sm:gap-4">
          {cards.map((card) => (
            <CategoryCard
              key={card.id ?? "all"}
              name={card.name}
              itemCount={card.items.length}
              soldOutCount={
                card.items.filter((item) => !item.is_available).length
              }
              kind={
                card.id === null ? "all" : (card.items[0]?.item_type ?? "drink")
              }
              selected={!keyword && selectedId === card.id}
              onClick={() => selectCategory(card.id)}
            />
          ))}
        </div>

        {loading && <p className="mt-6">Loading...</p>}
        {error && (
          <p className="mt-6 animate-shake text-danger" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && visibleItems.length === 0 && (
          <p className="mt-6">No items found.</p>
        )}

        <div
          // A new key replays the animation when the category changes or a search starts
          key={`${selectedId}-${keyword ? "search" : "all"}`}
          className={`stagger mt-4 grid grid-cols-2 gap-3 transition-opacity duration-300 @md:gap-4 @xl:grid-cols-3 @3xl:grid-cols-4 @6xl:grid-cols-5 ${
            unpaidOrder ? "pointer-events-none opacity-50" : ""
          }`}
          aria-disabled={unpaidOrder ? true : undefined}
        >
          {visibleItems.map((item, index) => (
            <div
              key={item.item_id}
              className="grid"
              style={{ "--i": index } as CSSProperties}
            >
              <ProductCard item={item} onAdd={addToCart} />
            </div>
          ))}
        </div>
      </section>

      {/* Phones: dark background behind the sheet */}
      {showSheet && (
        <div
          className="fixed inset-0 z-40 animate-fade-in bg-espresso/50 md:hidden"
          onClick={closeSheet}
          aria-hidden
        />
      )}

      <div
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto overscroll-contain p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-[translate,visibility] duration-300 ease-out md:visible md:sticky md:top-6 md:z-auto md:max-h-none md:translate-none md:overflow-visible md:p-0 md:transition-none ${
          showSheet ? "translate-y-0" : "invisible translate-y-full"
        }`}
      >
        {cartOnly && (
          <div className="flex justify-center pb-2 md:hidden">
            <button
              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-semibold shadow-md active:scale-95"
              onClick={closeSheet}
            >
              <ChevronDown size={16} aria-hidden />
              Back to menu
            </button>
          </div>
        )}
        {unpaidOrder ? (
          <PaymentPanel
            key={unpaidOrder.order_id}
            order={unpaidOrder}
            onPaid={handlePaid}
            onBack={handleBackToCart}
          />
        ) : paid ? (
          <PaymentSuccess
            key={paid.order.order_id}
            order={paid.order}
            transaction={paid.transaction}
            onNewOrder={closeSheet}
          />
        ) : (
          <CartPanel
            cart={cart}
            onChangeQuantity={changeQuantity}
            onClear={() => setCart([])}
            onPlaced={setUnpaidOrder}
          />
        )}
      </div>

      {/* Phones: the order total stays at the bottom. Tap it to open the order. */}
      {!showSheet && (
        <div className="fixed inset-x-0 bottom-0 z-30 animate-rise p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <button
            className="btn flex w-full items-center justify-between gap-3 py-4 shadow-xl shadow-espresso/20"
            onClick={() => setSheetOpen(true)}
          >
            <span className="flex items-center gap-3">
              {/* The key makes the number pop when an item is added */}
              <span
                key={itemCount}
                className="grid size-8 animate-pop place-items-center rounded-full bg-white text-sm font-bold text-coffee"
              >
                {itemCount}
              </span>
              View order
            </span>
            <span className="flex items-center gap-2 font-bold">
              {formatCents(cartCents)}
              <ShoppingBag size={18} aria-hidden />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
