"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import CancelOrderDialog from "./CancelOrderDialog";
import { MIDTRANS_EXPIRY_MENIT, POLL_INTERVAL_MS } from "./config";
import { buyerName, isVoided, orderDate } from "./format";
import { checkOfflineOrderStatus, formatRupiah, type PesananOffline } from "@/utils/api";

function formatSisa(ms: number): string {
  const total = Math.max(Math.ceil(ms / 1000), 0);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Layar tunggu pembayaran Midtrans di loket: tampilkan QR, cek status ke backend tiap beberapa detik,
 * dan lanjut ke struk begitu pembeli membayar. Backend yang menanyakan ke Midtrans, jadi tetap jalan
 * walau webhook belum sampai (mis. saat dev di localhost).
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
  const [now, setNow] = useState(() => Date.now());
  const [cancelOpen, setCancelOpen] = useState(false);
  const inFlight = useRef(false);
  const failures = useRef(0);
  const onPaidRef = useRef(onPaid);
  useEffect(() => { onPaidRef.current = onPaid; }, [onPaid]);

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
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { window.clearInterval(poll); window.clearInterval(tick); };
  }, [pending, check]);

  const created = new Date(orderDate(current) ?? now).getTime();
  const sisaMs = created + MIDTRANS_EXPIRY_MENIT * 60 * 1000 - now;
  const habisWaktu = pending && sisaMs <= 0;

  if (!pending) {
    const batal = isVoided(current);
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
        <p className="text-lg font-bold">{batal ? "Transaksi dibatalkan" : current.status_bayar === "kadaluarsa" ? "Waktu pembayaran habis" : "Pembayaran tidak berhasil"}</p>
        <p className="mt-2 text-sm text-[#6B7280]">Tiket tidak diterbitkan dan stok sudah dikembalikan. Buat transaksi baru jika pembeli masih ingin membeli.</p>
        <button type="button" onClick={() => onNew()} className="mt-5 h-[46px] w-full rounded-xl bg-[#0F766E] text-sm font-bold text-white hover:bg-[#0D9488]">Transaksi baru</button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">Menunggu pembayaran</p>
      <h3 className="mt-1 text-xl font-bold">{current.event?.nama_event ?? "Acara"}</h3>
      <p className="mt-1 text-sm text-[#6B7280]">{current.jumlah} tiket {current.kategori_tiket?.nama_kelas ?? ""} · {buyerName(current)} · transaksi #{current.id}</p>

      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        {current.payment_qr ? (
          <Image src={current.payment_qr} alt="QR pembayaran Midtrans" width={220} height={220} unoptimized className="h-[220px] w-[220px] rounded-xl border border-[#E5E7EB]" />
        ) : (
          <div className="flex h-[220px] w-[220px] items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] text-xs text-[#9CA3AF]">QR tidak tersedia</div>
        )}
        <div className="w-full flex-1">
          <p className="text-3xl font-bold text-[#0F766E]">{formatRupiah(current.total_harga)}</p>
          <p className={`mt-2 text-sm font-semibold ${habisWaktu ? "text-red-600" : "text-[#6B7280]"}`}>
            {habisWaktu ? "Waktu habis, memeriksa status terakhir…" : `Berlaku ${formatSisa(sisaMs)} lagi`}
          </p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-[#4B5563]">
            <li>Minta pembeli memindai QR dengan kamera HP.</li>
            <li>Pembeli memilih QRIS, e-wallet, virtual account, atau kartu, lalu membayar.</li>
            <li>Halaman ini otomatis lanjut ke struk dan tiket begitu pembayaran masuk.</li>
          </ol>
          <p className="mt-3 flex items-center gap-2 text-xs text-[#6B7280]" aria-live="polite">
            {checking ? <Loader2 size={14} className="animate-spin" /> : <span className="h-2 w-2 rounded-full bg-amber-400" />}
            {checking ? "Memeriksa pembayaran…" : "Menunggu pembayaran masuk"}
          </p>
          {checkError && <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{checkError}</div>}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" disabled={checking} onClick={() => void check()} className="flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6] disabled:opacity-60"><RefreshCw size={16} /> Cek status sekarang</button>
        {current.payment_url && (
          <a href={current.payment_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6]"><ExternalLink size={16} /> Buka halaman bayar</a>
        )}
        <button type="button" onClick={() => setCancelOpen(true)} className="rounded-lg border border-red-200 px-3.5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">Batalkan transaksi</button>
      </div>

      {cancelOpen && (
        <CancelOrderDialog
          order={current}
          defaultAlasan="Dibatalkan sebelum dibayar"
          onClose={() => setCancelOpen(false)}
          onDone={(updated) => { setCancelOpen(false); setCurrent(updated); onNew("Transaksi dibatalkan dan stok dikembalikan."); }}
        />
      )}
    </div>
  );
}
