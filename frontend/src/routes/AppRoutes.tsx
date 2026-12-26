import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import { useAuth } from "../context/AuthContext";
import DashboardPage from "../pages/admin/DashboardPage";
import LoginPage from "../pages/auth/LoginPage";
import PosPage from "../pages/cashier/PosPage";
import AdminLayout from "../layouts/AdminLayout";
import MenuPage from "../pages/admin/MenuPage";

function Home() {
  const { staff, loading } = useAuth();

  if (loading) return <p className="center">Loading...</p>;
  if (!staff) return <Navigate to="/login" replace />;

  return (
    <Route element={<ProtectedRoute roles={["admin"]} />}>
      <Route element={<AdminLayout />}>
        <Route path="/admin" element={<DashboardPage />} />
        <Route path="/admin/menu" element={<MenuPage />} />
      </Route>
    </Route>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route path="/admin" element={<DashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute roles={["admin", "cashier"]} />}>
        <Route path="/pos" element={<PosPage />} />
      </Route>

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
