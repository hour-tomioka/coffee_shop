import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/menu", label: "Menu" },
  { to: "/pos", label: "POS" },
];

export default function AdminLayout() {
  const { staff, logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center gap-4 bg-espresso px-6 py-3 text-white">
        <strong className="text-lg">Coffee Shop POS</strong>

        <nav className="flex gap-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                `rounded-lg px-4 py-2 transition-colors duration-200 ${isActive ? "bg-coffee" : "hover:bg-coffee/50"}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <span className="ml-auto">{staff?.full_name}</span>
        <button className="btn" onClick={logout}>
          Log out
        </button>
      </header>

      <main className="mx-auto max-w-6xl p-6">
        {/* A new key on each page makes it animate in */}
        <div key={pathname} className="animate-rise">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
