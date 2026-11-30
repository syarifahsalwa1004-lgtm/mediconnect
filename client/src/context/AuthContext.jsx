import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);

// "admin" | "doctor" | "user"
export const roleOf = (user) => (user.type === "admin" ? "admin" : user.isdoctor ? "doctor" : "user");
export const homePathFor = (user) => `/${roleOf(user)}`;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Reload the current user (fresh role + notifications) from the API
  const refresh = useCallback(async () => {
    if (!localStorage.getItem("token")) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get("/user/me");
      setUser(data.data);
      return data.data;
    } catch {
      localStorage.removeItem("token");
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/user/login", { email, password });
    localStorage.setItem("token", data.token);
    setUser(data.userData);
    return data.userData;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, refresh }), [user, loading, login, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
