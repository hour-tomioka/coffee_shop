import { useState, type FormEvent } from "react";
import {
  CircleCheck,
  CircleX,
  PlugZap,
  QrCode,
  Save,
  TriangleAlert,
} from "lucide-react";
import { testBakong, updateSettings } from "../../api/settingsApi";
import type { BakongTest, Settings } from "../../types/settings";
import { formatKhr } from "../../utils/formatCurrency";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { Field, FormMessage, Section } from "./SettingsParts";

interface Props {
  settings: Settings;
  onSaved: (settings: Settings) => void;
}

export default function MoneySettings({ settings, onSaved }: Props) {
  const [rate, setRate] = useState(String(settings.khr_per_usd));
  const [merchantName, setMerchantName] = useState(
    settings.bakong_merchant_name,
  );
  const [merchantCity, setMerchantCity] = useState(
    settings.bakong_merchant_city,
  );
  const [qrMinutes, setQrMinutes] = useState(
    String(settings.bakong_qr_minutes),
  );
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
          khr_per_usd: Number(rate),
          bakong_merchant_name: merchantName.trim(),
          bakong_merchant_city: merchantCity.trim(),
          bakong_qr_minutes: Number(qrMinutes),
        }),
      );
      setSaved("Saved. New orders use these values.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const rateNumber = Number(rate);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Section
        title="Money and KHQR"
        note="Used for new orders. Paid orders keep the rate they were paid at."
      >
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <Field
            label="Exchange rate (riel for $1)"
            hint={
              rateNumber >= 1000
                ? `Example: $1.00 = ${formatKhr(rateNumber)}. KHR prices round to the nearest 100 riel.`
                : "Between 1,000 and 10,000."
            }
          >
            <input
              className="input"
              type="number"
              min={1000}
              max={10000}
              step={1}
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              required
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Name on the QR"
              hint="What customers see in their bank app. Up to 25 letters."
            >
              <input
                className="input"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                required
                maxLength={25}
              />
            </Field>
            <Field label="City on the QR" hint="Up to 15 letters.">
              <input
                className="input"
                value={merchantCity}
                onChange={(e) => setMerchantCity(e.target.value)}
                required
                maxLength={15}
              />
            </Field>
          </div>
          <Field
            label="QR time limit (minutes)"
            hint="A new QR is needed after this. 1 to 30."
          >
            <input
              className="input"
              type="number"
              min={1}
              max={30}
              value={qrMinutes}
              onChange={(e) => setQrMinutes(e.target.value)}
              required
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

      <BakongStatus settings={settings} />
    </div>
  );
}

function BakongStatus({ settings }: { settings: Settings }) {
  const [result, setResult] = useState<BakongTest | null>(null);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const { khqr } = settings;

  async function handleTest() {
    setTesting(true);
    setResult(null);
    setError("");
    try {
      setResult(await testBakong());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setTesting(false);
    }
  }

  return (
    <Section
      title="Bakong connection"
      note="The token and account are kept in backend/.env for safety."
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3">
        <dt className="font-semibold">KHQR</dt>
        <dd>
          {khqr.configured ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-light px-3 py-1 text-sm font-semibold text-success">
              <QrCode size={16} aria-hidden /> Set up
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-3 py-1 text-sm font-semibold text-danger">
              <TriangleAlert size={16} aria-hidden /> Not set up
            </span>
          )}
        </dd>
        <dt className="font-semibold">Account</dt>
        <dd>{khqr.account_hint ?? "-"}</dd>
        <dt className="font-semibold">Server</dt>
        <dd>{khqr.test_mode ? "Test (SIT)" : "Live"}</dd>
      </dl>

      {!khqr.configured && (
        <p className="mt-4 rounded-2xl bg-cream p-4 text-sm">
          Add <code>BAKONG_TOKEN</code> and <code>BAKONG_ACCOUNT_ID</code> to{" "}
          <code>backend/.env</code>, then reload this page.
        </p>
      )}

      <button
        className="btn-light mt-5 flex items-center gap-2"
        onClick={handleTest}
        disabled={testing || !khqr.configured}
      >
        <PlugZap
          size={18}
          className={testing ? "animate-pulse" : ""}
          aria-hidden
        />
        {testing ? "Testing..." : "Test Bakong connection"}
      </button>

      {error && (
        <p className="mt-4 animate-shake text-danger" role="alert">
          {error}
        </p>
      )}

      {result && (
        <ul className="stagger mt-4 grid gap-2" aria-live="polite">
          {result.checks.map((check, index) => (
            <li
              key={check.name}
              className={`flex items-start gap-3 rounded-2xl p-3 ${
                check.ok ? "bg-success-light" : "bg-danger/10"
              }`}
              style={{ "--i": index } as React.CSSProperties}
            >
              {check.ok ? (
                <CircleCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-success"
                  aria-hidden
                />
              ) : (
                <CircleX
                  size={20}
                  className="mt-0.5 shrink-0 text-danger"
                  aria-hidden
                />
              )}
              <div>
                <strong className="block">{check.name}</strong>
                <span className="text-sm">{check.message}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
