import api from "./axios";
import type { Staff } from "../types/staff";

// My account: every staff member can change their own details
export async function updateMyProfile(values: {
  full_name: string;
  phone: string | null;
}) {
  const { data } = await api.put<Staff>("/me", values);
  return data;
}

export async function changeMyPassword(values: {
  current_password: string;
  password: string;
  password_confirmation: string;
}) {
  const { data } = await api.put<{ message: string }>("/me/password", values);
  return data;
}

export async function uploadMyPhoto(file: File) {
  const form = new FormData();
  form.append("photo", file);
  const { data } = await api.post<Staff>("/me/photo", form);
  return data;
}

export async function removeMyPhoto() {
  const { data } = await api.delete<Staff>("/me/photo");
  return data;
}
