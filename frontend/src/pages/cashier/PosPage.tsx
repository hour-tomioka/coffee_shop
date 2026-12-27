import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Search } from "lucide-react";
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
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="min-w-0">
        <label className="relative block">
          <Search
            className="absolute top-1/2 left-5 -translate-y-1/2"
            size={20}
            aria-hidden
          />
          <input
            className="input py-4 pl-13"
            type="search"
            aria-label="Search the menu"
            placeholder="Search by name or code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="mt-4 flex gap-4 overflow-x-auto p-1">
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
          className={`stagger mt-4 grid grid-cols-2 gap-4 transition-opacity duration-300 md:grid-cols-3 xl:grid-cols-4 ${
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
          onNewOrder={() => setPaid(null)}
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
  );
}
