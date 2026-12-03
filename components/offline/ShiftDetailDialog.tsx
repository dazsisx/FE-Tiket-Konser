"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import ShiftRincian from "./ShiftRincian";
import { formatDateTime } from "./format";
import { fetchShiftDetail, formatRupiah, type ShiftKasir } from "@/utils/api";

export function selisihInfo(selisih: number | null, otomatis = false): { label: string; className: string } {
  if (otomatis) return { label: "Tercatat otomatis", className: "text-[#6B7280]" };
  if (selisih === null) return { label: "-", className: "text-[#6B7280]" };
  if (selisih === 0) return { label: "Pas", className: "text-emerald-700" };
  if (selisih < 0) return { label: `Kurang ${formatRupiah(Math.abs(selisih))}`, className: "text-red-700" };
  return { label: `Lebih ${formatRupiah(selisih)}`, className: "text-amber-700" };
}

/** Detail satu shift: waktu, kas, selisih, catatan, dan rincian tunai vs Midtrans. */
export default function ShiftDetailDialog({ shiftId, onClose }: { shiftId: number; onClose: () => void }) {
  const [shift, setShift] = useState<ShiftKasir | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchShiftDetail(shiftId)
      .then((res) => { if (!cancelled) setShift(res); })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "Detail shift gagal dimuat."); });
    return () => { cancelled = true; };
  }, [shiftId]);

  const sel = selisihInfo(shift?.selisih ?? null, shift?.hitung_otomatis ?? false);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F2937]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="shift-detail-judul">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <h3 id="shift-detail-judul" className="text-lg font-bold">Shift #{shiftId}{shift?.petugas ? ` · ${shift.petugas.nama}` : ""}</h3>
          <button type="button" aria-label="Tutup" onClick={onClose}><X size={20} /></button>
        </div>
        {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {!shift && !error && <div className="mt-4 h-40 animate-pulse rounded-xl bg-[#F4F8F6]" />}
        {shift && (
          <div className="mt-4 space-y-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-[#6B7280]">Dibuka</dt><dd className="font-semibold">{formatDateTime(shift.dibuka_pada)}</dd></div>
              <div><dt className="text-xs text-[#6B7280]">Ditutup</dt><dd className="font-semibold">{shift.ditutup_pada ? formatDateTime(shift.ditutup_pada) : "Masih terbuka"}</dd></div>
              <div><dt className="text-xs text-[#6B7280]">Kas tunai menurut sistem</dt><dd className="font-semibold">{shift.kas_tunai_sistem === null ? "-" : formatRupiah(shift.kas_tunai_sistem)}</dd></div>
              <div><dt className="text-xs text-[#6B7280]">Kas tunai dihitung</dt><dd className="font-semibold">{shift.hitung_otomatis ? "Tidak dihitung petugas" : shift.kas_tunai_hitung === null ? "-" : formatRupiah(shift.kas_tunai_hitung)}</dd></div>
              <div><dt className="text-xs text-[#6B7280]">Selisih</dt><dd className={`font-bold ${sel.className}`}>{sel.label}</dd></div>
              <div><dt className="text-xs text-[#6B7280]">Catatan</dt><dd className="font-semibold">{shift.catatan || "-"}</dd></div>
            </dl>
            {shift.rincian && <ShiftRincian rincian={shift.rincian} />}
          </div>
        )}
      </div>
    </div>
  );
}
