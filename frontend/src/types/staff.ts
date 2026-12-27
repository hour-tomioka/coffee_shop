export type RoleCode = "admin" | "cashier";

export interface Role {
  role_id: number;
  code: RoleCode;
  name: string;
}

export interface Staff {
  staff_id: number;
  staff_code: string;
  full_name: string;
  email: string;
  phone: string | null;
  // Profile picture, or null to show initials
  photo_url: string | null;
  is_active: boolean;
  role: Role;
}

// Sent when adding or changing a staff account
export interface StaffInput {
  full_name: string;
  email: string;
  phone: string | null;
  role: RoleCode;
  // Empty when editing means "keep the current password"
  password?: string;
  is_active?: boolean;
}
