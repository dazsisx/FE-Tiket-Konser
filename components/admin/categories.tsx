"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Pencil, Plus, Search, Tags, Trash2, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/contexts/AuthContext";
import {
  deleteKategoriEvent,
  fetchKategoriEvent,
  saveKategoriEvent,
  type KategoriEventInput,
  type KategoriEventItem,
  type KelompokKategori,
} from "@/utils/api";
import { IKON_TERSEDIA } from "@/utils/kategoriIcons";

type Draft = { label: string; slug: string; kelompok: string; ikon: string; tagline: string; deskripsi: string };
type Notice = { type: "success" | "error"; text: string };

const emptyDraft = (kelompok: string): Draft => ({ label: "", slug: "", kelompok, ikon: "", tagline: "", deskripsi: "" });
const inputClass = "mt-1.5 w-full rounded-md border border-[#D8DEDA] bg-white px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]";
const LIMIT = { label: 30, slug: 60, ikon: 40, tagline: 160, deskripsi: 500 };

export default function AdminCategories() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();
  const [categories, setCategories] = useState<KategoriEventItem[]>([]);
  const [kelompok, setKelompok] = useState<KelompokKategori[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<KategoriEventItem | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft("musik"));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<KategoriEventItem | null>(null);
  const [alihkan, setAlihkan] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showNotice = useCallback((next: Notice) => {
    setNotice(next);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 6000);
  }, []);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);

  const loadCategories = useCallback(async () => {
    const res = await fetchKategoriEvent();
    setCategories(res.data);
    setKelompok(res.kelompok);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/admin/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/");
      return;
    }
    let cancelled = false;
    loadCategories()
      .catch((err) => { if (!cancelled) setLoadError(err instanceof Error ? err.message : "Gagal memuat kategori."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [authLoading, router, user, loadCategories]);

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? categories.filter((c) => `${c.label} ${c.slug} ${c.tagline} ${c.deskripsi}`.toLowerCase().includes(q))
      : categories;
    const known = new Set(kelompok.map((k) => k.key));
    const list = kelompok.map((k) => ({ key: k.key, label: k.label, items: filtered.filter((c) => c.kelompok === k.key) }));
    const other = filtered.filter((c) => !known.has(c.kelompok));
    if (other.length) list.push({ key: "lainnya", label: "Lainnya", items: other });
    return list.filter((g) => g.items.length > 0);
  }, [categories, kelompok, search]);

  const totalAcara = useMemo(() => categories.reduce((sum, c) => sum + c.jumlah_acara, 0), [categories]);

  function openCreate() {
    setEditing(null);
    setDraft(emptyDraft(kelompok[0]?.key ?? "musik"));
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(category: KategoriEventItem) {
    setEditing(category);
    setDraft({ label: category.label, slug: category.slug, kelompok: category.kelompok, ikon: category.ikon, tagline: category.tagline, deskripsi: category.deskripsi });
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    if (!saving) setFormOpen(false);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const label = draft.label.replace(/\s+/g, " ").trim();
    if (!label) {
      setFormError("Nama kategori tidak boleh kosong.");
      return;
    }
    const input: KategoriEventInput = {
      label,
      kelompok: draft.kelompok,
      tagline: draft.tagline.trim(),
      deskripsi: draft.deskripsi.trim(),
      ...(draft.slug.trim() ? { slug: draft.slug.trim() } : {}),
      ...(draft.ikon.trim() ? { ikon: draft.ikon.trim() } : {}),
    };
    setSaving(true);
    setFormError(null);
    try {
      const res = await saveKategoriEvent(editing?.id ?? null, input);
      await loadCategories();
      setFormOpen(false);
      showNotice({ type: "success", text: res.message });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Kategori gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  function openDelete(category: KategoriEventItem) {
    setDeleting(category);
    setAlihkan("");
    setDeleteError(null);
  }

  function closeDelete() {
    if (!deleteBusy) setDeleting(null);
  }

  async function confirmDelete() {
    if (!deleting || deleteBusy) return;
    const dipakai = deleting.jumlah_acara > 0;
    if (dipakai && !alihkan) {
      setDeleteError("Pilih tujuan pemindahan acara terlebih dahulu.");
      return;
    }
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      const res = await deleteKategoriEvent(deleting.id, dipakai ? (alihkan === "none" ? "none" : Number(alihkan)) : undefined);
      await loadCategories();
      setDeleting(null);
      showNotice({ type: "success", text: res.message });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Kategori gagal dihapus.");
    } finally {
      setDeleteBusy(false);
    }
  }

  if (authLoading || !user || user.role !== "admin") {
    return <main className="min-h-screen bg-[#F7FAF8]" />;
  }

  return (
    <AdminShell userName={user.nama} onLogout={logout}>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">MASTER DATA</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">Kategori Acara</h2>
          <p className="mt-2 max-w-2xl text-sm text-[#6B7280]">
            Kelola kategori yang dipilih saat membuat acara. Kategori yang masih dipakai acara tidak dapat dihapus sebelum acaranya dipindahkan.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="flex w-fit items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-3 text-sm font-bold text-white hover:bg-[#0D625B]">
          <Plus size={17} /> Tambah kategori
        </button>
      </div>

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-4 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${notice.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}
        >
          <span>{notice.text}</span>
          <button type="button" aria-label="Tutup notifikasi" onClick={() => setNotice(null)}><X size={16} /></button>
        </div>
      )}
      {loadError && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</div>}

      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold">Daftar kategori</h3>
            <p className="mt-1 text-sm text-[#6B7280]">{categories.length} kategori · {totalAcara} acara terkategori</p>
          </div>
          <label className="flex h-10 items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3 text-[#6B7280] focus-within:border-[#0F766E]">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari kategori" aria-label="Cari kategori" className="w-full bg-transparent text-sm outline-none sm:w-56" />
          </label>
        </div>

        {loading ? (
          <div className="space-y-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg bg-white" />)}</div>
        ) : groups.length > 0 ? (
          <div className="space-y-6">
            {groups.map((group) => (
              <div key={group.key}>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#6B7280]">{group.label}</h3>
                <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
                  <table className="w-full min-w-[720px]">
                    <thead className="bg-[#F9FAFB] text-left text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                      <tr>
                        <th className="px-6 py-3">Kategori</th>
                        <th className="px-6 py-3">Slug</th>
                        <th className="px-6 py-3">Tagline</th>
                        <th className="px-6 py-3 text-center">Jumlah Acara</th>
                        <th className="px-6 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {group.items.map((category) => (
                        <tr key={category.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-[#111827]">{category.label}</div>
                            {category.deskripsi && <div className="mt-0.5 line-clamp-1 max-w-xs text-xs text-[#6B7280]">{category.deskripsi}</div>}
                          </td>
                          <td className="px-6 py-4 text-sm text-[#6B7280]"><code className="whitespace-nowrap rounded bg-[#F3F4F6] px-2 py-1 text-xs">{category.slug}</code></td>
                          <td className="px-6 py-4 text-sm text-[#6B7280]">{category.tagline || "—"}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-xs font-semibold text-[#065F46]">{category.jumlah_acara}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex justify-end gap-1">
                              <button type="button" aria-label={`Edit ${category.label}`} onClick={() => openEdit(category)} className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#475569] hover:bg-gray-100"><Pencil size={14} /> Edit</button>
                              <button type="button" aria-label={`Hapus ${category.label}`} onClick={() => openDelete(category)} className="rounded-md p-1.5 text-[#B91C1C] hover:bg-red-50"><Trash2 size={15} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#C9D2CD] bg-white px-5 py-12 text-center">
            <Tags className="mx-auto text-[#8CA59A]" size={24} />
            <p className="mt-3 font-semibold">{search ? "Kategori tidak ditemukan" : "Belum ada kategori"}</p>
            <p className="mt-1 text-sm text-[#6B7280]">{search ? "Coba kata pencarian lain." : "Tambahkan kategori agar bisa dipilih pada acara."}</p>
          </div>
        )}
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12231F]/45 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) closeForm(); }}>
          <form onSubmit={submitForm} noValidate role="dialog" aria-modal="true" aria-label={editing ? "Edit kategori" : "Tambah kategori"} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E7EB] bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#B7791F]">KATEGORI ACARA</p>
                <h3 className="mt-1 text-lg font-bold">{editing ? "Edit kategori" : "Tambah kategori"}</h3>
              </div>
              <button type="button" aria-label="Tutup" onClick={closeForm} className="rounded-md p-2 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <label className="text-sm font-semibold sm:col-span-2">
                Nama kategori *
                <input autoFocus maxLength={LIMIT.label} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="Contoh: Stand-up Comedy" className={inputClass} />
                {editing && editing.jumlah_acara > 0 && <span className="mt-1 block text-xs font-normal text-[#6B7280]">Mengganti nama otomatis memperbarui {editing.jumlah_acara} acara yang memakai kategori ini.</span>}
              </label>
              <label className="text-sm font-semibold">
                Kelompok
                <select value={draft.kelompok} onChange={(e) => setDraft({ ...draft, kelompok: e.target.value })} className={inputClass}>
                  {kelompok.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Slug
                <input maxLength={LIMIT.slug} value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} placeholder="otomatis dari nama" className={inputClass} />
                <span className="mt-1 block text-xs font-normal text-[#6B7280]">Dipakai di URL. Kosongkan agar dibuat otomatis.</span>
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Tagline
                <input maxLength={LIMIT.tagline} value={draft.tagline} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} placeholder="Kalimat pendek untuk judul halaman kategori" className={inputClass} />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Deskripsi
                <textarea rows={3} maxLength={LIMIT.deskripsi} value={draft.deskripsi} onChange={(e) => setDraft({ ...draft, deskripsi: e.target.value })} className={`${inputClass} resize-y`} />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Ikon
                <input list="ikon-kategori" maxLength={LIMIT.ikon} value={draft.ikon} onChange={(e) => setDraft({ ...draft, ikon: e.target.value })} placeholder="Pilih atau ketik nama ikon, contoh: music (opsional)" className={inputClass} />
                <datalist id="ikon-kategori">{IKON_TERSEDIA.map((nama) => <option key={nama} value={nama} />)}</datalist>
                <span className="mt-1 block text-xs font-normal text-[#6B7280]">Dipakai di navbar dan halaman kategori. Nama di luar daftar memakai ikon label.</span>
              </label>
              {formError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{formError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4">
              <button type="button" onClick={closeForm} disabled={saving} className="rounded-md px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-gray-100 disabled:opacity-50">Batal</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-md bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-60">
                {saving ? "Menyimpan..." : <><Check size={16} /> Simpan kategori</>}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12231F]/45 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDelete(); }}>
          <div role="alertdialog" aria-modal="true" aria-label="Hapus kategori" className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-[#DC2626]"><AlertTriangle size={20} /></span>
              <div className="min-w-0">
                <h3 className="text-lg font-bold">Hapus kategori &ldquo;{deleting.label}&rdquo;?</h3>
                {deleting.jumlah_acara === 0 ? (
                  <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">Kategori ini belum dipakai acara mana pun. Tindakan ini tidak dapat dibatalkan.</p>
                ) : (
                  <>
                    <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                      Kategori ini dipakai <strong>{deleting.jumlah_acara} acara</strong>. Pilih ke mana acara tersebut dipindahkan agar tidak kehilangan kategorinya secara tidak sengaja.
                    </p>
                    <label className="mt-3 block text-xs font-bold text-[#374151]">
                      Pindahkan acara ke
                      <select value={alihkan} onChange={(e) => setAlihkan(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[#D8DEDA] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0F766E]">
                        <option value="">Pilih tujuan...</option>
                        {categories.filter((c) => c.id !== deleting.id).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                        <option value="none">Tanpa kategori (kosongkan)</option>
                      </select>
                    </label>
                  </>
                )}
              </div>
            </div>
            {deleteError && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{deleteError}</div>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={closeDelete} disabled={deleteBusy} className="rounded-lg border border-[#D8DEDA] px-4 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6] disabled:opacity-50">Batal</button>
              <button type="button" onClick={() => void confirmDelete()} disabled={deleteBusy} className="rounded-lg bg-[#DC2626] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-50">{deleteBusy ? "Menghapus..." : "Hapus kategori"}</button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
