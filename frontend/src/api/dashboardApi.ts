import api from "./axios";
import type { Dashboard, DashboardPeriod } from "../types/dashboard";

export async function getDashboard(period: DashboardPeriod) {
  const { data } = await api.get<Dashboard>("/dashboard", {
    params: { period },
  });
  return data;
}
