import api from "./axios";
import type { BakongTest, Settings, ShopSettings } from "../types/settings";

export async function getSettings() {
  const { data } = await api.get<Settings>("/settings");
  return data;
}

export async function updateSettings(values: Partial<ShopSettings>) {
  const { data } = await api.put<Settings>("/settings", values);
  return data;
}

export async function testBakong() {
  const { data } = await api.post<BakongTest>("/settings/test-bakong");
  return data;
}
