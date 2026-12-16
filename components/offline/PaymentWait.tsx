"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { CheckCircle2, Clock3, Loader2, RefreshCw } from "lucide-react";
import { MIDTRANS_CLIENT_KEY, POLL_INTERVAL_MS } from "./config";
import SnapEmbed, { parseSnapUrl } from "./SnapEmbed";
import { isVoided } from "./format";
import { checkOfflineOrderStatus, type PesananOffline } from "@/utils/api";

/**
 * Layar tunggu pembayaran Midtrans di loket. Dua kolom di desktop:
 * kiri = status pembayaran + tombol cek, kanan = pilihan metode pembayaran (Snap, atau QR bila Snap tidak tersedia).
 * Begitu lunas, parent otomatis pindah ke struk lewat onPaid.
 */
export default function PaymentWait({
  order,
  onPaid,
  onNew,
}: {
  order: PesananOffline;
  /** Pembayaran terkonfirmasi: order sudah lunas lengkap dengan tiket. */
  onPaid: (order: PesananOffline) => void;
  /** Transaksi berakhir tanpa pembayaran (kedaluwarsa/dibatalkan) dan petugas ingin mulai lagi. */
  onNew: (notice?: string) => void;
}) {
  const [current, setCurrent] = useState(order);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [snapFailed, setSnapFailed] = useState<string | null>(null);
  const inFlight = useRef(false);
  const failures = useRef(0);
  const onPaidRef = useRef(onPaid);
  useEffect(() => { onPaidRef.current = onPaid; }, [onPaid]);

  const snapUrl = MIDTRANS_CLIENT_KEY && !snapFailed ? parseSnapUrl(order.payment_url) : null;
  const pending = current.status_bayar === "pending" && !isVoided(current);

  const check = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setChecking(true);
    try {
      const updated = await checkOfflineOrderStatus(order.id);
      failures.current = 0;
      setCheckError(null);
      setCurrent(updated);
      if (updated.status_bayar === "lunas") onPaidRef.current(updated);
    } catch (err) {
      failures.current += 1;
      // Gangguan sesaat tidak perlu mengganggu kasir; tampilkan hanya kalau berulang.
      if (failures.current >= 3) setCheckError(err instanceof Error ? err.message : "Status pembayaran gagal dicek.");
    } finally {
      inFlight.current = false;
      setChecking(false);
    }
  }, [order.id]);

  useEffect(() => {
    if (!pending) return;
    const poll = window.setInterval(() => void check(), POLL_INTERVAL_MS);
    return () => window.clearInterval(poll);
  }, [pending, check]);

  if (!pending) {
    const batal = isVoided(current);
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
        <p className="text-lg font-bold">{batal ? "Transaksi dibatalkan" : current.status_bayar === "kadaluarsa" ? "Waktu pembayaran habis" : "Pembayaran tidak berhasil"}</p>
        <p className="mt-2 text-sm text-[#6B7280]">Tiket tidak diterbitkan dan stok sudah dikembalikan. Buat transaksi baru jika pembeli masih ingin membeli.</p>
        <button type="button" onClick={() => onNew()} className="mt-5 h-[46px] w-full rounded-xl bg-[#0F766E] text-sm font-bold text-white hover:bg-[#0D9488]">Transaksi baru</button>
      </div>
    );
  }

  const lunas = current.status_bayar === "lunas";

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      {/* Kiri: status pembayaran */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:sticky lg:top-6" aria-live="polite">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6B7280]">Status pembayaran</p>

        <div className="mt-5 flex items-center gap-4">
          <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${lunas ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-500"}`}>
            {lunas ? <CheckCircle2 size={28} /> : <Clock3 size={28} />}
          </div>
          <div>
            <p className="text-xl font-bold leading-tight">{lunas ? "Pembayaran berhasil" : "Belum dibayar"}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#6B7280]">
              {checking && <Loader2 size={14} className="animate-spin" />}
              {lunas ? "Membuka struk dan tiket…" : checking ? "Memeriksa pembayaran…" : "Dicek otomatis tiap beberapa detik"}
            </p>
          </div>
        </div>

        {checkError && (
          <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{checkError}</div>
        )}

        <button
          type="button"
          disabled={checking}
          onClick={() => void check()}
          className="mt-6 flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] text-sm font-bold text-white hover:bg-[#0D9488] disabled:opacity-60"
        >
          <RefreshCw size={16} className={checking ? "animate-spin" : ""} /> Cek status pembayaran
        </button>
      </section>

      {/* Kanan: metode pembayaran */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
        {snapUrl ? (
          <SnapEmbed
            snapUrl={snapUrl}
            onActivity={() => void check()}
            onFailed={(message) => setSnapFailed(`${message} Menampilkan QR sebagai gantinya.`)}
          />
        ) : (
          <div className="flex flex-col items-center gap-3 p-6">
            {snapFailed && <div role="status" className="w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{snapFailed}</div>}
            {current.payment_qr ? (
              <Image src={current.payment_qr} alt="QR pembayaran non-tunai" width={240} height={240} unoptimized className="h-[240px] w-[240px] rounded-xl border border-[#E5E7EB]" />
            ) : (
              <div className="flex h-[240px] w-[240px] items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] text-xs text-[#9CA3AF]">QR tidak tersedia</div>
            )}
            <p className="text-center text-sm text-[#6B7280]">Minta pembeli memindai QR ini lalu memilih metode pembayaran.</p>
          </div>
        )}
      </section>
    </div>
  );
}