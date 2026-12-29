import { useState, type Dispatch, type SetStateAction } from "react";
import { ClipboardList, Coffee, LogOut, Plus, Settings } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { AdminShell } from "./AdminLayout";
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

  const isAdmin = staff?.role.code === "admin";
  const onCashierScreen = links.some((link) => link.to === pathname);

  const tabs = (
    <nav className="order-last flex w-full gap-1 rounded-full bg-white p-1 sm:order-none sm:w-auto">
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 font-semibold whitespace-nowrap transition-colors duration-200 sm:flex-none sm:px-5 ${
              isActive ? "bg-coffee text-white" : "hover:bg-cream"
            }`
          }
        >
          <Icon size={18} aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const page = (
    <main
      className={
        isAdmin && !onCashierScreen ? "mx-auto max-w-7xl" : "mt-4 sm:mt-6"
      }
    >
      {/* A new key on each page makes it animate in */}
      <div key={pathname} className="animate-rise">
        <Outlet context={context} />
      </div>
    </main>
  );

  // Admin: the admin side bar, with the cashier tabs on the cashier screens
  if (isAdmin) {
    return (
      <AdminShell>
        <div className="p-4 lg:p-6">
          {onCashierScreen && (
            <header className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6">
              <div>
                <strong className="block text-lg leading-tight">
                  Cashier screen
                </strong>
                <span className="text-sm">{today}</span>
              </div>
              {tabs}
            </header>
          )}
          {page}
        </div>
      </AdminShell>
    );
  }

  return (
    <div className="min-h-screen p-3 sm:p-4 lg:p-6 print:hidden">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-coffee text-white sm:size-12">
            <Coffee aria-hidden />
          </span>
          <div>
            <strong className="block leading-tight sm:text-lg">
              Coffee Shop POS
            </strong>
            <span className="text-sm">{today}</span>
          </div>
        </div>

        {tabs}

        <div className="ml-auto flex items-center gap-1 rounded-full bg-white p-1.5 sm:gap-3">
          <Avatar
            name={staff?.full_name}
            photoUrl={staff?.photo_url}
            size="lg"
          />
          {/* The name hides on small screens; the photo stays */}
          <div className="hidden pr-1 leading-tight md:block">
            <strong className="block">{staff?.full_name}</strong>
            <span className="text-sm">{staff?.role.name}</span>
          </div>
          <Link
            to="/settings"
            className={`grid size-11 place-items-center rounded-full transition duration-150 hover:bg-cream active:scale-90 ${
              pathname === "/settings"
                ? "bg-coffee text-white hover:bg-coffee"
                : ""
            }`}
            aria-label="Settings"
            title="Settings"
          >
            <Settings size={20} aria-hidden />
          </Link>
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

      {page}
    </div>
  );
}
