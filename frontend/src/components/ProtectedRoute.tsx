import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { RoleCode } from "../types/staff";

export default function ProtectedRoute({ roles }: { roles: RoleCode[] }) {
  const { staff, loading } = useAuth();

  if (loading) return <p className="center">Loading...</p>;
  if (!staff) return <Navigate to="/login" replace />;
  if (!roles.includes(staff.role.code)) return <Navigate to="/" replace />;

  return <Outlet />;
}
