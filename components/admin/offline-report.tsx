"use client";

import AdminShell from "@/components/admin/AdminShell";
import { useAdminGuard } from "@/components/admin/useAdminGuard";
import { OfflineReportView } from "@/components/offline/report";

/** Laporan penjualan loket untuk admin: semua petugas, dengan filter petugas dan rekap per petugas. */
export default function AdminOfflineReport() {
  const { user, ready, logout } = useAdminGuard();
  if (!ready || !user) return <main className="min-h-screen bg-[#F7FAF8]" />;
  return (
    <AdminShell active="loket-laporan" userName={user.nama} onLogout={logout}>
      <OfflineReportView admin />
    </AdminShell>
  );
}
