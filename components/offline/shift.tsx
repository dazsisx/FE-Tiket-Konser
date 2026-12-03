"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Wallet } from "lucide-react";
import OfflineShell from "./OfflineShell";
import ShiftRincian from "./ShiftRincian";
import ShiftDetailDialog, { selisihInfo } from "./ShiftDetailDialog";
import { useOfflineGuard } from "./useOfflineGuard";
import { formatDateTime } from "./format";
import {
  closeShift,
  fetchCurrentShift,
  fetchShifts,
  formatRupiah,
  openShift,
  type ShiftKasir,
} from "@/utils/api";

const inputClass = "h-11 w-full rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]";

function parseUang(text: string): number | null {
  const clean = text.replace(/[^\d]/g, "");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isSafeInteger(n) ? n : null;
}

export default function OfflineShiftPage() {
  const { user, ready, logout } = useOfflineGuard();
  const [shift, setShift] = useState<ShiftKasir | null>(null);
  const [wajib, setWajib] = useState(false);
  const [history, setHistory] = useState<ShiftKasir[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [kasAwal, setKasAwal] = useState("");
  const [hitung, setHitung] = useState("");
  const [hitungManual, setHitungManual] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      // Shift terbuka (sudah beserta rincian kas) diambil lebih dulu dan ditampilkan apa pun hasil riwayat.
      const current = await fetchCurrentShift();
      setWajib(current.shift_wajib);
      setShift(current.shift);
      try {
        const list = await fetchShifts({ limit: 10, status: "ditutup" });
        setHistory(list.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Riwayat shift gagal dimuat.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Data shift gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  if (!user) return <main className="min-h-screen bg-[#F7FAF8]" />;

  async function handleOpen(event: FormEvent) {
    event.preventDefault();
    const nilai = kasAwal.trim() === "" ? 0 : parseUang(kasAwal);
    if (nilai === null) { setError("Kas awal harus berupa angka."); return; }
    setSubmitting(true); setError(null); setNotice(null);
    try {
      await openShift(nilai);
      setKasAwal("");
      setNotice("Shift dibuka. Selamat bertugas.");
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Shift gagal dibuka.";
      await load(); // sinkronkan tampilan (mis. shift ternyata sudah terbuka)
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClose(event: FormEvent) {
    event.preventDefault();
    if (!shift) return;
    // Default: tercatat otomatis oleh sistem. Hitung manual hanya bila petugas mencentangnya.
    let nilai: number | undefined;
    if (hitungManual) {
      const n = parseUang(hitung);
      if (n === null) { setError("Isi jumlah uang tunai yang Anda hitung di laci, atau matikan hitung manual."); return; }
      const sistem = shift.rincian?.tunai.seharusnya ?? null;
      if (sistem !== null && n !== sistem && catatan.trim().length < 3) {
        setError(`Ada selisih ${formatRupiah(Math.abs(n - sistem))}. Isi catatan penyebabnya.`);
        return;
      }
      nilai = n;
    }
    setSubmitting(true); setError(null); setNotice(null);
    try {
      const res = await closeShift(shift.id, { ...(nilai !== undefined ? { kas_tunai_hitung: nilai } : {}), ...(catatan.trim() ? { catatan: catatan.trim() } : {}) });
      setHitung(""); setCatatan(""); setHitungManual(false);
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Shift gagal ditutup.");
    } finally {
      setSubmitting(false);
    }
  }

  const sistem = shift?.rincian?.tunai.seharusnya ?? null;
  const hitungNum = parseUang(hitung);
  const selisihLive = sistem !== null && hitungNum !== null ? hitungNum - sistem : null;

  return (
    <OfflineShell active="shift" userName={user.nama} onLogout={logout}>
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">KAS LOKET</p>
        <h2 className="mt-1 text-3xl font-bold tracking-tight">Shift Kasir</h2>
        <p className="mt-2 text-sm text-[#6B7280]">Buka shift dengan kas awal, lalu jual seperti biasa. Saat selesai, tutup shift: rekap tercatat otomatis dan terkirim ke admin. Tunai dan Midtrans dilaporkan terpisah.</p>
      </div>

      {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading ? <div className="h-48 animate-pulse rounded-2xl bg-white" /> : shift ? (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6" aria-label="Shift berjalan">
          <div className="flex items-center gap-2"><Wallet size={18} className="text-[#0F766E]" /><h3 className="font-bold">Shift berjalan</h3></div>
          <p className="mt-1 text-sm text-[#6B7280]">Dibuka {formatDateTime(shift.dibuka_pada)} · kas awal {formatRupiah(shift.kas_awal)}</p>
          {shift.rincian && <div className="mt-4"><ShiftRincian rincian={shift.rincian} /></div>}
          <form onSubmit={handleClose} className="mt-6 space-y-4 border-t border-[#EEF0EF] pt-5">
            <h4 className="font-bold">Tutup shift</h4>
            <p className="rounded-lg bg-[#F4F8F6] px-3 py-2.5 text-sm text-[#374151]">
              Penjualan sudah tercatat otomatis oleh sistem{sistem !== null ? <> — seharusnya ada <strong>{formatRupiah(sistem)}</strong> di laci</> : null}. Cek rincian di atas, lalu kirim ke admin. Anda tidak perlu mengisi apa pun.
            </p>
            <label className="block text-sm font-semibold">Catatan {hitungManual && selisihLive !== null && selisihLive !== 0 ? "(wajib karena ada selisih)" : "(opsional)"}
              <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={2} className="mt-1.5 w-full rounded-lg border border-[#D8DEDA] bg-white px-3 py-2 text-sm outline-none focus:border-[#0F766E]" />
            </label>
            <label className="flex items-center gap-2 text-sm text-[#374151]">
              <input type="checkbox" checked={hitungManual} onChange={(e) => setHitungManual(e.target.checked)} />
              Saya juga menghitung uang di laci (opsional)
            </label>
            {hitungManual && (
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Uang tunai yang dihitung di laci (Rp)
                  <input inputMode="numeric" value={hitung} onChange={(e) => setHitung(e.target.value)} placeholder="mis. 1500000" className={`${inputClass} mt-1.5`} />
                </label>
                {selisihLive !== null && <p className={`text-sm font-bold ${selisihInfo(selisihLive).className}`}>Selisih: {selisihInfo(selisihLive).label}</p>}
              </div>
            )}
            <button type="submit" disabled={submitting} className="rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-50">{submitting ? "Mengirim..." : "Tutup shift & kirim ke admin"}</button>
          </form>
        </section>
      ) : (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6" aria-label="Buka shift">
          <h3 className="font-bold">Buka shift baru</h3>
          <p className="mt-1 text-sm text-[#6B7280]">{wajib ? "Shift wajib dibuka sebelum menjual tiket." : "Disarankan dibuka agar kas tunai tercatat."} Masukkan uang kembalian yang ada di laci saat ini.</p>
          <form onSubmit={handleOpen} className="mt-4 flex max-w-md flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block flex-1 text-sm font-semibold">Kas awal (Rp)
              <input inputMode="numeric" value={kasAwal} onChange={(e) => setKasAwal(e.target.value)} placeholder="0" className={`${inputClass} mt-1.5`} />
            </label>
            <button type="submit" disabled={submitting} className="h-11 rounded-xl bg-[#0F766E] px-5 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-50">{submitting ? "Membuka..." : "Buka shift"}</button>
          </form>
        </section>
      )}

      <section className="mt-8 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white" aria-label="Riwayat shift">
        <div className="border-b border-[#E5E7EB] px-5 py-4"><h3 className="font-bold">Riwayat shift Anda</h3></div>
        {history.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead><tr className="bg-[#F8FAF9] text-[11px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="px-5 py-3 font-bold">Dibuka</th><th className="px-4 py-3 font-bold">Ditutup</th><th className="px-4 py-3 text-right font-bold">Kas dihitung</th><th className="px-4 py-3 font-bold">Selisih</th><th className="px-5 py-3" /></tr></thead>
              <tbody className="divide-y divide-[#EEF0EF]">
                {history.map((s) => {
                  const sel = selisihInfo(s.selisih, s.hitung_otomatis);
                  return (
                    <tr key={s.id}>
                      <td className="px-5 py-3 text-sm">{formatDateTime(s.dibuka_pada)}</td>
                      <td className="px-4 py-3 text-sm">{formatDateTime(s.ditutup_pada ?? undefined)}</td>
                      <td className="px-4 py-3 text-right text-sm">{s.hitung_otomatis ? "-" : s.kas_tunai_hitung === null ? "-" : formatRupiah(s.kas_tunai_hitung)}</td>
                      <td className={`px-4 py-3 text-sm font-bold ${sel.className}`}>{sel.label}</td>
                      <td className="px-5 py-3 text-right"><button type="button" onClick={() => setDetailId(s.id)} className="text-xs font-bold text-[#0F766E] hover:underline">Detail</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="px-5 py-10 text-center text-sm text-[#9CA3AF]">{loading ? "Memuat..." : "Belum ada shift yang ditutup."}</p>}
      </section>

      {detailId !== null && <ShiftDetailDialog shiftId={detailId} onClose={() => setDetailId(null)} />}
    </OfflineShell>
  );
}
