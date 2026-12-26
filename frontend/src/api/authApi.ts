import api from "./axios";
import type { Staff } from "../types/staff";

interface LoginResponse {
  token: string;
  staff: Staff;
}

export async function loginRequest(email: string, password: string) {
  const { data } = await api.post<LoginResponse>("/login", { email, password });
  return data;
}

export async function getMe() {
  const { data } = await api.get<Staff>("/me");
  return data;
}

export async function logoutRequest() {
  await api.post("/logout");
}
