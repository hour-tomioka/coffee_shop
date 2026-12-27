import { createContext, useContext } from "react";
import type { Staff } from "../types/staff";

export interface AuthContextValue {
  staff: Staff | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Staff>;
  logout: () => Promise<void>;
  // Show new details after the staff member edits their own account
  setStaff: (staff: Staff) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
