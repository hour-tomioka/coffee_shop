import api from "./axios";
import type { Staff, StaffInput } from "../types/staff";

export async function getStaffList() {
  const { data } = await api.get<Staff[]>("/staff");
  return data;
}

export async function createStaff(input: StaffInput) {
  const { data } = await api.post<Staff>("/staff", input);
  return data;
}

export async function updateStaff(staffId: number, input: Partial<StaffInput>) {
  const { data } = await api.put<Staff>(`/staff/${staffId}`, input);
  return data;
}

export async function uploadStaffPhoto(staffId: number, file: File) {
  const form = new FormData();
  form.append("photo", file);
  const { data } = await api.post<Staff>(`/staff/${staffId}/photo`, form);
  return data;
}

export async function removeStaffPhoto(staffId: number) {
  const { data } = await api.delete<Staff>(`/staff/${staffId}/photo`);
  return data;
}
