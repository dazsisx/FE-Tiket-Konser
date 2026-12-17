"use client";

import { Fragment, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, RefreshCw, Search } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { useAdminGuard } from "@/components/admin/useAdminGuard";
import { formatDateTime } from "@/components/offline/format";
import { fetchAudit, type AuditEntry, type AuditListResponse } from "@/utils/api";

const entities: Array<{ value: string; label: string }> = [
  { value: "", label: "Semua jenis" },
  { value: "pesanan", label: "Pesanan & refund" },
  { value: "event", label: "Acara & penugasan" },
  { value: "kategori_tiket", label: "Kategori tiket (harga/kuota)" },
  { value: "kategori_event", label: "Kategori acara" },
  { value: "artis", label: "Artis" },
  { value: "akun", label: "Akun & login" },
  { value: "shift", label: "Shift kasir" },
];

/** Label singkat + warna per aksi. Aksi yang menyangkut uang atau akses diberi warna lebih mencolok. */
const actionMeta: Record<string, { label: string; tone: "money" | "access" | "normal" }> = {
  "pesanan.verifikasi_setujui": { label: "Setujui pembayaran", tone: "money" },
  "pesanan.verifikasi_tolak": { label: "Tolak pembayaran", tone: "money" },
  "pesanan.refund": { label: "Refund", tone: "money" },
  "pesanan.refund_ulang": { label: "Coba ulang refund", tone: "money" },
  "pesanan.refund_gateway": { label: "Hasil refund payment gateway", tone: "money" },
  "pesanan.refund_selesai": { label: "Refund selesai (manual)", tone: "money" },
  "pesanan.refund_dashboard": { label: "Refund dari dashboard payment gateway", tone: "money" },
  "pesanan.refund_sebagian": { label: "Refund sebagian (payment gateway)", tone: "money" },
  "pesanan.refund_konflik": { label: "Refund bentrok dengan tiket terpakai", tone: "money" },
  "pesanan.batal_offline": { label: "Batalkan transaksi loket", tone: "money" },
  "shift.tutup": { label: "Tutup shift", tone: "money" },
  "shift.tutup_admin": { label: "Admin menutup shift", tone: "money" },
  "kategori.buat": { label: "Tambah kategori tiket", tone: "money" },
  "kategori.ubah": { label: "Ubah kategori tiket", tone: "money" },
  "kategori.hapus": { label: "Hapus kategori tiket", tone: "money" },
  "kategori_event.buat": { label: "Tambah kategori acara", tone: "normal" },
  "kategori_event.ubah": { label: "Ubah kategori acara", tone: "normal" },
  "kategori_event.hapus": { label: "Hapus kategori acara", tone: "normal" },
  "event.buat": { label: "Buat acara", tone: "normal" },
  "event.ubah": { label: "Ubah acara", tone: "normal" },
  "event.tutup": { label: "Tutup penjualan", tone: "normal" },
  "event.buka": { label: "Buka penjualan", tone: "normal" },
  "event.hapus": { label: "Hapus acara", tone: "normal" },
  "artis.buat": { label: "Tambah artis", tone: "normal" },
  "artis.ubah": { label: "Ubah artis", tone: "normal" },
  "artis.hapus": { label: "Hapus artis", tone: "normal" },
  "penugasan.tambah": { label: "Tugaskan petugas", tone: "access" },
  "penugasan.cabut": { label: "Cabut penugasan", tone: "access" },
  "akun.buat": { label: "Buat akun petugas", tone: "access" },
  "akun.buat_admin": { label: "Buat akun admin", tone: "access" },
  "akun.ubah": { label: "Ubah akun", tone: "access" },
  "akun.nonaktifkan": { label: "Nonaktifkan akun", tone: "access" },
  "akun.aktifkan": { label: "Aktifkan akun", tone: "access" },
  "akun.reset_password": { label: "Reset password", tone: "access" },
  "auth.login": { label: "Login", tone: "normal" },
  "auth.login_gagal": { label: "Login gagal", tone: "access" },
  "auth.login_ditolak": { label: "Login ditolak (akun nonaktif)", tone: "access" },
};

const toneClass = { money: "bg-amber-50 text-amber-800", access: "bg-sky-50 text-sky-800", normal: "bg-gray-100 text-gray-700" } as const;
const filterInput = "h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]";
const smallBtn = "rounded-md border border-[#D8DEDA] px-2.5 py-2 text-xs font-bold hover:bg-[#F4F8F6] disabled:opacity-50";

const roleLabel: Record<string, string> = { admin: "Admin", admin_offline: "Petugas loket", petugas_gate: "Petugas gate", pelanggan: "Pelanggan" };

