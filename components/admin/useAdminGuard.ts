"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

/** Penjaga halaman admin (UX saja; pembatasan sebenarnya di backend). */
export function useAdminGuard() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user || user.role !== "admin") router.replace("/admin/login");
  }, [isLoading, router, user]);

  const ready = !isLoading && !!user && user.role === "admin";
  return { user: ready ? user : null, ready, logout };
}
