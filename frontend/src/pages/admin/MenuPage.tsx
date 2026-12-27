import { useEffect, useState, type CSSProperties } from "react";
import { getCategories, getMenuItems, saveMenuItem } from "../../api/menuApi";
import CategoryPanel from "../../components/menu/CategoryPanel";
import MenuItemForm from "../../components/menu/MenuItemForm";
import type { Category, MenuItem } from "../../types/menu";
import { formatUsd } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getCategories(), getMenuItems()])
      .then(([categoryList, itemList]) => {
        setCategories(categoryList);
        setItems(itemList);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  function handleCategorySaved(saved: Category) {
    setCategories((list) =>
      [...list.filter((c) => c.category_id !== saved.category_id), saved].sort(
        (a, b) =>
          a.display_order - b.display_order || a.name.localeCompare(b.name),
      ),
    );
  }

  function handleItemSaved(saved: MenuItem) {
    setItems((list) =>
      [...list.filter((i) => i.item_id !== saved.item_id), saved].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    );
    setEditing(null);
  }

  async function toggleAvailable(item: MenuItem) {
    try {
      const { item_id, ...input } = item;
      const saved = await saveMenuItem(
        { ...input, is_available: !item.is_available },
        item_id,
      );
      setItems((list) =>
        list.map((i) => (i.item_id === saved.item_id ? saved : i)),
      );
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function categoryName(id: number) {
    return categories.find((c) => c.category_id === id)?.name ?? "-";
  }

  if (loading) return <p>Loading...</p>;

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1>Menu</h1>
        <button
          className="btn"
          onClick={() => setEditing("new")}
          disabled={categories.length === 0}
        >
          Add item
        </button>
      </div>

      {error && (
        <p className="mt-4 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-3">
        <CategoryPanel categories={categories} onSaved={handleCategorySaved} />

        <div className="grid gap-6 lg:col-span-2">
          {editing && (
            <MenuItemForm
              key={editing === "new" ? "new" : editing.item_id}
              item={editing === "new" ? null : editing}
              categories={categories}
              onSaved={handleItemSaved}
              onCancel={() => setEditing(null)}
            />
          )}

          <section className="card overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-latte">
                  <th className="py-2">Code</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="stagger">
                {items.map((item, index) => (
                  <tr
                    key={item.item_id}
                    className="border-b border-latte/40 transition-colors hover:bg-cream/60"
                    style={{ "--i": index } as CSSProperties}
                  >
                    <td className="py-3">{item.code}</td>
                    <td>{item.name}</td>
                    <td>{categoryName(item.category_id)}</td>
                    <td>{formatUsd(item.base_price)}</td>
                    <td>
                      <button
                        className={`btn-light transition-colors duration-200 ${
                          item.is_available
                            ? "border-success/40 bg-success-light text-success hover:bg-success-light/70"
                            : "border-danger/40 text-danger"
                        }`}
                        onClick={() => toggleAvailable(item)}
                      >
                        {item.is_available ? "Available" : "Sold out"}
                      </button>
                    </td>
                    <td>
                      <button
                        className="btn-light"
                        onClick={() => setEditing(item)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </>
  );
}
