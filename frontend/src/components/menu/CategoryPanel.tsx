import { useState, type FormEvent } from "react";
import { saveCategory } from "../../api/menuApi";
import type { Category } from "../../types/menu";
import { getErrorMessage } from "../../utils/getErrorMessage";

interface Props {
  categories: Category[];
  onSaved: (category: Category) => void;
}

export default function CategoryPanel({ categories, onSaved }: Props) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function startEdit(category: Category | null) {
    setEditing(category);
    setName(category?.name ?? "");
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const saved = await saveCategory(
        {
          name,
          display_order: editing?.display_order ?? categories.length + 1,
          is_active: editing?.is_active ?? true,
        },
        editing?.category_id,
      );
      onSaved(saved);
      startEdit(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function toggleActive(category: Category) {
    try {
      const saved = await saveCategory(
        {
          name: category.name,
          display_order: category.display_order,
          is_active: !category.is_active,
        },
        category.category_id,
      );
      onSaved(saved);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <section className="card">
      <h2 className="text-xl font-bold">Categories</h2>

      <form className="mt-4 flex flex-wrap gap-2" onSubmit={handleSubmit}>
        <input
          className="input flex-1"
          aria-label="Category name"
          placeholder="Category name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
        />
        <button className="btn" type="submit">
          {editing ? "Save" : "Add"}
        </button>
        {editing && (
          <button
            className="btn-light"
            type="button"
            onClick={() => startEdit(null)}
          >
            Cancel
          </button>
        )}
      </form>

      {error && (
        <p className="mt-2 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}

      <ul className="mt-4 divide-y divide-latte/40">
        {categories.map((category) => (
          <li
            key={category.category_id}
            className="flex animate-fade-in items-center gap-2 py-2"
          >
            <span
              className={`flex-1 ${category.is_active ? "" : "line-through opacity-60"}`}
            >
              {category.name}
            </span>
            <button className="btn-light" onClick={() => startEdit(category)}>
              Edit
            </button>
            <button
              className="btn-light"
              onClick={() => toggleActive(category)}
            >
              {category.is_active ? "Hide" : "Show"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
