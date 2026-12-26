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
  role: Role;
}
