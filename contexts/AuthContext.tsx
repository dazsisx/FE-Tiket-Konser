"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  getCurrentUser,
  getToken,
  saveAuth,
  updateStoredUser,
  logout as clearAuth,
  type AuthUser,
} from "@/utils/api";

type AuthData = AuthUser & { token: string };

interface AuthContextType {
  user: AuthUser | null;
  /** JWT milik tab browser aktif. Tidak pernah disinkronkan antar-tab. */
  token: string | null;
  isLoading: boolean;
  /**
   * @param remember - true (default): sesi tetap login walau browser
   *   ditutup dan dibuka lagi. false: sesi hilang begitu tab/browser
   *   ditutup. Diisi dari status checkbox "Ingat Saya" di halaman login.
   */
  login: (data: AuthData, remember?: boolean) => void;
  logout: () => void;
  updateUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = getToken();
    if (storedToken) {
      setUser(getCurrentUser());
      setToken(storedToken);
    }
    setIsLoading(false);
  }, []);

  const login = (data: AuthData, remember: boolean = true) => {
    saveAuth(data, remember);
    const { token, ...userData } = data;
    setToken(token);
    setUser(userData);
  };

  const logout = () => {
    clearAuth();
    setUser(null);
    setToken(null);
    window.location.href = "/";
  };

  const updateUser = (userData: AuthUser) => {
    updateStoredUser(userData);
    setUser(userData);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return context;
}