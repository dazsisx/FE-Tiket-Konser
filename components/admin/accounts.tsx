"use client";

import { useEffect, useState } from "react";
import { Copy, KeyRound, Pencil, Plus, Power, Search, UserCheck } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import ActionDialog from "@/components/admin/ActionDialog";
import { useAdminGuard } from "@/components/admin/useAdminGuard";
import { formatDateTime } from "@/components/offline/format";
import {
  activateAccount,
  createPetugasAccount,
  deactivateAccount,
  fetchAkun,
  formatRupiah,
  resetPetugasPassword,
  updatePetugasAccount,
  type AkunAdmin,
  type AkunListResponse,
} from "@/utils/api";

type Tab = "petugas" | "gate" | "pelanggan" | "admin";
type StatusFilter = "" | "aktif" | "nonaktif";
type Dialog =
  | { kind: "create"; role: "admin_offline" | "petugas_gate" }
  | { kind: "edit"; akun: AkunAdmin }
  | { kind: "nonaktif"; akun: AkunAdmin }
  | { kind: "reset"; akun: AkunAdmin };
type Secret = { title: string; nama: string; email: string; password: string };

const tabs: Array<{ key: Tab; label: string }> = [
  { key: "petugas", label: "Petugas loket" },
  { key: "gate", label: "Petugas gate" },
  { key: "pelanggan", label: "Pelanggan" },
  { key: "admin", label: "Admin" },
];

const filterInput = "h-10 rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]";
const smallBtn = "flex items-center gap-1 rounded-md border border-[#D8DEDA] px-2.5 py-2 text-xs font-bold hover:bg-[#F4F8F6] disabled:opacity-50";

