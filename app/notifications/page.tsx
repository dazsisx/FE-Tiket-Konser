"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCheck, ChevronLeft, ChevronRight, CircleAlert, CreditCard, Inbox, Music2, ReceiptText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import {
  fetchNotifikasi,
  tandaiNotifikasiBaca,
  tandaiSemuaNotifikasiBaca,
  subscribeNotificationStream,
  type Notifikasi,
} from "@/utils/api";

const PAGE_SIZE = 20;

export default function NotificationsPage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [notifikasi, setNotifikasi] = useState<Notifikasi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<"semua" | "belum_dibaca">("semua");

  // Load notifikasi
  const loadNotifikasi = async () => {
    if (!token) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchNotifikasi(token, {
        limit: PAGE_SIZE,
        offset,
        belum_dibaca: filter === "belum_dibaca",
      });
      
      setNotifikasi(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat notifikasi");
    } finally {
      setLoading(false);
    }
  };

  // Load awal dan saat filter/page berubah
  useEffect(() => {
    if (user && token) {
      loadNotifikasi();
    }
  }, [user, token, page, filter]);

  // Real-time update
  useEffect(() => {
    if (!user || !token) return;
    
    return subscribeNotificationStream(
      token,
      (incoming) => {
        setNotifikasi((prev) => {
          // Jika notif baru dan kita di halaman pertama filter "semua"
          if (page === 1 && filter === "semua") {
            return [incoming, ...prev.filter((item) => item.id !== incoming.id)].slice(0, PAGE_SIZE);
          }
          // Update notif yang sudah ada
          const index = prev.findIndex((item) => item.id === incoming.id);
          if (index !== -1) {
            const updated = [...prev];
            updated[index] = incoming;
            return updated;
          }
          return prev;
        });
        
        // Update total jika notif baru dan belum dibaca
        if (!incoming.dibaca && filter === "semua") {
          setTotal((prev) => prev + 1);
        }
      },
      (error) => {
        console.error("Stream error:", error);
      }
    );
  }, [user, token, page, filter]);

  // Tandai satu notifikasi sebagai dibaca
  const handleBaca = async (id: number, link: string | null) => {
    if (!token) return;
    
    try {
      await tandaiNotifikasiBaca(token, id);
      
      // Update local state
      setNotifikasi((prev) =>
        prev.map((n) => (n.id === id ? { ...n, dibaca: true } : n))
      );
      
      // Redirect jika ada link
      if (link) {
        router.push(link);
      }
    } catch (error) {
      console.error("Error tandai baca:", error);
    }
  };

  // Tandai semua sebagai dibaca
  const handleBacaSemua = async () => {
    if (!token) return;
    
    try {
      await tandaiSemuaNotifikasiBaca(token);
      
      // Update local state
      setNotifikasi((prev) => prev.map((n) => ({ ...n, dibaca: true })));
    } catch (error) {
      console.error("Error tandai semua baca:", error);
    }
  };

  // Format waktu
  const formatWaktu = (tanggal: string) => {
    const date = new Date(tanggal);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Baru saja";
    if (diffMins < 60) return `${diffMins} menit lalu`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} hari lalu`;
    
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  };

  // Icon berdasarkan jenis notifikasi
  const getIcon = (jenis: Notifikasi["jenis"]) => {
    switch (jenis) {
      case "pesanan_diterima":
      case "pembayaran_lunas":
        return <CheckCheck size={20} className="text-green-600" />;
      case "pesanan_ditolak":
        return <CircleAlert size={20} className="text-red-600" />;
      case "pesanan_baru":
        return <ReceiptText size={20} className="text-blue-600" />;
      case "pembayaran_menunggu_verifikasi":
      case "pembayaran_lunas_admin":
        return <CreditCard size={20} className="text-purple-600" />;
      case "event_baru":
        return <Music2 size={20} className="text-indigo-600" />;
      case "transaksi_offline_gagal":
        return <CircleAlert size={20} className="text-orange-600" />;
      case "refund_selesai":
        return <CheckCheck size={20} className="text-emerald-600" />;
      default:
        return <Inbox size={20} className="text-gray-600" />;
    }
  };

  // Redirect if not logged in
  useEffect(() => {
    if (!user && !loading) {
      router.push("/auth/login");
    }
  }, [user, loading, router]);

  if (!user) {
    return (
      <main className="min-h-screen bg-[#F7FAF8] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#0F766E] border-t-transparent"></div>
          <p className="mt-4 text-sm text-[#6B7280]">Memuat...</p>
        </div>
      </main>
    );
  }

  const pageCount = Math.ceil(total / PAGE_SIZE);
  const belumDibacaCount = notifikasi.filter((n) => !n.dibaca).length;

  return (
    <main className="min-h-screen bg-[#F7FAF8]">
      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <button
              onClick={() => router.back()}
              className="rounded-lg p-2 hover:bg-white transition-colors"
              aria-label="Kembali"
            >
              <ChevronLeft size={24} />
            </button>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#0F766E]/10 p-3">
                <Bell size={24} className="text-[#0F766E]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#17352f]">Notifikasi</h1>
                <p className="text-sm text-[#6B7280]">
                  {total} notifikasi {filter === "belum_dibaca" ? "belum dibaca" : "total"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter dan Action Bar */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex gap-2">
            <button
              onClick={() => {
                setFilter("semua");
                setPage(1);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                filter === "semua"
                  ? "bg-[#0F766E] text-white"
                  : "text-[#6B7280] hover:bg-[#F4F8F6]"
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => {
                setFilter("belum_dibaca");
                setPage(1);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                filter === "belum_dibaca"
                  ? "bg-[#0F766E] text-white"
                  : "text-[#6B7280] hover:bg-[#F4F8F6]"
              }`}
            >
              Belum Dibaca {belumDibacaCount > 0 && `(${belumDibacaCount})`}
            </button>
          </div>

          {belumDibacaCount > 0 && (
            <button
              onClick={handleBacaSemua}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-4 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#F4F8F6]"
            >
              <CheckCheck size={16} />
              Tandai Semua Dibaca
            </button>
          )}
        </div>

        {/* Notifikasi List */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
          {error && (
            <div className="p-4 border-b border-red-200 bg-red-50 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#0F766E] border-t-transparent"></div>
              <p className="mt-4 text-sm text-[#6B7280]">Memuat notifikasi...</p>
            </div>
          ) : notifikasi.length === 0 ? (
            <div className="p-12 text-center">
              <Inbox className="mx-auto mb-4 text-[#9bb5ac]" size={48} />
              <p className="text-lg font-semibold text-[#17352f]">Tidak ada notifikasi</p>
              <p className="mt-2 text-sm text-[#6B7280]">
                {filter === "belum_dibaca"
                  ? "Semua notifikasi sudah dibaca"
                  : "Notifikasi akan muncul di sini"}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#EEF0EF]">
                {notifikasi.map((notif) => (
                  <div
                    key={notif.id}
                    className={`transition-colors hover:bg-[#F7FBF9] ${
                      !notif.dibaca ? "bg-[#EDF8F4]" : ""
                    }`}
                  >
                    <button
                      onClick={() => handleBaca(notif.id, notif.link)}
                      className="w-full p-4 text-left"
                    >
                      <div className="flex gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                          {getIcon(notif.jenis)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="font-semibold text-[#1F2937]">
                                {notif.judul}
                              </h3>
                              <p className="mt-1 text-sm text-[#65736f] leading-relaxed">
                                {notif.pesan}
                              </p>
                            </div>
                            {!notif.dibaca && (
                              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#0F766E]" />
                            )}
                          </div>
                          
                          <div className="mt-2 flex items-center gap-3 text-xs text-[#91a09b]">
                            <span>{formatWaktu(notif.created_at)}</span>
                            {notif.link && (
                              <span className="text-[#0F766E]">• Lihat detail</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {pageCount > 1 && (
                <div className="flex items-center justify-between border-t border-[#E5E7EB] px-4 py-3">
                  <span className="text-sm text-[#6B7280]">
                    Halaman {page} dari {pageCount}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8DEDA] hover:bg-[#F4F8F6] disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                      disabled={page >= pageCount}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8DEDA] hover:bg-[#F4F8F6] disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label="Halaman berikutnya"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
