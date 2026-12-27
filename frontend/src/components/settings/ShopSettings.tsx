import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { updateSettings } from "../../api/settingsApi";
import type { Receipt } from "../../types/receipt";
import type { Settings } from "../../types/settings";
import { getErrorMessage } from "../../utils/getErrorMessage";
import ReceiptView from "../receipt/ReceiptView";
import { Field, FormMessage, Section } from "./SettingsParts";

interface Props {
  settings: Settings;
  onSaved: (settings: Settings) => void;
}

export default function ShopSettings({ settings, onSaved }: Props) {
  const [shopName, setShopName] = useState(settings.shop_name);
  const [footer, setFooter] = useState(settings.receipt_footer ?? "");
  const [wifi, setWifi] = useState(settings.wifi_password ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaved("");
    setError("");
    try {
      onSaved(
        await updateSettings({
          shop_name: shopName.trim(),
          receipt_footer: footer.trim() || null,
          wifi_password: wifi.trim() || null,
        }),
      );
      setSaved("Saved. New receipts use these details.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
      <Section
        title="Shop and receipt"
        note="Printed at the top and bottom of every receipt."
      >
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <Field label="Shop name">
            <input
              className="input"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              required
              maxLength={60}
            />
          </Field>
          <Field label="Thank-you note" hint="Leave empty to print no note.">
            <input
              className="input"
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              maxLength={120}
            />
          </Field>
          <Field
            label="WiFi password"
            hint="Printed on receipts for customers. Leave empty to hide it."
          >
            <input
              className="input"
              value={wifi}
              onChange={(e) => setWifi(e.target.value)}
              maxLength={63}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-4">
            <button className="btn flex items-center gap-2" disabled={saving}>
              <Save size={18} aria-hidden />
              {saving ? "Saving..." : "Save"}
            </button>
            <FormMessage saved={saved} error={error} />
          </div>
        </form>
      </Section>

      <Section title="Preview" note="A sample receipt with your changes.">
        <div className="rounded-2xl bg-cream/60 p-4">
          <div className="mx-auto w-fit rounded-md bg-white p-3 shadow-md">
            <ReceiptView
              receipt={sampleReceipt(
                shopName,
                footer,
                wifi,
                settings.khr_per_usd,
              )}
            />
          </div>
        </div>
      </Section>
    </div>
  );
}

// Made-up order, only to show how the receipt will look
function sampleReceipt(
  name: string,
  footer: string,
  wifi: string,
  rate: number,
): Receipt {
  const total = 450;
  return {
    receipt_id: 0,
    receipt_number: "R20261227-001",
    print_count: 1,
    issued_at: "2026-12-27T09:30:00",
    shop: {
      name: name || "Shop name",
      footer: footer || null,
      wifi_password: wifi || null,
    },
    cashier: "Sample Cashier",
    order: {
      order_id: 0,
      order_number: "20261227-001",
      order_type: "takeaway",
      total_cents: total,
      items: [
        {
          item_name: "Iced Latte",
          quantity: 1,
          unit_price_cents: 250,
          line_total_cents: 250,
        },
        {
          item_name: "Croissant",
          quantity: 1,
          unit_price_cents: 200,
          line_total_cents: 200,
        },
      ],
    },
    payment: {
      method: "cash",
      currency: "USD",
      amount: total,
      received_amount: 500,
      change_amount: 50,
      exchange_rate: rate,
      bakong_ref: null,
      paid_at: null,
    },
    total: { USD: total, KHR: Math.round(((total / 100) * rate) / 100) * 100 },
  };
}
