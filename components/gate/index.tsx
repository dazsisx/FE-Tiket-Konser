"use client";

import { useEffect } from "react";
import LokinLogo from "@/components/ui/LokinLogo";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import TicketScanner from "@/components/scanner/TicketScanner";

/**
 * Halaman petugas gate: hanya pemindai tiket. Guard ini hanya untuk UX;
 * otorisasi sebenarnya ada di backend (POST /api/tiket/validasi).
 */
export default function GatePage() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.replace("/admin/login");
    else if (user.role === "admin") router.replace("/admin");
    else if (user.role === "admin_offline") router.replace("/admin/offline");
    else if (user.role !== "petugas_gate") router.replace("/");
  }, [isLoading, router, user]);

  if (isLoading || !user || user.role !== "petugas_gate") {
    return <div className="flex min-h-screen items-center justify-center text-sm text-[#6B7280]">Memuat…</div>;
  }

  return (
    <div className="min-h-screen bg-[#F4F8F6] text-[#1F2937]">
      <header className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <LokinLogo className="h-8 w-auto" />
          <div>
            <p className="text-sm font-bold leading-tight">Lok-in Gate</p>
            <p className="text-xs text-[#6B7280]">Pemindaian tiket</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm font-semibold sm:block">{user.nama}</span>
          <button type="button" onClick={logout} className="flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm font-bold text-[#DC2626] hover:bg-red-50">
            <LogOut size={16} /> Keluar
          </button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <TicketScanner onLogout={logout} />
      </main>
    </div>
  );
}
