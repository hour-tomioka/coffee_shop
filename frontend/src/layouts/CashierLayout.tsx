import { useState, type Dispatch, type SetStateAction } from "react";
import { ClipboardList, Coffee, LogOut, Plus, Settings } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { CartLine, Order } from "../types/order";

const links = [
  { to: "/pos", label: "New order", icon: Plus },
  { to: "/queue", label: "Queue", icon: ClipboardList },
];

export interface CashierOutletContext {
  cart: CartLine[];
  setCart: Dispatch<SetStateAction<CartLine[]>>;
  // An order that is placed but not paid yet
  unpaidOrder: Order | null;
  setUnpaidOrder: Dispatch<SetStateAction<Order | null>>;
}

export default function CashierLayout() {
  const { staff, logout } = useAuth();
  const { pathname } = useLocation();

  // These are here, so they are not lost when the cashier opens the queue
  const [cart, setCart] = useState<CartLine[]>([]);
  const [unpaidOrder, setUnpaidOrder] = useState<Order | null>(null);
  const context: CashierOutletContext = {
    cart,
    setCart,
    unpaidOrder,
    setUnpaidOrder,
  };

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="min-h-screen p-4 lg:p-6 print:hidden">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-coffee text-white">
            <Coffee aria-hidden />
          </span>
          <div>
            <strong className="block text-lg leading-tight">
              Coffee Shop POS
            </strong>
            <span className="text-sm">{today}</span>
          </div>
        </div>

        <nav className="flex gap-1 rounded-full bg-white p-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-full px-5 py-2.5 font-semibold transition-colors duration-200 ${
                  isActive ? "bg-coffee text-white" : "hover:bg-cream"
                }`
              }
            >
              <Icon size={18} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 rounded-full bg-white p-1.5 pl-5">
          <div className="text-right leading-tight">
            <strong className="block">{staff?.full_name}</strong>
            <span className="text-sm">{staff?.role.name}</span>
          </div>
          {staff?.role.code === "admin" && (
            <Link
              to="/admin"
              className="grid size-11 place-items-center rounded-full transition duration-150 hover:bg-cream active:scale-90"
              aria-label="Back to Admin"
              title="Back to Admin"
            >
              <Settings size={20} aria-hidden />
            </Link>
          )}
          <button
            className="grid size-11 cursor-pointer place-items-center rounded-full bg-cream transition duration-150 hover:bg-latte/40 active:scale-90"
            onClick={logout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={20} aria-hidden />
          </button>
        </div>
      </header>

      <main className="mt-6">
        {/* A new key on each page makes it animate in */}
        <div key={pathname} className="animate-rise">
          <Outlet context={context} />
        </div>
      </main>
    </div>
  );
}