export default function AdminAccounts() {
  const { user, ready, logout } = useAdminGuard();
  const [tab, setTab] = useState<Tab>("petugas");
  const [status, setStatus] = useState<StatusFilter>("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<AkunListResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [secret, setSecret] = useState<Secret | null>(null);
  const [copied, setCopied] = useState(false);
  const [workingId, setWorkingId] = useState<number | null>(null);

  // Pencarian ditunda 350 ms agar tidak memanggil server di setiap ketikan.
  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Satu permintaan per kombinasi filter; jawaban usang dibuang lewat `cancelled`. `loading` diturunkan dari kunci permintaan.
  const requestKey = `${tab}|${status}|${query}|${page}|${reloadKey}`;
  const loading = ready && loadedKey !== requestKey;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    fetchAkun({ role: tab, status: status || undefined, q: query || undefined, page, limit: 20 })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setError(null);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Akun gagal dimuat.");
        setLoadedKey(requestKey);
      });
    return () => { cancelled = true; };
  }, [ready, requestKey, tab, status, query, page]);

  const refresh = () => setReloadKey((key) => key + 1);

  async function toggleActive(akun: AkunAdmin) {
    setWorkingId(akun.id);
    setError(null);
    try {
      await activateAccount(akun.id);
      setNotice(`Akun ${akun.nama} diaktifkan kembali.`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Akun gagal diaktifkan.");
    } finally {
      setWorkingId(null);
    }
  }

  async function copyPassword(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (!ready || !user) return <main className="min-h-screen bg-[#F7FAF8]" />;

  const summary = result?.ringkasan;
  const rows = result?.data ?? [];
  const canManage = tab === "petugas" || tab === "gate";

  return (
    <AdminShell active="accounts" userName={user.nama} onLogout={logout}>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">AKUN</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">Akun & Petugas</h2>
          <p className="mt-2 text-sm text-[#6B7280]">Buat dan kelola akun petugas loket, lihat daftar pelanggan. Setiap perubahan tercatat di Log Aktivitas.</p>
        </div>
        <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { setTab("petugas"); setDialog({ kind: "create", role: "admin_offline" }); }} className="flex w-fit items-center gap-2 rounded-lg bg-[#0F766E] px-3.5 py-2.5 text-sm font-bold text-white hover:bg-[#0D625B]"><Plus size={16} /> Tambah petugas loket</button>
        <button type="button" onClick={() => { setTab("gate"); setDialog({ kind: "create", role: "petugas_gate" }); }} className="flex w-fit items-center gap-2 rounded-lg border border-[#0F766E] bg-white px-3.5 py-2.5 text-sm font-bold text-[#0F766E] hover:bg-[#ECFDF5]"><Plus size={16} /> Tambah petugas gate</button></div>
      </div>

      {notice && <div role="status" className="mb-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span>{notice}</span><button type="button" onClick={() => setNotice(null)} className="text-xs font-bold">Tutup</button></div>}
      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {summary && (
        <div className="mb-6 grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Petugas aktif</p><p className="mt-2 text-2xl font-bold text-[#0F766E]">{summary.petugas_aktif.toLocaleString("id-ID")}</p></div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Petugas nonaktif</p><p className="mt-2 text-2xl font-bold">{summary.petugas_nonaktif.toLocaleString("id-ID")}</p></div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Pelanggan</p><p className="mt-2 text-2xl font-bold">{summary.pelanggan.toLocaleString("id-ID")}</p></div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-xs font-semibold text-[#6B7280]">Admin</p><p className="mt-2 text-2xl font-bold">{summary.admin.toLocaleString("id-ID")}</p></div>
        </div>
      )}

      <section className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-[#F1F4F2] p-1" role="tablist" aria-label="Jenis akun">
            {tabs.map(({ key, label }) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => { setTab(key); setPage(1); }} className={`shrink-0 rounded-md px-3 py-2 text-xs font-bold transition-colors ${tab === key ? "bg-white text-[#0F766E] shadow-sm" : "text-[#6B7280] hover:text-[#1F2937]"}`}>{label}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Filter status akun" value={status} onChange={(e) => { setStatus(e.target.value as StatusFilter); setPage(1); }} className={filterInput}>
              <option value="">Semua status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
            <label className="flex h-10 items-center gap-2 rounded-lg border border-[#D8DEDA] px-3 text-[#6B7280] focus-within:border-[#0F766E]"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama, email, telepon" className="w-full bg-transparent text-sm outline-none md:w-56" /></label>
          </div>
        </div>

        {loading && !result ? <div className="space-y-3 p-5">{[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-md bg-[#F1F4F2]" />)}</div> : rows.length ? (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead><tr className="bg-[#F8FAF9] text-[11px] uppercase tracking-[0.08em] text-[#6B7280]"><th className="px-5 py-3 font-bold">Akun</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold">{tab === "pelanggan" ? "Pembelian" : tab === "petugas" ? "Aktivitas" : "Terakhir login"}</th>{canManage || tab === "pelanggan" ? <th className="px-5 py-3 text-right font-bold">Tindakan</th> : null}</tr></thead>
              <tbody className="divide-y divide-[#EEF0EF]">
                {rows.map((akun) => (
                  <tr key={akun.id} className="align-top hover:bg-[#FCFDFC]">
                    <td className="px-5 py-4"><p className="text-sm font-bold">{akun.nama}{akun.id === user.id ? <span className="ml-2 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#0F766E]">Anda</span> : null}</p><p className="mt-1 text-xs text-[#6B7280]">{akun.email}</p>{akun.no_telepon && <p className="mt-0.5 text-xs text-[#6B7280]">{akun.no_telepon}</p>}</td>
                    <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${akun.aktif ? "bg-emerald-50 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>{akun.aktif ? "Aktif" : "Nonaktif"}</span></td>
                    <td className="px-4 py-4 text-xs text-[#6B7280]">
                      {tab === "pelanggan" ? <><p className="text-sm font-semibold text-[#1F2937]">{(akun.jumlah_pesanan ?? 0).toLocaleString("id-ID")} pesanan</p><p className="mt-1">Belanja lunas {formatRupiah(akun.total_belanja ?? 0)}</p></> : tab === "petugas" ? <><p>{(akun.jumlah_transaksi_offline ?? 0).toLocaleString("id-ID")} transaksi loket · {(akun.jumlah_event_ditugaskan ?? 0).toLocaleString("id-ID")} event ditugaskan</p>{akun.shift_terbuka_id ? <p className="mt-1 font-bold text-[#8A5A13]">Shift #{akun.shift_terbuka_id} masih terbuka</p> : null}<p className="mt-1">Login terakhir: {akun.terakhir_login_pada ? formatDateTime(akun.terakhir_login_pada) : "belum pernah"}</p></> : <p>{akun.terakhir_login_pada ? formatDateTime(akun.terakhir_login_pada) : "Belum ada catatan login"}</p>}
                    </td>
                    {canManage ? (
                      <td className="px-5 py-4"><div className="flex flex-wrap justify-end gap-2">
                        <button type="button" className={smallBtn} onClick={() => setDialog({ kind: "edit", akun })}><Pencil size={13} /> Ubah</button>
                        <button type="button" className={smallBtn} onClick={() => setDialog({ kind: "reset", akun })}><KeyRound size={13} /> Reset password</button>
                        {akun.aktif ? <button type="button" className={`${smallBtn} border-red-200 text-red-700 hover:bg-red-50`} onClick={() => setDialog({ kind: "nonaktif", akun })}><Power size={13} /> Nonaktifkan</button> : <button type="button" disabled={workingId === akun.id} className={`${smallBtn} border-emerald-200 text-emerald-800 hover:bg-emerald-50`} onClick={() => void toggleActive(akun)}><UserCheck size={13} /> {workingId === akun.id ? "Memproses..." : "Aktifkan"}</button>}
                      </div></td>
                    ) : tab === "pelanggan" ? (
                      <td className="px-5 py-4"><div className="flex justify-end">
                        {akun.aktif ? <button type="button" className={`${smallBtn} border-red-200 text-red-700 hover:bg-red-50`} onClick={() => setDialog({ kind: "nonaktif", akun })}><Power size={13} /> Nonaktifkan</button> : <button type="button" disabled={workingId === akun.id} className={`${smallBtn} border-emerald-200 text-emerald-800 hover:bg-emerald-50`} onClick={() => void toggleActive(akun)}><UserCheck size={13} /> Aktifkan</button>}
                      </div></td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="px-5 py-14 text-center"><p className="font-semibold">{query || status ? "Tidak ada akun yang cocok" : tab === "petugas" ? "Belum ada akun petugas" : "Belum ada akun"}</p><p className="mt-1 text-sm text-[#6B7280]">{tab === "petugas" && !query && !status ? "Klik \"Tambah petugas\" untuk membuat akun loket pertama." : "Ubah filter atau kata pencarian."}</p></div>}

        {result && result.total_halaman > 1 && (
          <div className="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-3 text-xs text-[#6B7280]">
            <span>{result.total.toLocaleString("id-ID")} akun · halaman {result.page} dari {result.total_halaman}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className={smallBtn}>Sebelumnya</button>
              <button type="button" disabled={page >= result.total_halaman || loading} onClick={() => setPage((p) => p + 1)} className={smallBtn}>Berikutnya</button>
            </div>
          </div>
        )}
      </section>

      {dialog?.kind === "create" && (
        <ActionDialog
          title={dialog.role === "petugas_gate" ? "Tambah petugas gate" : "Tambah petugas loket"}
          description={(dialog.role === "petugas_gate" ? "Petugas gate hanya bisa memindai tiket di gerbang. " : "Petugas hanya bisa menjual tiket di loket pada event yang ditugaskan. ") + "Kosongkan password agar sistem membuatkan password sementara."}
          confirmLabel="Buat akun"
          fields={[
            { name: "nama", label: "Nama lengkap", required: true, maxLength: 100, autoComplete: "off" },
            { name: "email", label: "Email (untuk login)", type: "email", required: true, maxLength: 150 },
            { name: "no_telepon", label: "Nomor telepon", type: "tel", maxLength: 20 },
            { name: "password", label: "Password (opsional)", type: "password", hint: "Min. 8 karakter, harus ada huruf dan angka.", autoComplete: "new-password" },
          ]}
          onClose={() => setDialog(null)}
          onConfirm={async (v) => {
            const created = await createPetugasAccount({ nama: v.nama, email: v.email, no_telepon: v.no_telepon || undefined, password: v.password || undefined, role: dialog.role });
            setDialog(null);
            setTab(dialog.role === "petugas_gate" ? "gate" : "petugas");
            setNotice(`Akun petugas ${created.data.nama} dibuat.`);
            if (created.password_sementara) setSecret({ title: "Password sementara petugas", nama: created.data.nama, email: created.data.email, password: created.password_sementara });
            refresh();
          }}
        />
      )}

      {dialog?.kind === "edit" && (
        <ActionDialog
          title={`Ubah akun ${dialog.akun.nama}`}
          description="Mengganti email akan mengeluarkan petugas dari sesi login yang sedang berjalan."
          confirmLabel="Simpan"
          fields={[
            { name: "nama", label: "Nama lengkap", required: true, maxLength: 100, initial: dialog.akun.nama },
            { name: "email", label: "Email (untuk login)", type: "email", required: true, maxLength: 150, initial: dialog.akun.email },
            { name: "no_telepon", label: "Nomor telepon", type: "tel", maxLength: 20, initial: dialog.akun.no_telepon ?? "" },
          ]}
          onClose={() => setDialog(null)}
          onConfirm={async (v) => {
            await updatePetugasAccount(dialog.akun.id, { nama: v.nama, email: v.email, no_telepon: v.no_telepon });
            setDialog(null);
            setNotice(`Data akun ${v.nama} diperbarui.`);
            refresh();
          }}
        />
      )}

      {dialog?.kind === "nonaktif" && (
        <ActionDialog
          title={`Nonaktifkan ${dialog.akun.nama}?`}
          description="Akun tidak bisa login dan sesi yang sedang berjalan langsung berakhir. Data dan riwayat transaksinya tetap ada, dan akun bisa diaktifkan kembali kapan saja."
          confirmLabel="Nonaktifkan"
          tone="danger"
          fields={[{ name: "alasan", label: "Alasan", type: "textarea", required: true, maxLength: 200, placeholder: "mis. petugas sudah tidak bertugas" }]}
          onClose={() => setDialog(null)}
          onConfirm={async (v) => {
            await deactivateAccount(dialog.akun.id, v.alasan);
            setDialog(null);
            setNotice(`Akun ${dialog.akun.nama} dinonaktifkan.`);
            refresh();
          }}
        />
      )}

      {dialog?.kind === "reset" && (
        <ActionDialog
          title={`Reset password ${dialog.akun.nama}`}
          description="Semua sesi login lama petugas ini langsung berakhir. Kosongkan password agar sistem membuatkan password sementara (ditampilkan sekali)."
          confirmLabel="Reset password"
          fields={[{ name: "password", label: "Password baru (opsional)", type: "password", hint: "Min. 8 karakter, harus ada huruf dan angka.", autoComplete: "new-password" }]}
          onClose={() => setDialog(null)}
          onConfirm={async (v) => {
            const reset = await resetPetugasPassword(dialog.akun.id, v.password || undefined);
            setDialog(null);
            setNotice(`Password ${dialog.akun.nama} direset.`);
            if (reset.password_sementara) setSecret({ title: "Password sementara petugas", nama: reset.data.nama, email: reset.data.email, password: reset.password_sementara });
            refresh();
          }}
        />
      )}

      {secret && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1F2937]/40" />
          <div role="dialog" aria-modal="true" aria-label={secret.title} className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold">{secret.title}</h3>
            <p className="mt-2 text-sm text-[#6B7280]">Untuk <b>{secret.nama}</b> ({secret.email}). Password ini <b>hanya ditampilkan sekali</b> dan tidak bisa dilihat lagi setelah dialog ini ditutup. Sampaikan ke petugas lewat jalur yang aman.</p>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-[#FFFCF4] px-4 py-3"><code className="select-all break-all font-mono text-base font-bold tracking-wide">{secret.password}</code><button type="button" onClick={() => void copyPassword(secret.password)} className={smallBtn}><Copy size={13} /> {copied ? "Tersalin" : "Salin"}</button></div>
            <div className="mt-6 flex justify-end"><button type="button" onClick={() => { setSecret(null); setCopied(false); }} className="rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0D625B]">Sudah saya catat</button></div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
