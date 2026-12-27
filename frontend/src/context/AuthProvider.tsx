import { useEffect, useState, type ReactNode } from "react";
import { getMe, loginRequest, logoutRequest } from "../api/authApi";
import { TOKEN_KEY } from "../api/axios";
import type { Staff } from "../types/staff";
import { AuthContext } from "./AuthContext";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState(
    () => sessionStorage.getItem(TOKEN_KEY) !== null,
  );

  // Keep the staff member logged in after a page refresh
  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_KEY)) return;

    getMe()
      .then(setStaff)
      .catch(() => sessionStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const data = await loginRequest(email, password);
    sessionStorage.setItem(TOKEN_KEY, data.token);
    setStaff(data.staff);
    return data.staff;
  }

  async function logout() {
    try {
      await logoutRequest();
    } catch {
      // The token may already be expired, so continue to log out here
    }
    sessionStorage.removeItem(TOKEN_KEY);
    setStaff(null);
  }

  return (
    <AuthContext.Provider value={{ staff, loading, login, logout, setStaff }}>
      {children}
    </AuthContext.Provider>
  );
}
