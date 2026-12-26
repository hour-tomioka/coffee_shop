import { useAuth } from "../../context/AuthContext";

export default function DashboardPage() {
  const { staff } = useAuth();

  return (
    <>
      <h1>Admin Dashboard</h1>
      <p className="mt-2">Welcome, {staff?.full_name}</p>
    </>
  );
}
