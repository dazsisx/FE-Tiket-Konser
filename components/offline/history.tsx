"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Receipt as ReceiptIcon, RefreshCw, Search, X } from "lucide-react";
import OfflineShell from "./OfflineShell";
import CancelOrderDialog from "./CancelOrderDialog";
import Receipt from "./Receipt";
import { useOfflineGuard } from "./useOfflineGuard";
import { buyerName, formatDateTime, isVoided, metodeLabel, orderDate, statusInfo } from "./format";
import { checkOfflineOrderStatus, fetchOfflineOrder, fetchOfflineOrdersPage, fetchOfflineReport, formatRupiah, type PesananOffline } from "@/utils/api";

const PAGE_SIZE = 10;

type StatusFilter = "semua" | "lunas" | "pending" | "dibatalkan" | "kadaluarsa";

const filterInput = "h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]";

export default function OfflineHistory() {
  const { user, ready, logout } = useOfflineGuard();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("semua");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("semua");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<PesananOffline | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  // Paging + filter dikerjakan server: yang dimuat hanya satu halaman (PAGE_SIZE baris) per permintaan.
  const [orders, setOrders] = useState<PesananOffline[]>([]);
  const [total, setTotal] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [knownEvents, setKnownEvents] = useState<Map<number, string>>(new Map());
  const requestSeq = useRef(0);

  // Pencarian ditunda sebentar supaya tidak memanggil server di setiap ketukan.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    try {
      const res = await fetchOfflineOrdersPage(page, PAGE_SIZE, {
        q: query,
        event_id: eventFilter === "semua" ? undefined : eventFilter,
        status: statusFilter,
        dari: from || undefined,
        sampai: to || undefined,
      });
      if (seq !== requestSeq.current) return; // jawaban usang dari filter sebelumnya
      const pages = Math.max(res.total_halaman ?? Math.ceil(res.total / PAGE_SIZE), 1);
      if (page > pages) {
        setPage(pages); // data menyusut (mis. transaksi dibatalkan): pindah ke halaman terakhir
        return;
      }
      setOrders(res.data);
      setTotal(res.total);
      setPageCount(pages);
      setKnownEvents((prev) => {
        const next = new Map(prev);
        res.data.forEach((order) => { if (order.event) next.set(order.event.id, order.event.nama_event); });
        return next;
      });
      setError(null);
    } catch (err) {
      if (seq === requestSeq.current) setError(err instanceof Error ? err.message : "Riwayat transaksi gagal dimuat.");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [page, query, eventFilter, statusFilter, from, to]);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  // Pilihan filter acara: semua acara yang punya penjualan (rekap server) + acara dari halaman yang pernah dimuat.
  useEffect(() => {
    if (!ready) return;
    fetchOfflineReport()
      .then((report) => setKnownEvents((prev) => {
        const next = new Map(prev);
        report.per_event.forEach((event) => next.set(event.event_id, event.nama_event));
        return next;
      }))
      .catch(() => undefined);
  }, [ready]);

  // Cek pembayaran Midtrans untuk transaksi yang masih menunggu (backend menanyakan ke Midtrans).
  async function refreshStatus(order: PesananOffline) {
    setChecking(true);
    setDetailError(null);
    try {
      const updated = await checkOfflineOrderStatus(order.id);
      setDetail((current) => (current?.id === order.id ? updated : current));
      void load();
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Status pembayaran gagal dicek.");
    } finally {
      setChecking(false);
    }
  }

  // Daftar transaksi tidak memuat tiket per lembar; ambil detailnya (kode + QR) saat dibuka.
  // Data daftar langsung ditampilkan dulu, lalu dilengkapi begitu detail tiba.
  function openDetail(order: PesananOffline) {
    setDetail(order);
    setDetailError(null);
    fetchOfflineOrder(order.id)
      .then((full) => setDetail((current) => (current?.id === order.id ? full : current)))
      .catch((err) => setDetailError(err instanceof Error ? err.message : "Detail tiket gagal dimuat."));
  }

  const eventOptions = useMemo(() => Array.from(knownEvents.entries()), [knownEvents]);
  const filtersActive = Boolean(query) || eventFilter !== "semua" || statusFilter !== "semua" || Boolean(from) || Boolean(to);
  const current = page;
  const rows = orders;

  if (!user) return <main className="min-h-screen bg-[#F7FAF8]" />;

  return (
    <OfflineShell active="riwayat" userName={user.nama} onLogout={logout}>
      <div className="print:hidden">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">TRANSAKSI</p><h2 className="mt-1 text-3xl font-bold tracking-tight">Riwayat Transaksi</h2><p className="mt-2 text-sm text-[#6B7280]">Seluruh penjualan tiket offline yang Anda catat.</p></div>
          <button type="button" onClick={() => void load()} className="flex w-fit items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6]"><RefreshCw size={16} /> Muat ulang</button>
        </div>

        {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <section className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
          <div className="flex flex-col gap-4 border-b border-[#E5E7EB] p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <label className="flex h-10 items-center gap-2 rounded-lg border border-[#D8DEDA] px-3 text-[#6B7280] focus-within:border-[#0F766E]"><Search size={16} /><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Cari nama, acara, kode tiket" aria-label="Cari transaksi" className="w-full bg-transparent text-sm text-[#1F2937] outline-none lg:w-64" /></label>
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Filter acara" value={eventFilter} onChange={(e) => { setEventFilter(e.target.value); setPage(1); }} className={filterInput}>
                  <option value="semua">Semua acara</option>
                  {eventOptions.map(([id, name], idx) => <option key={`event-${id}-${idx}`} value={id}>{name}</option>)}
                </select>
                <select aria-label="Filter status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as StatusFilter); setPage(1); }} className={filterInput}>
                  <option value="semua">Semua status</option>
                  <option value="lunas">Lunas</option>
                  <option value="pending">Menunggu bayar</option>
                  <option value="dibatalkan">Dibatalkan</option>
                  <option value="kadaluarsa">Kedaluwarsa</option>
                </select>
                <input type="date" aria-label="Dari tanggal" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={filterInput} />
                <span className="text-xs text-[#9CA3AF]">s/d</span>
                <input type="date" aria-label="Sampai tanggal" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className={filterInput} />
              </div>
            </div>
            <p className="text-xs text-[#6B7280]">{total.toLocaleString("id-ID")} transaksi sesuai filter</p>
          </div>

          {loading ? <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-md bg-[#F1F4F2]" />)}</div> : rows.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left">
                  <thead><tr className="bg-[#F8FAF9] text-[11px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="px-5 py-3 font-bold">Transaksi</th><th className="px-4 py-3 font-bold">Pembeli</th><th className="px-4 py-3 font-bold">Acara & tiket</th><th className="px-4 py-3 font-bold">Total</th><th className="px-4 py-3 font-bold">Status</th><th className="px-5 py-3 text-right font-bold">Tindakan</th></tr></thead>
                  <tbody className="divide-y divide-[#EEF0EF]">
                    {rows.map((order) => (
                      <tr key={order.id} className="align-top hover:bg-[#FCFDFC]">
                        <td className="px-5 py-4"><p className="text-sm font-bold">#{order.id}</p><p className="mt-1 text-xs text-[#6B7280]">{formatDateTime(orderDate(order))}</p>{order.kode_tiket && <p className="mt-1 font-mono text-[11px] text-[#6B7280]">{order.kode_tiket}</p>}</td>
                        <td className="px-4 py-4"><p className="text-sm font-semibold">{buyerName(order)}</p><p className="mt-1 text-xs text-[#6B7280]">{order.no_telepon_pembeli ?? order.email_pembeli ?? "-"}</p></td>
                        <td className="px-4 py-4"><p className="max-w-52 truncate text-sm font-semibold">{order.event?.nama_event ?? "Acara"}</p><p className="mt-1 text-xs text-[#6B7280]">{order.kategori_tiket?.nama_kelas ?? "Kategori"} · {order.jumlah} tiket</p></td>
                        <td className="px-4 py-4"><p className={`text-sm font-bold ${isVoided(order) ? "text-[#9CA3AF] line-through" : ""}`}>{formatRupiah(order.total_harga)}</p><p className="mt-1 text-xs text-[#6B7280]">{metodeLabel(order)}</p></td>
                        <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${statusInfo(order).className}`}>{statusInfo(order).label}</span>{isVoided(order) && order.alasan_batal && <p className="mt-1 max-w-40 truncate text-[11px] text-[#6B7280]" title={order.alasan_batal}>{order.alasan_batal}</p>}</td>
                        <td className="px-5 py-4 text-right"><button type="button" onClick={() => openDetail(order)} className="rounded-md border border-[#D8DEDA] px-2.5 py-2 text-xs font-bold hover:bg-[#F4F8F6]">Detail</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-3 text-xs text-[#6B7280]">
                <span>Halaman {current} dari {pageCount}</span>
                <div className="flex gap-2">
                  <button type="button" aria-label="Halaman sebelumnya" disabled={current <= 1} onClick={() => setPage(current - 1)} className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D8DEDA] disabled:opacity-40"><ChevronLeft size={16} /></button>
                  <button type="button" aria-label="Halaman berikutnya" disabled={current >= pageCount} onClick={() => setPage(current + 1)} className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D8DEDA] disabled:opacity-40"><ChevronRight size={16} /></button>
                </div>
              </div>
            </>
          ) : (
            <div className="px-5 py-14 text-center"><ReceiptIcon className="mx-auto text-[#8CA59A]" size={26} /><p className="mt-3 font-semibold">{filtersActive ? "Tidak ada transaksi yang cocok" : "Belum ada transaksi offline"}</p><p className="mt-1 text-sm text-[#6B7280]">{filtersActive ? "Ubah filter atau kata pencarian." : "Penjualan di loket akan muncul di sini."}</p></div>
          )}
        </section>
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1F2937]/40 p-4 print:static print:block print:overflow-visible print:bg-white print:p-0" role="dialog" aria-modal="true" aria-label={`Detail transaksi ${detail.id}`}>
          <div className="my-6 w-full max-w-2xl print:my-0">
            <button type="button" aria-label="Tutup detail" onClick={() => { setDetail(null); setCancelOpen(false); }} className="mb-2 ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-white shadow print:hidden"><X size={18} /></button>
            {detailError && <div role="alert" className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 print:hidden">{detailError}</div>}
            <Receipt order={detail} />
            {!isVoided(detail) && (detail.status_bayar === "lunas" || detail.status_bayar === "pending") && (
              <div className="mt-3 flex flex-wrap justify-end gap-3 print:hidden">
                {detail.status_bayar === "pending" && (
                  <button type="button" disabled={checking} onClick={() => void refreshStatus(detail)} className="flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6] disabled:opacity-60"><RefreshCw size={16} className={checking ? "animate-spin" : ""} /> Cek status pembayaran</button>
                )}
                <button type="button" onClick={() => setCancelOpen(true)} className="rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">Batalkan transaksi</button>
              </div>
            )}
          </div>
        </div>
      )}

      {detail && cancelOpen && (
        <CancelOrderDialog
          order={detail}
          onClose={() => setCancelOpen(false)}
          onDone={(updated) => { setCancelOpen(false); setDetail(updated); void load(); }}
        />
      )}
    </OfflineShell>
  );
}
