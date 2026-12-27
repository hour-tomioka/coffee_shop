import { useEffect, useState } from "react";
import {
  Banknote,
  Store,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { getSettings } from "../api/settingsApi";
import AccountSettings from "../components/settings/AccountSettings";
import MoneySettings from "../components/settings/MoneySettings";
import ShopSettings from "../components/settings/ShopSettings";
import StaffSettings from "../components/settings/StaffSettings";
import { useAuth } from "../context/AuthContext";
import type { Settings } from "../types/settings";
import { getErrorMessage } from "../utils/getErrorMessage";

type Tab = "account" | "shop" | "money" | "staff";

const tabs: {
  key: Tab;
  label: string;
  icon: LucideIcon;
  adminOnly: boolean;
}[] = [
  { key: "account", label: "My account", icon: UserRound, adminOnly: false },
  { key: "shop", label: "Shop & receipt", icon: Store, adminOnly: true },
  { key: "money", label: "Money & KHQR", icon: Banknote, adminOnly: true },
  { key: "staff", label: "Staff accounts", icon: Users, adminOnly: true },
];

// Cashiers see only "My account". Admins see every tab.
export default function SettingsPage() {
  const { staff } = useAuth();
  const isAdmin = staff?.role.code === "admin";
  const visible = tabs.filter((tab) => isAdmin || !tab.adminOnly);

  // The tab is in the address (?tab=staff), so it survives a refresh
  const [params, setParams] = useSearchParams();
  const asked = params.get("tab");
  const tab: Tab = visible.some((t) => t.key === asked)
    ? (asked as Tab)
    : "account";

  return (
    <>
      <h1>Settings</h1>

      {visible.length > 1 && (
        <nav
          className="mt-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1"
          aria-label="Settings sections"
        >
          {visible.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 font-semibold whitespace-nowrap transition-colors duration-200 ${
                tab === key ? "bg-coffee text-white" : "hover:bg-cream"
              }`}
              onClick={() => setParams({ tab: key })}
              aria-current={tab === key ? "page" : undefined}
            >
              <Icon size={18} aria-hidden />
              {label}
            </button>
          ))}
        </nav>
      )}

      {/* A new key replays the animation when the tab changes */}
      <div key={tab} className="mt-6">
        {tab === "account" && <AccountSettings />}
        {tab === "staff" && <StaffSettings />}
        {(tab === "shop" || tab === "money") && <ShopAndMoney tab={tab} />}
      </div>
    </>
  );
}

function ShopAndMoney({ tab }: { tab: "shop" | "money" }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) {
    return (
      <p className="animate-shake text-danger" role="alert">
        {error}
      </p>
    );
  }
  if (!settings) return <p>Loading...</p>;

  return tab === "shop" ? (
    <ShopSettings settings={settings} onSaved={setSettings} />
  ) : (
    <MoneySettings settings={settings} onSaved={setSettings} />
  );
}
