"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useAdminGuard } from "@/components/admin/useAdminGuard";
import ShiftDetailDialog, { selisihInfo } from "@/components/offline/ShiftDetailDialog";
import { formatDateTime } from "@/components/offline/format";
import { fetchPetugasLoket, fetchShifts, formatRupiah, type PetugasLoket, type ShiftListResponse } from "@/utils/api";

const PAGE_SIZE = 15;
const field = "h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]";

/** Riwayat shift kasir semua petugas loket (admin). */
export default function AdminShifts() {
  const { user, ready, logout } = useAdminGuard();
  const [petugas, setPetugas] = useState<PetugasLoket[]>([]);
  const [userId, setUserId] = useState("");
  const [status, setStatus] = useState<"" | "terbuka" | "ditutup">("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ShiftListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);

  useEffect(() => {
    if (!ready) return;
    fetchPetugasLoket().then(setPetugas).catch(() => setPetugas([]));
  }, [ready]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchShifts({ page, limit: PAGE_SIZE, status, user_id: userId || undefined, dari: dari || undefined, sampai: sampai || undefined }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Riwayat shift gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [page, status, userId, dari, sampai]);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  if (!user) return <main className="min-h-screen bg-[#F7FAF8]" />;

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setPage(1); };
  const ring = data?.ringkasan;

  return (
    <AdminShell active="loket-shift" userName={user.nama} onLogout={logout}>
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">LOKET</p>
        <h2 className="mt-1 text-3xl font-bold tracking-tight">Shift Kasir</h2>
        <p className="mt-2 text-sm text-[#6B7280]">Riwayat buka/tutup shift semua petugas loket. Hanya kas tunai yang direkonsiliasi.</p>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <select aria-label="Petugas" value={userId} onChange={(e) => resetPage(setUserId)(e.target.value)} className={field}>
          <option value="">Semua petugas</option>
          {petugas.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
        </select>
        <select aria-label="Status shift" value={status} onChange={(e) => resetPage(setStatus)(e.target.value as "" | "terbuka" | "ditutup")} className={field}>
          <option value="">Semua status</option>
          <option value="terbuka">Terbuka</option>
          <option value="ditutup">Ditutup</option>
        </select>
        <input type="date" aria-label="Dari tanggal" value={dari} max={sampai || undefined} onChange={(e) => resetPage(setDari)(e.target.value)} className={field} />
        <span className="text-xs text-[#9CA3AF]">s/d</span>
        <input type="date" aria-label="Sampai tanggal" value={sampai} min={dari || undefined} onChange={(e) => resetPage(setSampai)(e.target.value)} className={field} />
      </div>

      {ring && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Jumlah shift</p><p className="mt-2 text-2xl font-bold">{ring.jumlah_shift.toLocaleString("id-ID")}</p><p className="mt-1 text-xs text-[#9CA3AF]">{ring.shift_terbuka} masih terbuka · {ring.shift_otomatis} tercatat otomatis</p></div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Shift berselisih</p><p className="mt-2 text-2xl font-bold">{ring.shift_berselisih.toLocaleString("id-ID")}</p></div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Total kurang</p><p className="mt-2 text-2xl font-bold text-red-700">{formatRupiah(Math.abs(ring.total_kurang))}</p></div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Total lebih</p><p className="mt-2 text-2xl font-bold text-amber-700">{formatRupiah(ring.total_lebih)}</p></div>
        </div>
      )}

      <section className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
        {loading && !data ? <div className="h-40 animate-pulse bg-white" /> : data?.data.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead><tr className="bg-[#F8FAF9] text-[11px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="px-5 py-3 font-bold">Petugas</th><th className="px-4 py-3 font-bold">Dibuka</th><th className="px-4 py-3 font-bold">Ditutup</th><th className="px-4 py-3 text-right font-bold">Kas awal</th><th className="px-4 py-3 text-right font-bold">Dihitung</th><th className="px-4 py-3 font-bold">Selisih</th><th className="px-5 py-3" /></tr></thead>
              <tbody className="divide-y divide-[#EEF0EF]">
                {data.data.map((s) => {
                  const sel = selisihInfo(s.selisih, s.hitung_otomatis);
                  return (
                    <tr key={s.id}>
                      <td className="px-5 py-3 text-sm font-semibold">{s.petugas?.nama ?? `User #${s.user_id}`}</td>
                      <td className="px-4 py-3 text-sm">{formatDateTime(s.dibuka_pada)}</td>
                      <td className="px-4 py-3 text-sm">{s.ditutup_pada ? formatDateTime(s.ditutup_pada) : <span className="font-semibold text-emerald-700">Terbuka</span>}</td>
                      <td className="px-4 py-3 text-right text-sm">{formatRupiah(s.kas_awal)}</td>
                      <td className="px-4 py-3 text-right text-sm">{s.hitung_otomatis ? "-" : s.kas_tunai_hitung === null ? "-" : formatRupiah(s.kas_tunai_hitung)}</td>
                      <td className={`px-4 py-3 text-sm font-bold ${sel.className}`}>{sel.label}</td>
                      <td className="px-5 py-3 text-right"><button type="button" onClick={() => setDetailId(s.id)} className="text-xs font-bold text-[#0F766E] hover:underline">Detail</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="px-5 py-12 text-center text-sm text-[#9CA3AF]">Tidak ada shift yang cocok.</p>}
        {data && data.total_halaman > 1 && (
          <div className="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-3 text-sm">
            <span className="text-[#6B7280]">Halaman {data.page} dari {data.total_halaman} · {data.total} shift</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-[#D8DEDA] px-3 py-1.5 font-semibold disabled:opacity-50">Sebelumnya</button>
              <button type="button" disabled={page >= data.total_halaman || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-[#D8DEDA] px-3 py-1.5 font-semibold disabled:opacity-50">Berikutnya</button>
            </div>
          </div>
        )}
      </section>

      {detailId !== null && <ShiftDetailDialog shiftId={detailId} onClose={() => setDetailId(null)} />}
    </AdminShell>
  );
}
