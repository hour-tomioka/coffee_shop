import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImageUp, Link, X } from "lucide-react";
import { saveMenuItem, uploadMenuImage } from "../../api/menuApi";
import type {
  Category,
  ItemType,
  MenuItem,
  MenuItemInput,
} from "../../types/menu";
import { getErrorMessage } from "../../utils/getErrorMessage";

// Same limits as the server
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

type PictureMode = "upload" | "link";

const pictureModes = [
  { value: "upload", label: "Upload photo", icon: ImageUp },
  { value: "link", label: "Image link", icon: Link },
] as const;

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
  const [uploading, setUploading] = useState(false);
  // An item with a link from another website opens on the link tab
  const [pictureMode, setPictureMode] = useState<PictureMode>(
    item?.picture_url && !item.picture_url.includes("/storage/menu-items/")
      ? "link"
      : "upload",
  );

  function change(values: Partial<MenuItemInput>) {
    setForm((current) => ({ ...current, ...values }));
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // So the same file can be chosen again
    if (!file) return;

    // Check here first so the admin does not wait for a server error
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Please choose a JPG, PNG or WebP photo.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("The photo must be 2 MB or smaller.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      change({ picture_url: await uploadMenuImage(file) });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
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
    <form
      className="card grid animate-rise gap-4 shadow-lg shadow-coffee/10 sm:grid-cols-2"
      onSubmit={handleSubmit}
    >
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

      <fieldset className="grid gap-3 sm:col-span-2">
        <legend className="mb-2">Picture (optional)</legend>

        <div className="grid grid-cols-2 rounded-full border border-coffee sm:w-96">
          {pictureModes.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-full py-2.5 font-semibold transition-colors duration-200 ${
                pictureMode === value ? "bg-coffee text-white" : ""
              }`}
              onClick={() => setPictureMode(value)}
              aria-pressed={pictureMode === value}
            >
              <Icon size={18} aria-hidden />
              {label}
            </button>
          ))}
        </div>

        {pictureMode === "upload" ? (
          <label className="flex cursor-pointer items-center gap-3 rounded-3xl border-2 border-dashed border-latte bg-white px-5 py-4 hover:border-coffee has-disabled:cursor-wait has-disabled:opacity-60">
            <ImageUp className="shrink-0 text-coffee" size={28} aria-hidden />
            <span>
              <strong className="block">
                {uploading ? "Uploading..." : "Choose a photo"}
              </strong>
              <span className="text-sm">JPG, PNG or WebP, up to 2 MB</span>
            </span>
            <input
              className="sr-only"
              type="file"
              accept={IMAGE_TYPES.join(",")}
              onChange={handleFileChange}
              disabled={uploading}
            />
          </label>
        ) : (
          <input
            className="input"
            type="url"
            aria-label="Image link"
            placeholder="https://example.com/latte.jpg"
            value={form.picture_url ?? ""}
            onChange={(e) => change({ picture_url: e.target.value || null })}
            maxLength={255}
          />
        )}

        {form.picture_url && (
          <div className="flex items-center gap-4">
            <img
              className="size-24 rounded-2xl border border-latte bg-white object-contain"
              src={form.picture_url}
              alt="Picture preview"
            />
            <button
              type="button"
              className="btn-light flex items-center gap-2"
              onClick={() => change({ picture_url: null })}
            >
              <X size={16} aria-hidden />
              Remove picture
            </button>
          </div>
        )}
      </fieldset>

      {error && (
        <p className="animate-shake text-danger sm:col-span-2" role="alert">
          {error}
        </p>
      )}

      <div className="flex gap-2 sm:col-span-2">
        <button className="btn" type="submit" disabled={saving || uploading}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button className="btn-light" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
