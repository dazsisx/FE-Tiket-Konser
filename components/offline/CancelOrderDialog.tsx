"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cancelOfflineOrder, formatRupiah, type PesananOffline } from "@/utils/api";
import { buyerName, metodeOf } from "./format";

/** Dialog pembatalan (void) transaksi: alasan wajib, hasilnya dicatat di backend (siapa, kapan, mengapa). */
export default function CancelOrderDialog({
  order,
  defaultAlasan = "",
  onClose,
  onDone,
}: {
  order: PesananOffline;
  defaultAlasan?: string;
  onClose: () => void;
  onDone: (updated: PesananOffline) => void;
}) {
  const [alasan, setAlasan] = useState(defaultAlasan);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pending = order.status_bayar === "pending";
  const midtransLunas = !pending && metodeOf(order) === "midtrans";

  async function submit() {
    const text = alasan.trim();
    if (text.length < 3) {
      setError("Alasan pembatalan wajib diisi (minimal 3 karakter).");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      onDone(await cancelOfflineOrder(order.id, text));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaksi gagal dibatalkan.");
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F2937]/50 p-4 print:hidden" role="dialog" aria-modal="true" aria-labelledby="batal-judul">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <h3 id="batal-judul" className="text-lg font-bold">Batalkan transaksi #{order.id}?</h3>
          <button type="button" aria-label="Tutup" disabled={submitting} onClick={onClose}><X size={20} /></button>
        </div>
        <p className="mt-3 text-sm text-[#6B7280]">
          {order.jumlah} tiket {order.kategori_tiket?.nama_kelas ?? ""} · {order.event?.nama_event ?? "Acara"} untuk{" "}
          <span className="font-semibold text-[#1F2937]">{buyerName(order)}</span> ({formatRupiah(order.total_harga)}).
        </p>
        <p className="mt-3 rounded-lg bg-[#FFFBEB] px-3 py-2.5 text-xs leading-relaxed text-[#92400E]">
          {pending
            ? "Pembayaran belum diterima. Sesi pembayaran non-tunai ditutup dan stok tiket dikembalikan."
            : midtransLunas
              ? "Pembeli sudah membayar non-tunai. Tiket akan dibatalkan dan stok dikembalikan, tetapi dana HARUS dikembalikan manual lewat dashboard payment gateway."
              : "Semua tiket pada transaksi ini dibatalkan (QR tidak bisa dipindai) dan stok dikembalikan. Kembalikan uang tunai kepada pembeli."}{" "}
          Tindakan ini tidak bisa dibatalkan.
        </p>
        <label htmlFor="alasan-batal" className="mt-4 block text-sm font-semibold">Alasan pembatalan *</label>
        <textarea id="alasan-batal" value={alasan} maxLength={200} rows={3} onChange={(e) => setAlasan(e.target.value)} placeholder="Contoh: salah pilih kategori" className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm outline-none focus:border-[#0F766E] focus:shadow-[0_0_0_4px_rgba(15,118,110,0.12)]" />
        {error && <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div>}
        <div className="mt-5 flex gap-3">
          <button type="button" disabled={submitting} onClick={onClose} className="h-[46px] flex-1 rounded-xl border border-[#D8DEDA] text-sm font-bold hover:bg-[#F4F8F6] disabled:opacity-50">Kembali</button>
          <button type="button" disabled={submitting} onClick={() => void submit()} className="h-[46px] flex-1 rounded-xl bg-red-600 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">{submitting ? "Membatalkan..." : "Batalkan transaksi"}</button>
        </div>
      </div>
    </div>
  );
}
