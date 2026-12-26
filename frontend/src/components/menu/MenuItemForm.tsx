import { useState, type FormEvent } from "react";
import { saveMenuItem } from "../../api/menuApi";
import type {
  Category,
  ItemType,
  MenuItem,
  MenuItemInput,
} from "../../types/menu";
import { getErrorMessage } from "../../utils/getErrorMessage";

interface Props {
  item: MenuItem | null;
  categories: Category[];
  onSaved: (item: MenuItem) => void;
  onCancel: () => void;
}

export default function MenuItemForm({
  item,
  categories,
  onSaved,
  onCancel,
}: Props) {
  const [form, setForm] = useState<MenuItemInput>({
    category_id: item?.category_id ?? categories[0]?.category_id ?? 0,
    code: item?.code ?? "",
    name: item?.name ?? "",
    picture_url: item?.picture_url ?? null,
    base_price: item?.base_price ?? "",
    item_type: item?.item_type ?? "drink",
    est_prep_time_minutes: item?.est_prep_time_minutes ?? 5,
    is_available: item?.is_available ?? true,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function change(values: Partial<MenuItemInput>) {
    setForm((current) => ({ ...current, ...values }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      onSaved(await saveMenuItem(form, item?.item_id));
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form className="card grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
      <h2 className="text-xl font-bold sm:col-span-2">
        {item ? "Edit item" : "New item"}
      </h2>

      <label>
        Name
        <input
          className="input"
          value={form.name}
          onChange={(e) => change({ name: e.target.value })}
          maxLength={100}
          required
        />
      </label>

      <label>
        Code
        <input
          className="input"
          value={form.code}
          onChange={(e) => change({ code: e.target.value })}
          maxLength={20}
          required
        />
      </label>

      <label>
        Category
        <select
          className="input"
          value={form.category_id}
          onChange={(e) => change({ category_id: Number(e.target.value) })}
        >
          {categories.map((category) => (
            <option key={category.category_id} value={category.category_id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Price (USD)
        <input
          className="input"
          type="number"
          min="0.01"
          step="0.01"
          value={form.base_price}
          onChange={(e) => change({ base_price: e.target.value })}
          required
        />
      </label>

      <label>
        Type
        <select
          className="input"
          value={form.item_type}
          onChange={(e) => change({ item_type: e.target.value as ItemType })}
        >
          <option value="drink">Drink</option>
          <option value="food">Food</option>
        </select>
      </label>

      <label>
        Preparation time (minutes)
        <input
          className="input"
          type="number"
          min="0"
          max="120"
          value={form.est_prep_time_minutes}
          onChange={(e) =>
            change({ est_prep_time_minutes: Number(e.target.value) })
          }
          required
        />
      </label>

      <label className="sm:col-span-2">
        Picture link (optional)
        <input
          className="input"
          type="url"
          value={form.picture_url ?? ""}
          onChange={(e) => change({ picture_url: e.target.value || null })}
        />
      </label>

      {error && (
        <p className="text-danger sm:col-span-2" role="alert">
          {error}
        </p>
      )}

      <div className="flex gap-2 sm:col-span-2">
        <button className="btn" type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button className="btn-light" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
