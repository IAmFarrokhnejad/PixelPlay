"use client";
import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import api from "@/api/axiosConfig";
import type { User } from "@/api/types";
const AuthContext = createContext<{ user: User | null; loading: boolean; setUser: (user: User | null) => void; reload: () => Promise<void> }>({ user: null, loading: true, setUser: () => {}, reload: async () => {} });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => { try { const { data } = await api.get<User>("/me"); setUser(data); } catch { setUser(null); } finally { setLoading(false); } }, []);
  useEffect(() => { void reload(); const expire = () => setUser(null); window.addEventListener("session-expired", expire); return () => window.removeEventListener("session-expired", expire); }, [reload]);
  return <AuthContext.Provider value={{ user, loading, setUser, reload }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
