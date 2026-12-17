"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, ClipboardList, FileText, LayoutDashboard, LogOut, Menu, ScrollText, UserCog, Wallet, X, Tags } from "lucide-react";
import LokinLogo from "@/components/ui/LokinLogo";

const navigation = [
  { label: "Ringkasan", href: "/admin", icon: LayoutDashboard },
  { label: "Acara & Tiket", href: "/admin/events", icon: CalendarDays },
  { label: "Kategori", href: "/admin/categories", icon: Tags },
  { label: "Pesanan", href: "/admin/orders", icon: ClipboardList },
  { label: "Laporan Penjualan", href: "/admin/laporan", icon: BarChart3 },
  { label: "Laporan Loket", href: "/admin/loket/laporan", icon: FileText },
  { label: "Shift Kasir", href: "/admin/loket/shift", icon: Wallet },
  { label: "Akun & Petugas", href: "/admin/accounts", icon: UserCog },
  { label: "Log Aktivitas", href: "/admin/audit", icon: ScrollText },
];

/**
 * Menu aktif ditentukan dari URL (bukan dari prop yang harus diisi tiap halaman), jadi selalu sama dengan halaman yang
 * sedang dibuka: setelah klik menu, back/forward, maupun refresh. "/admin" hanya cocok persis; menu lain juga cocok untuk
 * sub-halamannya (mis. /admin/events/123). Halaman di luar menu (mis. /admin/artists) tidak menandai menu apa pun.
 */
export function isNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (href === "/admin") return path === "/admin";
  return path === href || path.startsWith(`${href}/`);
}

export default function AdminShell({
  userName,
  onLogout,
  children,
}: {
  userName: string;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const initials = userName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          className="fixed inset-0 z-30 bg-gray-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-gray-200 bg-white transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo Header */}
        <div className="flex h-20 items-center justify-between border-b border-gray-200 px-6">
          <Link href="/admin" aria-label="Lok-in Admin" className="flex items-center gap-3">
            <LokinLogo className="h-10 w-auto" />
            <div>
              <p className="text-sm font-bold text-gray-900">Lok-in</p>
              <p className="text-xs font-medium text-gray-500">Admin Panel</p>
            </div>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Navigasi admin" className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-gray-500">
            Main Menu
          </p>
          {navigation.map(({ label, href, icon: Icon }) => {
            const isActive = isNavActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-teal-50 text-teal-700 shadow-sm"
                    : "text-gray-700 hover:bg-gray-50 hover:text-teal-600"
                }`}
              >
                <Icon
                  size={20}
                  className={isActive ? "text-teal-600" : "text-gray-400 group-hover:text-teal-600"}
                />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Info Card */}
        <div className="border-t border-gray-200 p-4">
          <div className="rounded-xl bg-gradient-to-br from-teal-50 to-blue-50 p-4">
            <p className="text-xs font-bold text-teal-900">Portal Pengelola</p>
            <p className="mt-1 text-xs leading-relaxed text-teal-700">
              Kelola event, tiket, dan pesanan dalam satu platform
            </p>
          </div>
        </div>

        {/* Logout */}
        <div className="border-t border-gray-200 p-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 transition-all hover:bg-red-50"
          >
            <LogOut size={18} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-72">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-200 bg-white px-6 shadow-sm">
          <button
            type="button"
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka menu"
          >
            <Menu size={22} />
          </button>

          <div className="hidden lg:block">
            <p className="text-sm font-medium text-gray-500">Welcome back,</p>
            <h1 className="text-lg font-bold text-gray-900">{userName}</h1>
          </div>

          <div className="ml-auto flex items-center gap-4">
            {/* Notifikasi Bell */}

            {/* User Profile */}
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold text-gray-900">{userName}</p>
                <p className="text-xs text-gray-500">Administrator</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-teal-600 text-sm font-bold text-white shadow-lg">
                {initials}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="mx-auto max-w-[1600px] px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
