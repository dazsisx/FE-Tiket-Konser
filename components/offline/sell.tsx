"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Banknote, Check, Minus, Plus, QrCode, RefreshCw, X } from "lucide-react";
import OfflineShell from "./OfflineShell";
import { areaLabel } from "@/components/ui/VenueMap";
import PaymentWait from "./PaymentWait";
import ShiftBanner from "./ShiftBanner";
import Receipt from "./Receipt";
import { MAX_TIKET, MIDTRANS_CLIENT_KEY, MIDTRANS_EXPIRY_MENIT } from "./config";
import { isEventOnSale } from "./format";
import { useOfflineGuard } from "./useOfflineGuard";
import {
  createOfflineOrder,
  fetchOfflineEvents,
  formatRupiah,
  formatTanggal,
  type EventItem,
  type MetodeBayarOffline,
  type PesananOffline,
} from "@/utils/api";

/** Kunci unik per percobaan transaksi; backend memakainya agar kirim ulang tidak membuat transaksi ganda. */
function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

const fieldClass =
  "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm outline-none transition-all placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:shadow-[0_0_0_4px_rgba(15,118,110,0.12)]";

export default function OfflineSell() {
  const { user, ready, logout } = useOfflineGuard();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eventId, setEventId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<PesananOffline | null>(null);
  const [metode, setMetode] = useState<MetodeBayarOffline>("tunai");
  const [uangDiterima, setUangDiterima] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  // Payload yang sama (mis. diulang setelah koneksi putus) memakai kunci yang sama → tidak jadi transaksi ganda.
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const list = await fetchOfflineEvents();
      // Backend sudah menyaring: hanya event yang ditugaskan ke petugas ini, aktif, dan belum lewat hari acara. Filter ini hanya pengaman tambahan.
      setEvents(list.filter((event) => isEventOnSale(event)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Acara gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void loadEvents();
  }, [ready, loadEvents]);

  const event = events.find((item) => item.id === eventId) ?? null;
  // Urut harga naik, sama seperti daftar kelas di halaman pembelian User
  const categories = [...(event?.kategori_tiket ?? [])].sort((a, b) => Number(a.harga) - Number(b.harga));
  const category = categories.find((item) => item.id === categoryId) ?? null;
  const sisa = category ? Math.max(category.kuota - category.terjual, 0) : 0;
  const maxQty = Math.min(MAX_TIKET, sisa);
  const jumlah = Math.min(qty, Math.max(maxQty, 1));
  const total = category ? Number(category.harga) * jumlah : 0;
  const diterima = Number(uangDiterima.replace(/\D/g, "")) || 0;
  const kembalian = diterima - total;

  function validate(): string | null {
    if (!event || !category) return "Pilih acara dan kategori tiket terlebih dahulu.";
    if (sisa < 1) return "Kategori tiket ini sudah habis.";
    const name = nama.trim();
    if (name.length < 2 || name.length > 100) return "Nama pembeli harus 2-100 karakter.";
    if (telepon.trim() && !/^[0-9+\-\s]{6,20}$/.test(telepon.trim())) return "Format nomor telepon tidak valid.";
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return "Format email tidak valid.";
    if (metode === "tunai" && diterima > 0 && diterima < total) return "Uang yang diterima kurang dari total bayar.";
    return null;
  }

  function openConfirm() {
    const message = validate();
    setFormError(message);
    if (!message) setConfirmOpen(true);
  }

  async function submit() {
    if (!event || !category || submitting) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        event_id: event.id,
        kategori_tiket_id: category.id,
        jumlah,
        nama_pembeli: nama.trim(),
        metode_bayar: metode,
        ...(telepon.trim() ? { no_telepon: telepon.trim() } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
      };
      const signature = JSON.stringify(payload);
      if (attempt.current?.signature !== signature) attempt.current = { signature, key: newIdempotencyKey() };
      const order = await createOfflineOrder(payload, attempt.current.key);
      attempt.current = null; // transaksi tercatat; percobaan berikutnya memakai kunci baru
      setResult(order);
      setConfirmOpen(false);
      void loadEvents(); // stok terbaru dari backend
    } catch (err) {
      setConfirmOpen(false);
      setFormError(err instanceof Error ? err.message : "Transaksi gagal diproses.");
      void loadEvents(); // stok mungkin berubah (mis. kuota habis)
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm(message?: string) {
    attempt.current = null;
    setNotice(message ?? null);
    setResult(null);
    setEventId(null);
    setCategoryId(null);
    setQty(1);
    setNama("");
    setTelepon("");
    setEmail("");
    setMetode("tunai");
    setUangDiterima("");
    setFormError(null);
    void loadEvents(); // stok terbaru
  }

  if (!user) return <main className="min-h-screen bg-[#F7FAF8]" />;

  return (
    <OfflineShell active="jual" userName={user.nama} onLogout={logout}>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end print:hidden">
        <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">LOKET</p><h2 className="mt-1 text-3xl font-bold tracking-tight">Jual Tiket</h2><p className="mt-2 text-sm text-[#6B7280]">Catat penjualan tiket langsung di lokasi konser.</p></div>
        {!result && <button type="button" onClick={() => { setLoading(true); void loadEvents(); }} className="flex w-fit items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6]"><RefreshCw size={16} /> Muat ulang stok</button>}
      </div>

      {!result && <ShiftBanner />}

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden">{error}</div>}

      {notice && !result && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 print:hidden">{notice}</div>}

      {result && result.status_bayar === "pending" ? (
        // BARU: lebar max-w-4xl (sebelumnya max-w-2xl) agar panel pembayaran dua kolom muat
        <div className="mx-auto max-w-4xl">
          <PaymentWait key={result.id} order={result} onPaid={(paid) => setResult(paid)} onNew={(message) => resetForm(message)} />
        </div>
      ) : result ? (
        <div className="mx-auto max-w-2xl">
          <div role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 print:hidden"><Check size={16} /> {result.diulang ? "Transaksi ini sudah tercatat sebelumnya, tidak dibuat ganda." : result.metode_bayar === "midtrans" ? "Pembayaran non-tunai diterima. Tiket sudah terbit." : "Transaksi berhasil dicatat dan stok sudah diperbarui."}</div>
          <Receipt order={result} />
          <button type="button" onClick={() => resetForm()} className="mt-5 flex h-[46px] w-full items-center justify-center rounded-xl bg-[#0F766E] text-sm font-bold text-white shadow-[0_10px_28px_rgba(15,118,110,0.28)] hover:bg-[#0D9488] print:hidden">Transaksi baru</button>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
              <h3 className="font-bold">1. Pilih acara</h3>
              {loading ? <div className="mt-4 h-20 animate-pulse rounded-xl bg-[#F1F4F2]" /> : events.length ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {events.map((item) => {
                    const selected = item.id === eventId;
                    return (
                      <button key={item.id} type="button" aria-pressed={selected} onClick={() => { setEventId(item.id); setCategoryId(null); setQty(1); setFormError(null); }} className={`rounded-xl border p-4 text-left transition-colors ${selected ? "border-[#0F766E] bg-[#ECFDF5]" : "border-[#E5E7EB] hover:border-[#0F766E]"}`}>
                        <p className="text-sm font-bold">{item.nama_event}</p>
                        <p className="mt-1 text-xs text-[#6B7280]">{item.lokasi}{item.kota ? `, ${item.kota}` : ""}</p>
                        <p className="mt-1 text-xs text-[#6B7280]">{formatTanggal(item.tanggal)}</p>
                      </button>
                    );
                  })}
                </div>
              ) : <p className="mt-4 text-sm text-[#9CA3AF]">Tidak ada acara yang sedang dijual.</p>}
            </section>

            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
              <h3 className="font-bold">2. Kategori tiket & jumlah</h3>
              {!event ? <p className="mt-4 text-sm text-[#9CA3AF]">Pilih acara terlebih dahulu.</p> : categories.length ? (
                <>
                  <div className="mt-4 space-y-3">
                    {categories.map((item) => {
                      const left = Math.max(item.kuota - item.terjual, 0);
                      const selected = item.id === categoryId;
                      return (
                        <button key={item.id} type="button" disabled={left < 1} aria-pressed={selected} onClick={() => { setCategoryId(item.id); setQty(1); setFormError(null); }} className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-[#0F766E] bg-[#ECFDF5]" : "border-[#E5E7EB] hover:border-[#0F766E]"}`}>
                          <div><p className="text-sm font-bold">{item.nama_kelas}</p><p className="mt-1 text-xs text-[#6B7280]">{areaLabel(item.area) ? `${areaLabel(item.area)} · ` : ""}{left > 0 ? `Sisa ${left.toLocaleString("id-ID")} dari ${item.kuota.toLocaleString("id-ID")}` : "Habis"}</p></div>
                          <p className="text-sm font-bold text-[#0F766E]">{formatRupiah(item.harga)}</p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-5 flex items-center gap-4">
                    <span className="text-sm font-semibold">Jumlah tiket</span>
                    <div className="flex items-center gap-2">
                      <button type="button" aria-label="Kurangi" disabled={!category || jumlah <= 1} onClick={() => setQty(jumlah - 1)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8DEDA] disabled:opacity-40"><Minus size={16} /></button>
                      <span className="w-8 text-center text-lg font-bold" aria-live="polite">{jumlah}</span>
                      <button type="button" aria-label="Tambah" disabled={!category || jumlah >= maxQty} onClick={() => setQty(jumlah + 1)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8DEDA] disabled:opacity-40"><Plus size={16} /></button>
                    </div>
                    <span className="text-xs text-[#9CA3AF]">Maks. {MAX_TIKET} tiket per transaksi</span>
                  </div>
                </>
              ) : <p className="mt-4 text-sm text-[#9CA3AF]">Acara ini belum punya kategori tiket.</p>}
            </section>

            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
              <h3 className="font-bold">3. Data pembeli</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><label htmlFor="nama" className="mb-1.5 block text-sm font-semibold">Nama pembeli *</label><input id="nama" value={nama} maxLength={100} onChange={(e) => setNama(e.target.value)} placeholder="Nama lengkap" className={fieldClass} /></div>
                <div><label htmlFor="telepon" className="mb-1.5 block text-sm font-semibold">No. telepon</label><input id="telepon" inputMode="tel" value={telepon} maxLength={20} onChange={(e) => setTelepon(e.target.value)} placeholder="Opsional" className={fieldClass} /></div>
                <div><label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Opsional — e-tiket dikirim ke sini" className={fieldClass} /></div>
              </div>
            </section>

            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
              <h3 className="font-bold">4. Metode pembayaran</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Metode pembayaran">
                {([
                  { value: "tunai", title: "Tunai", desc: "Uang diterima kasir di loket.", icon: Banknote },
                  // BARU: deskripsi menyesuaikan bila pilihan metode tampil di layar kasir
                  { value: "midtrans", title: "Non-tunai", desc: MIDTRANS_CLIENT_KEY ? "QRIS, e-wallet, virtual account, kartu — metode dipilih di layar kasir." : "QRIS, e-wallet, virtual account, kartu — pembeli membayar lewat HP.", icon: QrCode },
                ] as const).map((option) => {
                  const selected = metode === option.value;
                  const Icon = option.icon;
                  return (
                    <button key={option.value} type="button" role="radio" aria-checked={selected} onClick={() => { setMetode(option.value); setFormError(null); }} className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${selected ? "border-[#0F766E] bg-[#ECFDF5]" : "border-[#E5E7EB] hover:border-[#0F766E]"}`}>
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0F766E] shadow-sm"><Icon size={18} /></span>
                      <span><span className="block text-sm font-bold">{option.title}</span><span className="mt-1 block text-xs text-[#6B7280]">{option.desc}</span></span>
                    </button>
                  );
                })}
              </div>
              {metode === "tunai" && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="uang" className="mb-1.5 block text-sm font-semibold">Uang diterima</label>
                    <input id="uang" inputMode="numeric" value={uangDiterima ? diterima.toLocaleString("id-ID") : ""} onChange={(e) => setUangDiterima(e.target.value)} placeholder="Opsional — untuk hitung kembalian" className={fieldClass} />
                  </div>
                  <div className="flex items-end">
                    {diterima > 0 && total > 0 && (
                      <p className={`rounded-lg px-3 py-2.5 text-sm font-bold ${kembalian >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{kembalian >= 0 ? `Kembalian ${formatRupiah(kembalian)}` : `Kurang ${formatRupiah(-kembalian)}`}</p>
                    )}
                  </div>
                </div>
              )}
              {/* BARU: "QR" → "Pilihan pembayaran" bila client key terisi */}
              {metode === "midtrans" && <p className="mt-4 rounded-lg bg-[#F0F9FF] px-3 py-2.5 text-xs leading-relaxed text-[#0C4A6E]">Tiket baru terbit setelah pembayaran terkonfirmasi. {MIDTRANS_CLIENT_KEY ? "Sesi pembayaran" : "QR"} berlaku {MIDTRANS_EXPIRY_MENIT} menit; stok ditahan selama itu.</p>}
            </section>
          </div>

          <aside className="h-fit rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 xl:sticky xl:top-6">
            <h3 className="font-bold">Ringkasan pesanan</h3>
            {event && category ? (
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-[#6B7280]">Acara</dt><dd className="text-right font-semibold">{event.nama_event}</dd>
                <dt className="text-[#6B7280]">Kategori</dt><dd className="text-right font-semibold">{category.nama_kelas}</dd>
                {areaLabel(category.area) && (<><dt className="text-[#6B7280]">Area</dt><dd className="text-right font-semibold">{areaLabel(category.area)}</dd></>)}
                <dt className="text-[#6B7280]">Harga</dt><dd className="text-right font-semibold">{formatRupiah(category.harga)}</dd>
                <dt className="text-[#6B7280]">Jumlah</dt><dd className="text-right font-semibold">{jumlah} tiket</dd>
                <dt className="text-[#6B7280]">Pembeli</dt><dd className="text-right font-semibold">{nama.trim() || "-"}</dd>
                <dt className="text-[#6B7280]">Pembayaran</dt><dd className="text-right font-semibold">{metode === "midtrans" ? "Non-tunai" : "Tunai"}</dd>
              </dl>
            ) : <p className="mt-4 text-sm text-[#9CA3AF]">Belum ada tiket yang dipilih.</p>}
            <div className="mt-5 flex items-center justify-between border-t border-[#EEF0EF] pt-4"><span className="text-sm font-semibold">Total bayar</span><span className="text-2xl font-bold text-[#0F766E]">{formatRupiah(total)}</span></div>
            {formError && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{formError}</div>}
            <button type="button" onClick={openConfirm} disabled={!category || sisa < 1} className="mt-5 flex h-[46px] w-full items-center justify-center rounded-xl bg-[#0F766E] text-sm font-bold text-white shadow-[0_10px_28px_rgba(15,118,110,0.28)] transition-colors hover:bg-[#0D9488] disabled:cursor-not-allowed disabled:opacity-60">Lanjut ke konfirmasi</button>
          </aside>
        </div>
      )}

      {confirmOpen && event && category && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2937]/40 p-4 print:hidden" role="dialog" aria-modal="true" aria-labelledby="konfirmasi-judul">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between"><h3 id="konfirmasi-judul" className="text-lg font-bold">Konfirmasi transaksi</h3><button type="button" aria-label="Tutup" disabled={submitting} onClick={() => setConfirmOpen(false)}><X size={20} /></button></div>
            <p className="mt-3 text-sm text-[#6B7280]">{jumlah} tiket {category.nama_kelas} · {event.nama_event} untuk <span className="font-semibold text-[#1F2937]">{nama.trim()}</span>.</p>
            <p className="mt-4 text-3xl font-bold text-[#0F766E]">{formatRupiah(total)}</p>
            {metode === "tunai" ? (
              <p className="mt-3 rounded-lg bg-[#FFFBEB] px-3 py-2.5 text-xs leading-relaxed text-[#92400E]">Transaksi langsung dicatat <strong>lunas</strong> dan stok berkurang. Pastikan uang tunai sudah diterima dari pembeli.{diterima >= total && diterima > 0 ? ` Kembalian ${formatRupiah(kembalian)}.` : ""}</p>
            ) : (
              // BARU: "QR pembayaran" → "sesi pembayaran" bila client key terisi
              <p className="mt-3 rounded-lg bg-[#F0F9FF] px-3 py-2.5 text-xs leading-relaxed text-[#0C4A6E]">Akan dibuat <strong>{MIDTRANS_CLIENT_KEY ? "sesi pembayaran non-tunai" : "QR pembayaran non-tunai"}</strong>. Stok ditahan {MIDTRANS_EXPIRY_MENIT} menit dan tiket terbit setelah pembeli membayar.</p>
            )}
            <div className="mt-5 flex gap-3">
              <button type="button" disabled={submitting} onClick={() => setConfirmOpen(false)} className="h-[46px] flex-1 rounded-xl border border-[#D8DEDA] text-sm font-bold hover:bg-[#F4F8F6] disabled:opacity-50">Batal</button>
              <button type="button" disabled={submitting} onClick={() => void submit()} className="h-[46px] flex-1 rounded-xl bg-[#0F766E] text-sm font-bold text-white hover:bg-[#0D9488] disabled:opacity-60">{submitting ? "Memproses..." : metode === "tunai" ? "Pembayaran diterima" : MIDTRANS_CLIENT_KEY ? "Lanjut ke pembayaran" : "Buat QR pembayaran"}</button>
            </div>
          </div>
        </div>
      )}
    </OfflineShell>
  );
}