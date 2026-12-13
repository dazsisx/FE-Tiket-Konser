"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  RefreshCw,
  Ticket,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchAdminDashboard,
  formatRupiah,
  getImageUrl,
  type AdminDashboard as AdminDashboardData,
} from "@/utils/api";
import AdminShell from "./AdminShell";

// Status di database: draft | aktif | ditutup | selesai
const eventStatusMeta: Record<string, { label: string; sales: string; className: string }> = {
  aktif: { label: "aktif", sales: "Penjualan buka", className: "bg-[#ECFDF5] text-[#047857]" },
  ditutup: { label: "ditutup", sales: "Penjualan tutup", className: "bg-gray-100 text-gray-500" },
  draft: { label: "draft", sales: "Belum dipublikasikan", className: "bg-amber-50 text-amber-800" },
  selesai: { label: "selesai", sales: "Acara selesai", className: "bg-slate-100 text-slate-600" },
};

function StatCard({ 
  label, 
  value, 
  detail, 
  icon: Icon,
  color = "teal",
  trend
}: { 
  label: string; 
  value: string; 
  detail: string; 
  icon: typeof Ticket;
  color?: "teal" | "blue" | "purple" | "orange";
  trend?: { value: string; isUp: boolean };
}) {
  const colorClasses = {
    teal: "bg-teal-50 text-teal-600",
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-lg hover:border-teal-200">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br from-teal-50 to-transparent opacity-50"></div>
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-600">{label}</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900">{value}</p>
            <p className="mt-2 text-xs text-gray-500">{detail}</p>
            {trend && (
              <div className="mt-3 flex items-center gap-1.5">
                <div className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  trend.isUp ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                }`}>
                  <TrendingUp size={12} className={trend.isUp ? "" : "rotate-180"} />
                  {trend.value}
                </div>
                <span className="text-xs text-gray-500">vs bulan lalu</span>
              </div>
            )}
          </div>
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colorClasses[color]} transition-transform group-hover:scale-110`}>
            <Icon size={22} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/admin/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/");
      return;
    }

    fetchAdminDashboard()
      .then(setDashboard)
      .catch((err) => setError(err instanceof Error ? err.message : "Dashboard gagal dimuat."))
      .finally(() => setLoading(false));
  }, [authLoading, router, user]);

  if (authLoading || !user || user.role !== "admin") {
    return <main className="min-h-screen bg-[#F7FAF8]" />;
  }

  const summary = dashboard?.ringkasan;

  return (
    <AdminShell active="dashboard" userName={user.nama} onLogout={logout}>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-[#F59E0B]">RINGKASAN OPERASIONAL</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">Hari ini di Lok-in</h2>
          <p className="mt-2 text-sm text-[#6B7280]">Pantau acara dan transaksi yang perlu ditindaklanjuti.</p>
        </div>
        <Link href="/admin/events" className="flex w-fit items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(15,118,110,0.18)] transition-all hover:bg-[#0D6560] hover:shadow-[0_12px_30px_rgba(15,118,110,0.25)]">
          Kelola acara <ArrowUpRight size={16} />
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!!summary?.refund_tertunda && (
        <div role="status" className="mb-6 flex flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-[#FFFCF4] px-4 py-3 text-sm text-[#8A5A13] sm:flex-row sm:items-center">
          <span>
            <b>{summary.refund_tertunda.toLocaleString("id-ID")} refund belum selesai.</b> Pesanan sudah dibatalkan tetapi dana pembeli belum terkonfirmasi kembali.
          </span>
          <Link href="/admin/orders" className="font-bold underline hover:text-[#6B4810]">
            Tindak lanjuti di Pesanan
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Pendapatan"
            value={formatRupiah(summary?.total_pendapatan ?? 0)}
            detail={`${summary?.pesanan_lunas ?? 0} transaksi lunas`}
            icon={CircleDollarSign}
            color="teal"
            trend={{ value: "+12.5%", isUp: true }}
          />
          <StatCard
            label="Tiket Terjual"
            value={(summary?.total_tiket_terjual ?? 0).toLocaleString("id-ID")}
            detail="Dari seluruh transaksi"
            icon={Ticket}
            color="blue"
            trend={{ value: "+8.3%", isUp: true }}
          />
          <StatCard
            label="Event Aktif"
            value={`${summary?.event_buka ?? 0}/${summary?.total_event ?? 0}`}
            detail="Penjualan sedang buka"
            icon={CalendarDays}
            color="purple"
          />
          <StatCard
            label="Pending Review"
            value={`${summary?.pesanan_pending ?? 0}`}
            detail="Menunggu verifikasi"
            icon={AlertCircle}
            color="orange"
          />
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Quick Actions */}
        <section className="rounded-2xl border border-gray-200 bg-gradient-to-br from-teal-50 to-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Quick Actions</h3>
              <p className="mt-1 text-sm text-gray-600">Akses cepat fitur penting</p>
            </div>
            <Wallet className="text-teal-600" size={22} />
          </div>
          <div className="mt-5 space-y-2">
            <Link
              href="/admin/events"
              className="flex items-center justify-between rounded-lg bg-white p-3 text-sm font-semibold text-gray-900 transition-all hover:bg-teal-50 hover:text-teal-700"
            >
              <span>Tambah Event Baru</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/admin/orders"
              className="flex items-center justify-between rounded-lg bg-white p-3 text-sm font-semibold text-gray-900 transition-all hover:bg-teal-50 hover:text-teal-700"
            >
              <span>Verifikasi Pembayaran</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/admin/scan"
              className="flex items-center justify-between rounded-lg bg-white p-3 text-sm font-semibold text-gray-900 transition-all hover:bg-teal-50 hover:text-teal-700"
            >
              <span>Scan Tiket</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/admin/laporan"
              className="flex items-center justify-between rounded-lg bg-white p-3 text-sm font-semibold text-gray-900 transition-all hover:bg-teal-50 hover:text-teal-700"
            >
              <span>Lihat Laporan</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        {/* Event Terdekat */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Event Terdekat</h3>
              <p className="mt-1 text-sm text-gray-600">Jadwal paling dekat</p>
            </div>
            <CalendarDays className="text-purple-600" size={22} />
          </div>
          <div className="mt-5 space-y-3 max-h-80 overflow-y-auto">
            {dashboard?.top_event?.length ? (
              dashboard.top_event.slice(0, 5).map((event) => {
                const posterUrl = getImageUrl(event.poster);
                const meta = eventStatusMeta[event.status] ?? eventStatusMeta.draft;
                return (
                  <div key={event.id} className="group flex items-center gap-3 rounded-lg border border-gray-100 p-3 transition-all hover:border-teal-200 hover:bg-teal-50/30">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      {posterUrl ? (
                        <Image
                          src={posterUrl}
                          alt=""
                          width={56}
                          height={56}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <CalendarDays className="text-gray-400" size={24} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-gray-900 group-hover:text-teal-700">{event.nama_event}</p>
                      <p className="mt-1 truncate text-xs text-gray-500">{event.lokasi}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.className}`}>
                          {meta.label}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-10 text-center text-sm text-gray-400">Belum ada event</p>
            )}
          </div>
        </section>

        {/* Pending Verification */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Pending Review</h3>
              <p className="mt-1 text-sm text-gray-600">Perlu verifikasi</p>
            </div>
            <Users className="text-orange-600" size={22} />
          </div>
          <div className="mt-5 space-y-3 max-h-80 overflow-y-auto">
            {dashboard?.pesanan_menunggu_verifikasi?.length ? (
              dashboard.pesanan_menunggu_verifikasi.slice(0, 5).map((order) => (
                <div key={order.id} className="rounded-lg border border-gray-100 p-3 transition-all hover:border-orange-200 hover:bg-orange-50/30">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-gray-900">{order.user?.nama ?? "Pelanggan"}</p>
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {order.event?.nama_event ?? "Event"} · {order.jumlah} tiket
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-teal-600">
                      {formatRupiah(order.total_harga)}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-gray-400">ID: #{order.id}</span>
                    <Link
                      href={`/admin/orders`}
                      className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                    >
                      Review →
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-10 text-center text-sm text-gray-400">Tidak ada pending</p>
            )}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}