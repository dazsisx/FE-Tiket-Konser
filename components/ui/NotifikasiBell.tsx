"use client";

import { useEffect, useState, useRef } from "react";
import { Bell, CheckCheck, CircleAlert, CreditCard, Inbox, Music2, ReceiptText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchNotifikasi,
  fetchNotifikasiCount,
  tandaiNotifikasiBaca,
  tandaiSemuaNotifikasiBaca,
  subscribeNotificationStream,
  type Notifikasi,
} from "@/utils/api";
import { useRouter } from "next/navigation";

export default function NotifikasiBell() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [notifikasi, setNotifikasi] = useState<Notifikasi[]>([]);
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch count notifikasi belum dibaca
  const loadCount = async () => {
    if (!token) return;
    try {
      const result = await fetchNotifikasiCount(token);
      setCount(result.count);
    } catch (error) {
      console.error("Error fetch count:", error);
    }
  };

  // Fetch daftar notifikasi (5 terakhir)
  const loadNotifikasi = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const result = await fetchNotifikasi(token, { limit: 5, belum_dibaca: false });
      setNotifikasi(result.data);
    } catch (error) {
      console.error("Error fetch notifikasi:", error);
    } finally {
      setLoading(false);
    }
  };

  // Muat awal + fallback polling bila koneksi stream terputus.
  useEffect(() => {
    if (!user || !token) return;
    
    loadCount();
    const interval = setInterval(loadCount, 60000);

    return () => clearInterval(interval);
  }, [user, token]);

  // SSE dengan Bearer token: pembaruan muncul tanpa refresh dan tanpa token di URL.
  useEffect(() => {
    if (!user || !token) return;
    return subscribeNotificationStream(
      token,
      (incoming) => {
        setCount((previous) => previous + (incoming.dibaca ? 0 : 1));
        setNotifikasi((previous) => [incoming, ...previous.filter((item) => item.id !== incoming.id)].slice(0, 5));
      },
      () => {
        // Polling tetap aktif sebagai fallback/reconnect ringan pada mount berikutnya.
      }
    );
  }, [token, user]);

  // Load notifikasi saat dropdown dibuka
  useEffect(() => {
    if (dropdownOpen && token) {
      loadNotifikasi();
    }
  }, [dropdownOpen, token]);

  // Close dropdown saat klik di luar
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };

    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  // Tandai satu notifikasi sebagai dibaca
  const handleBaca = async (id: number, link: string | null) => {
    if (!token) return;
    
    try {
      await tandaiNotifikasiBaca(token, id);
      
      // Update local state
      setNotifikasi((prev) =>
        prev.map((n) => (n.id === id ? { ...n, dibaca: true } : n))
      );
      const notification = notifikasi.find((item) => item.id === id);
      if (!notification?.dibaca) setCount((prev) => Math.max(0, prev - 1));
      
      // Redirect jika ada link
      if (link) {
        setDropdownOpen(false);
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
      setCount(0);
    } catch (error) {
      console.error("Error tandai semua baca:", error);
    }
  };

  // Format waktu relatif
  const formatWaktu = (tanggal: string) => {
    const now = new Date();
    const notifDate = new Date(tanggal);
    const diffMs = now.getTime() - notifDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Baru saja";
    if (diffMins < 60) return `${diffMins} menit lalu`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} hari lalu`;
    
    return notifDate.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  };

  // Icon berdasarkan jenis notifikasi
  const getIcon = (jenis: Notifikasi["jenis"]) => {
    switch (jenis) {
      case "pesanan_diterima":
      case "pembayaran_lunas":
        return "✅";
      case "pesanan_ditolak":
        return "❌";
      case "pesanan_baru":
        return <ReceiptText size={18} />;
      case "pembayaran_menunggu_verifikasi":
      case "pembayaran_lunas_admin":
        return <CreditCard size={18} />;
      case "event_baru":
        return <Music2 size={18} />;
      case "transaksi_offline_gagal":
        return <CircleAlert size={18} />;
      case "refund_selesai":
        return "💰";
      default:
        return <Inbox size={18} />;
    }
  };

  if (!user) return null;

  return (
    <div ref={dropdownRef} className="relative">
      {/* Bell Icon dengan Badge */}
      <button
        type="button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="relative rounded-xl border border-transparent p-2.5 text-[#44505f] transition-colors hover:border-[#dce8e4] hover:bg-[#f1f8f5] hover:text-[#0f766e]"
        aria-label="Notifikasi"
      >
        <Bell size={22} />
        {count > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#dc2626] px-1 text-[10px] font-bold text-white">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {/* Dropdown Notifikasi */}
      {dropdownOpen && (
        <div className="absolute right-0 top-14 z-50 w-[calc(100vw-2rem)] max-w-96 overflow-hidden rounded-2xl border border-[#dfe8e4] bg-white shadow-[0_24px_60px_rgba(24,55,47,0.18)]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <div><h3 className="font-bold text-[#17352f]">Notifikasi</h3><p className="mt-0.5 text-xs text-[#71817c]">Update penting untuk akun ini</p></div>
            {count > 0 && (
              <button
                type="button"
                onClick={handleBacaSemua}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#0F766E] hover:bg-[#ecfdf5]"
              >
                <CheckCheck size={14} />
                Tandai semua dibaca
              </button>
            )}
          </div>

          {/* List Notifikasi */}
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-sm text-[#71817c]">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#0F766E] border-t-transparent" />
              </div>
            ) : notifikasi.length === 0 ? (
              <div className="p-9 text-center text-sm text-[#71817c]">
                <Inbox className="mx-auto mb-2 text-[#9bb5ac]" size={26} />
                Belum ada notifikasi untuk ditampilkan.
              </div>
            ) : (
              notifikasi.map((notif) => (
                <div
                  key={notif.id}
                  className={`border-b border-[#edf2f0] px-4 py-3 transition-colors hover:bg-[#f7fbf9] ${
                    !notif.dibaca ? "bg-[#edf8f4]" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleBaca(notif.id, notif.link)}
                    className="w-full text-left"
                  >
                      <div className="flex gap-3">
                       <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0f766e] shadow-sm">{getIcon(notif.jenis)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-[#1f2937]">
                          {notif.judul}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#65736f] line-clamp-2">
                          {notif.pesan}
                        </p>
                        <p className="mt-1 text-[11px] text-[#91a09b]">
                          {formatWaktu(notif.created_at)}
                        </p>
                      </div>
                      {!notif.dibaca && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#0F766E]" />
                      )}
                    </div>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifikasi.length > 0 && (
            <div className="border-t border-[#e8efec] px-4 py-3 text-center">
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  router.push(user.role === "admin" ? "/admin/orders" : user.role === "admin_offline" ? "/admin/offline/riwayat" : "/profile");
                }}
                className="text-sm font-semibold text-[#0F766E] hover:underline"
              >
                Lihat semua notifikasi
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