function valueText(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function Changes({ entry }: { entry: AuditEntry }) {
  const keys = Array.from(new Set([...Object.keys(entry.sebelum ?? {}), ...Object.keys(entry.sesudah ?? {})]));
  if (!keys.length) return <p className="text-xs text-[#9CA3AF]">Tidak ada rincian perubahan data.</p>;
  return (
    <table className="w-full max-w-xl text-xs">
      <thead><tr className="text-left text-[10px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="py-1 pr-3 font-bold">Data</th><th className="py-1 pr-3 font-bold">Sebelum</th><th className="py-1 font-bold">Sesudah</th></tr></thead>
      <tbody>
        {keys.map((key) => (
          <tr key={key} className="border-t border-[#EEF0EF]"><td className="py-1.5 pr-3 font-semibold">{key}</td><td className="py-1.5 pr-3 text-red-700">{valueText(entry.sebelum?.[key])}</td><td className="py-1.5 text-emerald-800">{valueText(entry.sesudah?.[key])}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AdminAuditLog() {
  const { user, ready, logout } = useAdminGuard();
  const [entity, setEntity] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<AuditListResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const requestKey = `${entity}|${from}|${to}|${query}|${page}|${reloadKey}`;
  const loading = ready && loadedKey !== requestKey;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    fetchAudit({ entitas: entity || undefined, dari: from || undefined, sampai: to || undefined, q: query || undefined, page, limit: 30 })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setError(null);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Log aktivitas gagal dimuat.");
        setLoadedKey(requestKey);
      });
    return () => { cancelled = true; };
  }, [ready, requestKey, entity, from, to, query, page]);

  if (!ready || !user) return <main className="min-h-screen bg-[#F7FAF8]" />;

  const rows = result?.data ?? [];

  return (
    <AdminShell userName={user.nama} onLogout={logout}>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">KEAMANAN</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">Log Aktivitas</h2>
          <p className="mt-2 text-sm text-[#6B7280]">Catatan siapa melakukan apa dan kapan: persetujuan pembayaran, refund, perubahan harga/kuota, akun, dan shift kasir. Catatan tidak bisa diubah atau dihapus.</p>
        </div>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="flex w-fit items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6]"><RefreshCw size={16} /> Muat ulang</button>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <select aria-label="Jenis aktivitas" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }} className={filterInput}>{entities.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}</select>
        <input type="date" aria-label="Dari tanggal" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={filterInput} />
        <span className="text-xs text-[#9CA3AF]">s/d</span>
        <input type="date" aria-label="Sampai tanggal" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className={filterInput} />
        <label className="flex h-10 items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3 text-[#6B7280] focus-within:border-[#0F766E]"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari pelaku atau uraian" className="w-full bg-transparent text-sm outline-none md:w-60" /></label>
        {(entity || from || to || search) && <button type="button" onClick={() => { setEntity(""); setFrom(""); setTo(""); setSearch(""); setPage(1); }} className="h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-xs font-bold hover:bg-[#F4F8F6]">Reset filter</button>}
      </div>

      <section className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
        {loading && !result ? <div className="space-y-3 p-5">{[1, 2, 3, 4].map((i) => <div key={i} className="h-14 animate-pulse rounded-md bg-[#F1F4F2]" />)}</div> : rows.length ? (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead><tr className="bg-[#F8FAF9] text-[11px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="w-8 px-3 py-3" /><th className="px-3 py-3 font-bold">Waktu (WIB)</th><th className="px-4 py-3 font-bold">Pelaku</th><th className="px-4 py-3 font-bold">Aktivitas</th></tr></thead>
              <tbody className="divide-y divide-[#EEF0EF]">
                {rows.map((entry) => {
                  const meta = actionMeta[entry.aksi] ?? { label: entry.aksi, tone: "normal" as const };
                  const open = openId === entry.id;
                  const hasDetail = Boolean(entry.sebelum || entry.sesudah);
                  return (
                    <Fragment key={entry.id}>
                      <tr className="align-top hover:bg-[#FCFDFC]">
                        <td className="px-3 py-4">{hasDetail ? <button type="button" aria-expanded={open} aria-label={open ? "Sembunyikan rincian" : "Lihat rincian"} onClick={() => setOpenId(open ? null : entry.id)} className="text-[#6B7280]">{open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button> : null}</td>
                        <td className="whitespace-nowrap px-3 py-4 text-xs text-[#6B7280]">{formatDateTime(entry.waktu)}</td>
                        <td className="px-4 py-4"><p className="text-sm font-semibold">{entry.user_nama ?? "—"}</p><p className="mt-0.5 text-[11px] text-[#9CA3AF]">{entry.user_role ? roleLabel[entry.user_role] ?? entry.user_role : "Otomatis"}{entry.ip ? ` · ${entry.ip}` : ""}</p></td>
                        <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${toneClass[meta.tone]}`}>{meta.label}</span><p className="mt-1.5 text-sm text-[#374151]">{entry.ringkasan}</p></td>
                      </tr>
                      {open && <tr className="bg-[#F8FAF9]"><td /><td colSpan={3} className="px-3 py-4"><Changes entry={entry} /></td></tr>}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <div className="px-5 py-14 text-center"><p className="font-semibold">Tidak ada aktivitas yang cocok</p><p className="mt-1 text-sm text-[#6B7280]">Ubah filter atau rentang tanggal.</p></div>}

        {result && result.total_halaman > 1 && (
          <div className="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-3 text-xs text-[#6B7280]">
            <span>{result.total.toLocaleString("id-ID")} catatan · halaman {result.page} dari {result.total_halaman}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className={smallBtn}>Sebelumnya</button>
              <button type="button" disabled={page >= result.total_halaman || loading} onClick={() => setPage((p) => p + 1)} className={smallBtn}>Berikutnya</button>
            </div>
          </div>
        )}
      </section>
    </AdminShell>
  );
}
