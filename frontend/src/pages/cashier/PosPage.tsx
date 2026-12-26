import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCategories, getMenuItems } from "../../api/menuApi";
import { useAuth } from "../../context/AuthContext";
import type { Category, MenuItem } from "../../types/menu";
import { formatUsd } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function PosPage() {
  const { staff, logout } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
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
  const visibleItems = items.filter((item) =>
    selectedId === null
      ? categories.some((c) => c.category_id === item.category_id)
      : item.category_id === selectedId,
  );

  const tabs = [{ category_id: null, name: "All" }, ...categories];

  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center gap-4 bg-espresso px-6 py-3 text-white">
        <strong className="text-lg">Coffee Shop POS</strong>
        {staff?.role.code === "admin" && <Link to="/admin">Back to Admin</Link>}
        <span className="ml-auto">{staff?.full_name}</span>
        <button className="btn" onClick={logout}>
          Log out
        </button>
      </header>

      <main className="p-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.category_id ?? "all"}
              className={selectedId === tab.category_id ? "btn" : "btn-light"}
              onClick={() => setSelectedId(tab.category_id)}
            >
              {tab.name}
            </button>
          ))}
        </div>

        {loading && <p className="mt-6">Loading...</p>}
        {error && (
          <p className="mt-6 text-danger" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {visibleItems.map((item) => (
            <article
              key={item.item_id}
              className={`rounded-xl bg-white p-4 ${item.is_available ? "" : "opacity-50"}`}
            >
              {item.picture_url ? (
                <img
                  className="h-28 w-full rounded-lg object-cover"
                  src={item.picture_url}
                  alt={item.name}
                />
              ) : (
                <div className="grid h-28 place-items-center rounded-lg bg-cream text-4xl">
                  {item.item_type === "drink" ? "☕" : "🥐"}
                </div>
              )}
              <h2 className="mt-3 font-bold">{item.name}</h2>
              <p>
                {item.is_available ? formatUsd(item.base_price) : "Sold out"}
              </p>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
