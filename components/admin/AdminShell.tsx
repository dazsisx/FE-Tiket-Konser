"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BarChart3, CalendarDays, ClipboardList, FileText, LayoutDashboard, LogOut, Menu, Music2, ScanLine, ScrollText, UserCog, Wallet, X } from "lucide-react";

type AdminSection = "artists" | "events" | "orders" | "scan" | "sales-report" | "loket-laporan" | "loket-shift" | "accounts" | "audit";

const navigation = [
  { label: "Ringkasan", href: "/admin", icon: LayoutDashboard },
  { label: "Artis", href: "/admin/artists", icon: Music2, section: "artists" as const },
  { label: "Acara & Tiket", href: "/admin/events", icon: CalendarDays, section: "events" as const },
  { label: "Pesanan", href: "/admin/orders", icon: ClipboardList, section: "orders" as const },
  { label: "Pindai Tiket", href: "/admin/scan", icon: ScanLine, section: "scan" as const },
  { label: "Laporan Penjualan", href: "/admin/laporan", icon: BarChart3, section: "sales-report" as const },
  { label: "Laporan Loket", href: "/admin/loket/laporan", icon: FileText, section: "loket-laporan" as const },
  { label: "Shift Kasir", href: "/admin/loket/shift", icon: Wallet, section: "loket-shift" as const },
  { label: "Akun & Petugas", href: "/admin/accounts", icon: UserCog, section: "accounts" as const },
  { label: "Log Aktivitas", href: "/admin/audit", icon: ScrollText, section: "audit" as const },
];

export default function AdminShell({
  active,
  userName,
  onLogout,
  children,
}: {
  active: AdminSection;
  userName: string;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const initials = userName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-screen bg-[#F7FAF8] text-[#1F2937]">
      {sidebarOpen && <button type="button" aria-label="Tutup menu" className="fixed inset-0 z-30 bg-[#1F2937]/30 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-y-auto border-r border-[#E5E7EB] bg-white px-5 py-6 transition-transform lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-2">
          <Link href="/admin" aria-label="DR Star Admin" className="flex items-center gap-2">
            <Image src="/logobaru.png" alt="DR Star" width={180} height={180} priority className="h-12 w-auto object-contain" />
            <span className="text-xs font-bold tracking-[0.16em] text-[#9CA3AF]">ADMIN</span>
          </Link>
          <button type="button" className="lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Tutup sidebar"><X size={20} /></button>
        </div>
        <p className="mt-8 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9CA3AF]">Workspace</p>
        <nav aria-label="Navigasi admin" className="mt-3 space-y-1">
          {navigation.map(({ label, href, icon: Icon, section }) => {
            const isActive = section === active;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${isActive ? "bg-[#0F766E] text-white" : "text-[#6B7280] hover:bg-[#ECFDF5] hover:text-[#0F766E]"}`}
              >
                <Icon size={18} />{label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-xl bg-[#FFFBEB] p-4">
          <p className="text-xs font-bold text-[#92400E]">Portal pengelola</p>
          <p className="mt-1 text-xs leading-relaxed text-[#A16207]">Kelola acara, stok tiket, dan pesanan.</p>
        </div>
        <button type="button" onClick={onLogout} className="mt-4 flex items-center gap-3 px-3 py-2 text-sm font-semibold text-[#DC2626]"><LogOut size={17} /> Keluar</button>
      </aside>

      <main className="lg:ml-64">
        <header className="flex h-20 items-center justify-between border-b border-[#E5E7EB] bg-white px-5 sm:px-8">
          <button type="button" className="lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Buka menu"><Menu size={22} /></button>
          <div className="hidden lg:block"><p className="text-sm text-[#6B7280]">Panel pengelola</p><h1 className="text-lg font-bold">DR Star Admin</h1></div>
          <div className="ml-auto flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-sm font-bold">{userName}</p><p className="text-xs text-[#9CA3AF]">Administrator</p></div><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F766E] text-sm font-bold text-white">{initials}</span></div>
        </header>
        <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8">{children}</div>
      </main>
    </div>
  );
}