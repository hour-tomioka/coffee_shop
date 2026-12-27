import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import { useAuth } from "../context/AuthContext";
import DashboardPage from "../pages/admin/DashboardPage";
import LoginPage from "../pages/auth/LoginPage";
import PosPage from "../pages/cashier/PosPage";
import QueuePage from "../pages/cashier/QueuePage";
import AdminLayout from "../layouts/AdminLayout";
import CashierLayout from "../layouts/CashierLayout";
import MenuPage from "../pages/admin/MenuPage";
import SettingsPage from "../pages/SettingsPage";

function Home() {
  const { staff, loading } = useAuth();

  if (loading) return <p className="center">Loading...</p>;
  if (!staff) return <Navigate to="/login" replace />;

  // Send each staff member to their own start page
  return (
    <Navigate to={staff.role.code === "admin" ? "/admin" : "/pos"} replace />
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<DashboardPage />} />
          <Route path="/admin/menu" element={<MenuPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={["admin", "cashier"]} />}>
        <Route element={<CashierLayout />}>
          <Route path="/pos" element={<PosPage />} />
          <Route path="/queue" element={<QueuePage />} />
          {/* Both roles: cashiers see only "My account" */}
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
