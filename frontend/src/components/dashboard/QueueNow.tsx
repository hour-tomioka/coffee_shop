import { BellRing, ChefHat, Inbox, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { Dashboard } from "../../types/dashboard";

const steps: {
  key: keyof Dashboard["queue"];
  label: string;
  icon: LucideIcon;
  style: string;
}[] = [
  { key: "new", label: "New", icon: Inbox, style: "bg-cream text-espresso" },
  {
    key: "preparing",
    label: "Preparing",
    icon: ChefHat,
    style: "bg-cream text-espresso",
  },
  {
    key: "ready",
    label: "Ready",
    icon: BellRing,
    style: "bg-success-light text-success",
  },
];

// Orders waiting right now. Each box opens the queue page.
export default function QueueNow({ queue }: { queue: Dashboard["queue"] }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {steps.map(({ key, label, icon: Icon, style }) => (
        <Link
          key={key}
          to="/queue"
          className={`grid justify-items-center gap-1 rounded-3xl p-4 text-center transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95 ${style}`}
        >
          <Icon size={22} aria-hidden />
          {/* The key makes the number pop when it changes */}
          <strong key={queue[key]} className="animate-pop text-3xl">
            {queue[key]}
          </strong>
          <span className="text-sm font-semibold">{label}</span>
        </Link>
      ))}
    </div>
  );
}
