"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, RefreshCw } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { useAdminGuard } from "@/components/admin/useAdminGuard";
import { wibDateKey } from "@/components/offline/format";
import { downloadSalesReportCsv, fetchSalesReport, formatRupiah, type RefundStatus, type SalesReport } from "@/utils/api";

type Row = { key: string; label: string; sub?: string; transaksi: number; tiket: number; pendapatan: number };
type Channel = "semua" | "online" | "offline";

const filterInput = "h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]";
const presetBtn = "h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-xs font-bold hover:bg-[#F4F8F6]";

const metodeLabel = { tunai: "Tunai (loket)", midtrans: "Non-tunai", transfer_manual: "Transfer manual (lama)" } as const;
const refundLabel: Record<RefundStatus, { label: string; sub: string }> = {
  tunai: { label: "Dikembalikan tunai", sub: "Uang kembali dari laci loket" },
  berhasil: { label: "Dana sudah kembali", sub: "Lewat payment gateway atau ditandai selesai" },
  menunggu: { label: "Menunggu konfirmasi gateway", sub: "Perlu dicoba ulang di menu Pesanan" },
  manual: { label: "Perlu dikembalikan manual", sub: "Tandai selesai di menu Pesanan" },
};

function addDays(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function RecapTable({ title, rows, firstHeader, amountHeader = "Pendapatan" }: { title: string; rows: Row[]; firstHeader: string; amountHeader?: string }) {
  return (
    <section className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
      <div className="border-b border-[#E5E7EB] px-5 py-4"><h3 className="font-bold">{title}</h3></div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead><tr className="bg-[#F8FAF9] text-[11px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="px-5 py-3 font-bold">{firstHeader}</th><th className="px-4 py-3 text-right font-bold">Transaksi</th><th className="px-4 py-3 text-right font-bold">Tiket</th><th className="px-5 py-3 text-right font-bold">{amountHeader}</th></tr></thead>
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

/** Laporan penjualan semua kanal (online + offline). Semua angka dihitung di server; hari dipotong menurut WIB. */
export default function AdminSalesReport() {
  const { user, ready, logout } = useAdminGuard();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [eventId, setEventId] = useState("");
  const [channel, setChannel] = useState<Channel>("semua");
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<"penjualan" | "refund" | null>(null);
  const [eventOptions, setEventOptions] = useState<Map<number, string>>(new Map());

  const filter = useMemo(
    () => ({ dari: from || undefined, sampai: to || undefined, event_id: eventId || undefined, channel }),
    [from, to, eventId, channel]
  );

  const requestKey = `${filter.dari ?? ""}|${filter.sampai ?? ""}|${filter.event_id ?? ""}|${filter.channel}|${reloadKey}`;
  const loading = ready && loadedKey !== requestKey;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false; // jawaban usang dari filter sebelumnya dibuang
    fetchSalesReport(filter)
      .then((data) => {
        if (cancelled) return;
        setReport(data);
        setEventOptions((prev) => {
          const next = new Map(prev);
          data.per_event.forEach((event) => next.set(event.event_id, event.nama_event));
          return next;
        });
        setError(null);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Laporan gagal dimuat.");
        setLoadedKey(requestKey);
      });
    return () => { cancelled = true; };
  }, [ready, requestKey, filter]);

  async function exportCsv(jenis: "penjualan" | "refund") {
    setExporting(jenis);
    try {
      const { blob, filename } = await downloadSalesReportCsv(filter, jenis);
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
      setExporting(null);
    }
  }

  if (!ready || !user) return <main className="min-h-screen bg-[#F7FAF8]" />;

  const today = wibDateKey(new Date().toISOString());
  const preset = (start: string, end: string) => { setFrom(start); setTo(end); };
  const totals = report?.total ?? { transaksi: 0, tiket: 0, pendapatan: 0 };
  const kanal = (name: "online" | "offline") => report?.per_kanal.find((k) => k.kanal === name) ?? { transaksi: 0, tiket: 0, pendapatan: 0 };

  const perKanal: Row[] = (report?.per_kanal ?? []).map((row) => ({ key: row.kanal, label: row.kanal === "online" ? "Online (situs)" : "Offline (loket)", ...row }));
  const perMetode: Row[] = (report?.per_metode ?? []).map((row) => ({ key: row.metode, label: metodeLabel[row.metode], ...row }));
  const perKategori: Row[] = (report?.per_kategori ?? []).map((row) => ({ key: `${row.event_id}-${row.kategori_tiket_id}`, label: row.nama_event, sub: row.nama_kelas, ...row }));
  const perHari: Row[] = (report?.per_hari ?? []).map((row) => ({ key: row.tanggal, label: row.tanggal, sub: `Online ${formatRupiah(row.pendapatan_online)} · Offline ${formatRupiah(row.pendapatan_offline)}`, ...row }));
  const refundRows: Row[] = (report?.refund.per_status ?? []).filter((row) => row.transaksi > 0).map((row) => ({ key: row.status, label: refundLabel[row.status].label, sub: refundLabel[row.status].sub, ...row }));

  return (
    <AdminShell active="sales-report" userName={user.nama} onLogout={logout}>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">LAPORAN</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">Laporan Penjualan</h2>
          <p className="mt-2 text-sm text-[#6B7280]">Rekap online dan offline dalam satu tempat, dengan filter periode, acara, dan kanal. Rincian per petugas ada di Laporan Loket.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6]"><RefreshCw size={16} /> Muat ulang</button>
          <button type="button" disabled={exporting !== null || loading || !report?.refund.transaksi} onClick={() => void exportCsv("refund")} className="flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6] disabled:opacity-50"><Download size={16} /> {exporting === "refund" ? "Menyiapkan..." : "CSV refund"}</button>
          <button type="button" disabled={exporting !== null || loading || !totals.transaksi} onClick={() => void exportCsv("penjualan")} className="flex items-center gap-2 rounded-lg bg-[#0F766E] px-3.5 py-2.5 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-50"><Download size={16} /> {exporting === "penjualan" ? "Menyiapkan..." : "Unduh CSV penjualan"}</button>
        </div>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <input type="date" aria-label="Dari tanggal" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={filterInput} />
        <span className="text-xs text-[#9CA3AF]">s/d</span>
        <input type="date" aria-label="Sampai tanggal" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={filterInput} />
        <button type="button" onClick={() => preset(today, today)} className={presetBtn}>Hari ini</button>
        <button type="button" onClick={() => preset(addDays(today, -6), today)} className={presetBtn}>7 hari</button>
        <button type="button" onClick={() => preset(addDays(today, -29), today)} className={presetBtn}>30 hari</button>
        <button type="button" onClick={() => preset("", "")} className={presetBtn}>Semua</button>
        <select aria-label="Filter kanal" value={channel} onChange={(e) => setChannel(e.target.value as Channel)} className={filterInput}>
          <option value="semua">Online + offline</option>
          <option value="online">Online saja</option>
          <option value="offline">Offline saja</option>
        </select>
        <select aria-label="Filter acara" value={eventId} onChange={(e) => setEventId(e.target.value)} className={`${filterInput} max-w-[220px]`}>
          <option value="">Semua acara</option>
          {Array.from(eventOptions.entries()).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>

      {loading && !report ? <div className="grid gap-3 sm:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg bg-white" />)}</div> : report && (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
          <div className="mb-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Pendapatan</p><p className="mt-2 text-2xl font-bold text-[#0F766E]">{formatRupiah(totals.pendapatan)}</p></div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Transaksi</p><p className="mt-2 text-2xl font-bold">{totals.transaksi.toLocaleString("id-ID")}</p></div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Tiket terjual</p><p className="mt-2 text-2xl font-bold">{totals.tiket.toLocaleString("id-ID")}</p></div>
          </div>
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Online (situs)</p><p className="mt-2 text-xl font-bold">{formatRupiah(kanal("online").pendapatan)}</p><p className="mt-1 text-xs text-[#6B7280]">{kanal("online").transaksi.toLocaleString("id-ID")} transaksi · {kanal("online").tiket.toLocaleString("id-ID")} tiket</p></div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Offline (loket)</p><p className="mt-2 text-xl font-bold">{formatRupiah(kanal("offline").pendapatan)}</p><p className="mt-1 text-xs text-[#6B7280]">{kanal("offline").transaksi.toLocaleString("id-ID")} transaksi · {kanal("offline").tiket.toLocaleString("id-ID")} tiket</p></div>
          </div>

          <p className="mb-4 text-xs text-[#6B7280]">Pendapatan hanya menghitung pesanan lunas yang tidak dibatalkan, menurut tanggal pesanan dibuat (WIB).{report.dibatalkan.transaksi > 0 ? ` ${report.dibatalkan.transaksi.toLocaleString("id-ID")} pesanan (senilai ${formatRupiah(report.dibatalkan.pendapatan)}) dibuat pada periode ini lalu dibatalkan, dan tidak dihitung.` : ""}</p>

          {report.refund.belum_selesai > 0 && (
            <div role="status" className="mb-6 flex flex-col justify-between gap-2 rounded-lg border border-amber-200 bg-[#FFFCF4] px-4 py-3 text-sm text-[#8A5A13] sm:flex-row sm:items-center">
              <span><b>{report.refund.belum_selesai.toLocaleString("id-ID")} refund belum selesai</b> pada periode ini: dana pembeli belum terkonfirmasi kembali.</span>
              <Link href="/admin/orders" className="font-bold underline">Buka Pesanan → tab Refund</Link>
            </div>
          )}

          <div className="mb-6 grid gap-6 xl:grid-cols-2">
            <RecapTable title="Rekap per kanal" firstHeader="Kanal" rows={perKanal} />
            <RecapTable title="Rekap per metode pembayaran" firstHeader="Metode" rows={perMetode} />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <RecapTable title="Rekap per acara & kategori" firstHeader="Acara / kategori" rows={perKategori} />
            <RecapTable title="Rekap harian (WIB)" firstHeader="Tanggal" rows={perHari} />
          </div>
          <div className="mt-6">
            <RecapTable title="Refund pada periode (menurut tanggal pembatalan)" firstHeader="Status refund" amountHeader="Nilai dikembalikan" rows={refundRows} />
          </div>
        </div>
      )}
    </AdminShell>
  );
}
