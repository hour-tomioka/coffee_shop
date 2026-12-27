import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  Coffee,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorSmartphone,
  Settings,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

// Add new admin pages here (inventory, suppliers, expenses, reports...)
const sections: { title: string; items: NavItem[] }[] = [
  {
    title: "Admin",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { to: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    title: "Cashier screens",
    items: [
      { to: "/pos", label: "POS", icon: MonitorSmartphone },
      { to: "/queue", label: "Order queue", icon: ClipboardList },
    ],
  },
];

const COLLAPSED_KEY = "pos_sidebar_collapsed";

// Admin pages: the side bar around a padded page
export default function AdminLayout() {
  const { pathname } = useLocation();

  return (
    <AdminShell>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        {/* A new key on each page makes it animate in */}
        <div key={pathname} className="animate-rise">
          <Outlet />
        </div>
      </main>
    </AdminShell>
  );
}

// The side bar and the top bar for small screens. The cashier screens
// use it too when an admin is logged in.
export function AdminShell({ children }: { children: ReactNode }) {
  // The side bar on small screens: closed until the menu button is pressed
  const [open, setOpen] = useState(false);
  // On big screens the side bar can shrink to icons, to give the POS room
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSED_KEY) === "1",
  );

  function toggleCollapsed() {
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, value ? "0" : "1");
      return !value;
    });
  }

  // Escape closes the side bar on small screens
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Labels hide only on big screens; the small-screen drawer always shows them
  const label = collapsed ? "lg:sr-only" : "";

  return (
    <div
      className={`min-h-screen transition-[padding] duration-300 print:hidden ${
        collapsed ? "lg:pl-20" : "lg:pl-68"
      }`}
    >
      {/* Top bar, only on small screens */}
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-espresso px-4 py-3 text-white lg:hidden">
        <button
          className="grid size-11 cursor-pointer place-items-center rounded-full transition hover:bg-coffee active:scale-90"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="admin-sidebar"
        >
          <Menu size={22} aria-hidden />
        </button>
        <Brand />
      </header>

      {/* Dark background behind the side bar on small screens */}
      {open && (
        <div
          className="fixed inset-0 z-40 animate-fade-in bg-espresso/50 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col bg-espresso p-4 text-cream transition-[translate,width] duration-300 ease-out lg:translate-x-0 ${
          collapsed ? "lg:w-20 lg:px-3" : ""
        } ${open ? "translate-x-0 shadow-2xl" : "-translate-x-full"}`}
        aria-label="Admin menu"
      >
        <div className="flex items-center justify-between py-2">
          <Brand compact={collapsed} />
          <button
            className="grid size-10 cursor-pointer place-items-center rounded-full transition hover:bg-coffee active:scale-90 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        <nav className="mt-6 flex-1 overflow-x-hidden overflow-y-auto">
          {sections.map((section) => (
            <div key={section.title} className="mb-6">
              <h2
                className={`px-3 pb-2 text-xs font-semibold tracking-widest whitespace-nowrap text-latte uppercase ${label}`}
              >
                {section.title}
              </h2>
              <ul className="grid gap-1">
                {section.items.map(({ to, label: text, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end
                      onClick={() => setOpen(false)}
                      title={collapsed ? text : undefined}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-full px-4 py-3 font-semibold whitespace-nowrap transition duration-200 ${
                          collapsed ? "lg:justify-center lg:px-0" : ""
                        } ${
                          isActive
                            ? "bg-cream text-espresso shadow-md"
                            : "text-cream/80 hover:bg-coffee hover:text-white"
                        }`
                      }
                    >
                      <Icon
                        size={20}
                        className="shrink-0 transition-transform duration-200 group-hover:scale-110"
                        aria-hidden
                      />
                      <span className={label}>{text}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <button
          className={`mb-3 hidden cursor-pointer items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-cream/70 transition hover:bg-coffee hover:text-white lg:flex ${
            collapsed ? "justify-center px-0" : ""
          }`}
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Show the full menu" : "Shrink the menu"}
          title={collapsed ? "Show the full menu" : "Shrink the menu"}
        >
          {collapsed ? (
            <ChevronsRight size={18} aria-hidden />
          ) : (
            <>
              <ChevronsLeft size={18} aria-hidden />
              Shrink menu
            </>
          )}
        </button>

        <StaffCard compact={collapsed} />
      </aside>

      {children}
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-coffee text-white">
        <Coffee size={20} aria-hidden />
      </span>
      <div
        className={`leading-tight whitespace-nowrap ${compact ? "lg:hidden" : ""}`}
      >
        <strong className="block">Coffee Shop POS</strong>
        <span className="text-sm text-latte">Admin</span>
      </div>
    </div>
  );
}

function StaffCard({ compact }: { compact: boolean }) {
  const { staff, logout } = useAuth();
  return (
    <div
      className={`flex items-center gap-3 rounded-3xl bg-coffee/40 p-2 pl-3 ${
        compact ? "lg:flex-col lg:p-2" : ""
      }`}
    >
      <NavLink
        to="/settings?tab=account"
        className="shrink-0 rounded-full ring-2 ring-cream/40 transition hover:scale-105 hover:ring-cream"
        title="My account"
        aria-label="My account"
      >
        <Avatar name={staff?.full_name} photoUrl={staff?.photo_url} />
      </NavLink>
      <div
        className={`min-w-0 flex-1 leading-tight ${compact ? "lg:hidden" : ""}`}
      >
        <strong className="block truncate">{staff?.full_name}</strong>
        <span className="text-sm text-latte">{staff?.role.name}</span>
      </div>
      <button
        className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full transition hover:bg-danger active:scale-90"
        onClick={logout}
        aria-label="Log out"
        title="Log out"
      >
        <LogOut size={18} aria-hidden />
      </button>
    </div>
  );
}
