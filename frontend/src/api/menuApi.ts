import api from "./axios";
import type {
  Category,
  CategoryInput,
  MenuItem,
  MenuItemInput,
} from "../types/menu";

export async function getCategories() {
  const { data } = await api.get<Category[]>("/categories");
  return data;
}

export async function getMenuItems() {
  const { data } = await api.get<MenuItem[]>("/menu-items");
  return data;
}

// With an id: update. Without an id: create.
export async function saveCategory(input: CategoryInput, id?: number) {
  const { data } = id
    ? await api.put<Category>(`/categories/${id}`, input)
    : await api.post<Category>("/categories", input);
  return data;
}

// Upload a photo file. Returns the link to save in picture_url.
export async function uploadMenuImage(file: File) {
  const body = new FormData();
  body.append("image", file);
  const { data } = await api.post<{ url: string }>(
    "/menu-items/upload-image",
    body,
  );
  return data.url;
}

export async function saveMenuItem(input: MenuItemInput, id?: number) {
  const { data } = id
    ? await api.put<MenuItem>(`/menu-items/${id}`, input)
    : await api.post<MenuItem>("/menu-items", input);
  return data;
}
