export type ItemType = "drink" | "food";

export interface Category {
  category_id: number;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
}

export interface MenuItem {
  item_id: number;
  category_id: number;
  code: string;
  name: string;
  picture_url: string | null;
  base_price: string;
  item_type: ItemType;
  est_prep_time_minutes: number;
  is_available: boolean;
}

export type CategoryInput = Omit<Category, "category_id" | "slug">;
export type MenuItemInput = Omit<MenuItem, "item_id">;
