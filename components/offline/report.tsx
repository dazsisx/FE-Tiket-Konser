"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import OfflineShell from "./OfflineShell";
import { useOfflineGuard } from "./useOfflineGuard";
import { wibDateKey } from "./format";
import {
  downloadOfflineReportCsv,
  fetchOfflineReport,
  fetchPetugasLoket,
  formatRupiah,
  type OfflineReport as OfflineReportData,
  type PetugasLoket,
} from "@/utils/api";

type Row = { key: string; label: string; sub?: string; transaksi: number; tiket: number; pendapatan: number };

function addDays(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const filterInput = "h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]";

function RecapTable({ title, rows, firstHeader }: { title: string; rows: Row[]; firstHeader: string }) {
  return (
    <section className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
      <div className="border-b border-[#E5E7EB] px-5 py-4"><h3 className="font-bold">{title}</h3></div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead><tr className="bg-[#F8FAF9] text-[11px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="px-5 py-3 font-bold">{firstHeader}</th><th className="px-4 py-3 text-right font-bold">Transaksi</th><th className="px-4 py-3 text-right font-bold">Tiket</th><th className="px-5 py-3 text-right font-bold">Pendapatan</th></tr></thead>
            <tbody className="divide-y divide-[#EEF0EF]">
              {rows.map((row) => (
                <tr key={row.key}>
                  <td className="px-5 py-3"><p className="text-sm font-semibold">{row.label}</p>{row.sub && <p className="text-xs text-[#6B7280]">{row.sub}</p>}</td>
                  <td className="px-4 py-3 text-right text-sm">{row.transaksi.toLocaleString("id-ID")}</td>
                  <td className="px-4 py-3 text-right text-sm">{row.tiket.toLocaleString("id-ID")}</td>
                  <td className="px-5 py-3 text-right text-sm font-bold">{formatRupiah(row.pendapatan)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="px-5 py-10 text-center text-sm text-[#9CA3AF]">Tidak ada data pada periode ini.</p>}
    </section>
  );
}

/**
 * Isi halaman laporan penjualan offline. Semua angka dihitung di server (GET /api/offline/laporan) dengan
 * hari dipotong menurut WIB; komponen ini hanya menampilkan. Dipakai portal petugas (admin=false, otomatis
 * hanya miliknya) dan halaman admin (admin=true, bisa memfilter petugas dan melihat rekap per petugas).
 */
export function OfflineReportView({ admin = false }: { admin?: boolean }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [eventId, setEventId] = useState("");
  const [petugasId, setPetugasId] = useState("");
  const [report, setReport] = useState<OfflineReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  // Pilihan acara dikumpulkan dari rekap per acara yang pernah diterima, jadi tidak perlu endpoint tambahan.
  const [eventOptions, setEventOptions] = useState<Map<number, string>>(new Map());
  const [petugasOptions, setPetugasOptions] = useState<PetugasLoket[]>([]);
  const requestSeq = useRef(0);

  const filter = useMemo(
    () => ({
      dari: from || undefined,
      sampai: to || undefined,
      event_id: eventId || undefined,
      petugas_id: admin ? petugasId || undefined : undefined,
    }),
    [from, to, eventId, petugasId, admin]
  );

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    try {
      const data = await fetchOfflineReport(filter);
      if (seq !== requestSeq.current) return; // jawaban usang dari filter sebelumnya
      setReport(data);
      setEventOptions((prev) => {
        const next = new Map(prev);
        data.per_event.forEach((event) => next.set(event.event_id, event.nama_event));
        return next;
      });
      setError(null);
    } catch (err) {
      if (seq === requestSeq.current) setError(err instanceof Error ? err.message : "Laporan gagal dimuat.");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!admin) return;
    fetchPetugasLoket().then(setPetugasOptions).catch(() => setPetugasOptions([]));
  }, [admin]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await downloadOfflineReportCsv(filter);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV gagal diunduh.");
    } finally {
      setExporting(false);
    }
  };

  const perMetode: Row[] = (report?.per_metode ?? []).map((row) => ({
    key: row.metode,
    label: row.metode === "tunai" ? "Tunai" : "Non-tunai",
    sub: row.metode === "tunai" ? "Setor ke kas" : "Masuk lewat non-tunai",
    ...row,
  }));
  const perKategori: Row[] = (report?.per_kategori ?? []).map((row) => ({
    key: `${row.event_id}-${row.kategori_tiket_id}`,
    label: row.nama_event,
    sub: row.nama_kelas,
    ...row,
  }));
  const perHari: Row[] = (report?.per_hari ?? []).map((row) => ({ key: row.tanggal, label: row.tanggal, ...row }));
  const perPetugas: Row[] = (report?.per_petugas ?? []).map((row) => ({
    key: String(row.petugas_id ?? "-"),
    label: row.nama,
    ...row,
  }));

  const today = wibDateKey(new Date().toISOString());
  const preset = (start: string, end: string) => { setFrom(start); setTo(end); };
  const totals = report?.total ?? { transaksi: 0, tiket: 0, pendapatan: 0 };
  const dibatalkan = report?.dibatalkan;

  return (
    <>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">LAPORAN</p><h2 className="mt-1 text-3xl font-bold tracking-tight">Laporan Penjualan Offline</h2><p className="mt-2 text-sm text-[#6B7280]">{admin ? "Rekap penjualan loket semua petugas, terpisah dari pesanan online." : "Rekap penjualan Anda di loket, terpisah dari pesanan online."}</p></div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6]"><RefreshCw size={16} /> Muat ulang</button>
          <button type="button" disabled={exporting || loading || !totals.transaksi} onClick={() => void handleExport()} className="flex items-center gap-2 rounded-lg bg-[#0F766E] px-3.5 py-2.5 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-50"><Download size={16} /> {exporting ? "Menyiapkan..." : "Unduh CSV"}</button>
        </div>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <input type="date" aria-label="Dari tanggal" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={filterInput} />
        <span className="text-xs text-[#9CA3AF]">s/d</span>
        <input type="date" aria-label="Sampai tanggal" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={filterInput} />
        <button type="button" onClick={() => preset(today, today)} className="h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-xs font-bold hover:bg-[#F4F8F6]">Hari ini</button>
        <button type="button" onClick={() => preset(addDays(today, -6), today)} className="h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-xs font-bold hover:bg-[#F4F8F6]">7 hari</button>
        <button type="button" onClick={() => preset("", "")} className="h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-xs font-bold hover:bg-[#F4F8F6]">Semua</button>
        <select aria-label="Filter acara" value={eventId} onChange={(e) => setEventId(e.target.value)} className={`${filterInput} max-w-[220px]`}>
          <option value="">Semua acara</option>
          {Array.from(eventOptions.entries()).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        {admin && (
          <select aria-label="Filter petugas" value={petugasId} onChange={(e) => setPetugasId(e.target.value)} className={`${filterInput} max-w-[200px]`}>
            <option value="">Semua petugas</option>
            {petugasOptions.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
          </select>
        )}
      </div>

      {loading && !report ? <div className="grid gap-3 sm:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg bg-white" />)}</div> : report && (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Transaksi</p><p className="mt-2 text-2xl font-bold">{totals.transaksi.toLocaleString("id-ID")}</p></div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Tiket terjual</p><p className="mt-2 text-2xl font-bold">{totals.tiket.toLocaleString("id-ID")}</p></div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Pendapatan</p><p className="mt-2 text-2xl font-bold text-[#0F766E]">{formatRupiah(totals.pendapatan)}</p></div>
          </div>
          {dibatalkan && dibatalkan.transaksi > 0 && <p className="mb-4 text-xs text-[#6B7280]">{dibatalkan.transaksi.toLocaleString("id-ID")} transaksi (senilai {formatRupiah(dibatalkan.pendapatan)}) dibuat pada periode ini lalu dibatalkan, dan tidak dihitung sebagai penjualan.</p>}
          <div className="mb-6"><RecapTable title="Rekap kas per metode pembayaran" firstHeader="Metode" rows={perMetode} /></div>
          <div className="grid gap-6 xl:grid-cols-2">
            <RecapTable title="Rekap per acara & kategori" firstHeader="Acara / kategori" rows={perKategori} />
            <RecapTable title="Rekap harian (WIB)" firstHeader="Tanggal" rows={perHari} />
          </div>
          {admin && <div className="mt-6"><RecapTable title="Rekap per petugas" firstHeader="Petugas" rows={perPetugas} /></div>}
        </div>
      )}
    </>
  );
}

export default function OfflineReport() {
  const { user, ready, logout } = useOfflineGuard();
  if (!ready || !user) return <main className="min-h-screen bg-[#F7FAF8]" />;
  return (
    <OfflineShell active="laporan" userName={user.nama} onLogout={logout}>
      <OfflineReportView />
    </OfflineShell>
  );
}
