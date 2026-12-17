import type { EventItem, KategoriEventItem } from "@/utils/api";
import { temaKategori } from "@/utils/kategoriTema";

/**
 * Kategori acara untuk sisi user (navbar, footer, halaman /kategori/<slug>, detail acara).
 *
 * SUMBER DATA = tabel `kategori_event` lewat GET /api/event/kategori, SAMA dengan halaman admin
 * "Kategori". Tidak ada lagi daftar kategori yang ditulis di kode FE: admin menambah, mengubah, atau
 * menghapus kategori, sisi user mengikutinya (lihat contexts/KategoriContext.tsx).
 *
 * Yang masih ada di FE hanyalah tampilan: tema warna (utils/kategoriTema.ts) dan ikon
 * (utils/kategoriIcons.ts). Keduanya punya cadangan otomatis untuk kategori baru.
 */
export type KategoriSlug = string;

export type KategoriTheme = {
  /** warna halaman */
  bg: string;
  /** warna teks di atas bg */
  ink: string;
  /** teks sekunder di atas bg */
  muted: string;
  /** warna penegas: panel tirai pertama, penanda aktif, harga */
  accent: string;
  /** teks di atas accent */
  onAccent: string;
  /** warna garis tipis */
  line: string;
};

export type KategoriDef = {
  /** id baris di tabel kategori_event (0 untuk halaman "Semua") */
  id: number;
  slug: KategoriSlug;
  /** disimpan apa adanya di events.kategori_event */
  label: string;
  /** kalimat pendek di bawah judul besar */
  tagline: string;
  /** satu baris penjelasan isi kategori */
  blurb: string;
  /** nama ikon lucide (kebab-case) dari admin; dipetakan di utils/kategoriIcons.ts */
  ikon: string;
  kelompok: string;
  theme: KategoriTheme;
  /** warna penegas di atas kertas tiket (harus cukup gelap untuk teks putih-krem) */
  ticketAccent: string;
};

/** Baris dari API -> definisi tampilan lengkap dengan tema. */
export function keKategoriDef(item: KategoriEventItem): KategoriDef {
  const { theme, ticketAccent } = temaKategori(item.slug);
  return {
    id: item.id,
    slug: item.slug,
    label: item.label,
    tagline: item.tagline || item.label,
    blurb: item.deskripsi,
    ikon: item.ikon,
    kelompok: item.kelompok,
    theme,
    ticketAccent,
  };
}

/** Urutan mengikuti kolom `urutan` dari admin (API sudah mengurutkan; ini penjaga bila data datang acak). */
export function keDaftarKategori(items: KategoriEventItem[]): KategoriDef[] {
  return [...items]
    .sort((a, b) => a.urutan - b.urutan || a.id - b.id)
    .map(keKategoriDef);
}

/* ============================================================
   Halaman /kategori/semua: gabungan seluruh kategori
   ------------------------------------------------------------
   "semua" BUKAN kategori acara (tidak ada di tabel kategori_event), jadi tidak ikut daftar dari
   API; halamanKategori() menyisipkannya di depan hanya untuk tab di halaman kategori.
   ============================================================ */

export const SEMUA_SLUG = "semua" as const;
export type PageSlug = string;
export type PageDef = KategoriDef;

export const SEMUA: PageDef = {
  id: 0,
  slug: SEMUA_SLUG,
  label: "Semua",
  tagline: "Semua panggung, satu tempat.",
  blurb: "Seluruh acara dari semua kategori. Urutkan dari yang terdekat, termurah, atau terlaris.",
  ikon: "layout-grid",
  kelompok: "semua",
  theme: {
    bg: "#1F2937",
    ink: "#FFFBF5",
    muted: "rgba(255,251,245,0.72)",
    accent: "#F59E0B",
    onAccent: "#1F2937",
    line: "rgba(255,251,245,0.22)",
  },
  ticketAccent: "#0F766E",
};

/** Urutan tab di halaman kategori: Semua dulu, lalu tiap kategori dari admin. */
export function halamanKategori(daftar: KategoriDef[]): PageDef[] {
  return [SEMUA, ...daftar];
}

/** Definisi halaman untuk sebuah slug ("semua" atau kategori yang ada); null bila slug tidak dikenal. */
export function cariHalaman(daftar: KategoriDef[], slug: string): PageDef | null {
  return slug === SEMUA_SLUG ? SEMUA : (daftar.find((k) => k.slug === slug) ?? null);
}

/** Urutan daftar acara di halaman kategori. */
export type SortKey = "terdekat" | "termurah" | "terlaris" | "terbaru";

export function toSortKey(value?: string | string[] | null): SortKey | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "terdekat" || v === "termurah" || v === "terlaris" || v === "terbaru" ? v : null;
}

/** Acara yang boleh tampil publik: draft belum, "selesai" sudah lewat. */
export function tampilPublik(event: EventItem): boolean {
  return event.status === "aktif" || event.status === "ditutup";
}

/** Total tiket terjual dari semua kelas tiket (0 bila belum ada penjualan). */
export function totalTerjual(event: EventItem): number {
  return (event.kategori_tiket ?? []).reduce((sum, k) => sum + (Number.isFinite(k.terjual) ? k.terjual : 0), 0);
}

/**
 * Pembanding untuk sort: yang paling baru ditambahkan dulu.
 * EventItem belum punya tanggal dibuat, jadi id terbesar dipakai sebagai penanda
 * "terakhir ditambahkan". Kalau BE nanti mengirim createdAt, cukup ganti di sini.
 */
export function bandingTerbaru(a: EventItem, b: EventItem): number {
  return b.id - a.id;
}

/** Pembanding untuk sort: terlaris dulu; kalau seri, acara yang tanggalnya lebih dekat. */
export function bandingTerlaris(a: EventItem, b: EventItem): number {
  return totalTerjual(b) - totalTerjual(a) || new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime();
}

/** Terima slug atau label ("Musik Live") dan kembalikan kategori yang cocok, atau null. */
export function cariKategori(daftar: KategoriDef[], value?: string | null): KategoriDef | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  return daftar.find((k) => k.slug === v || k.label.toLowerCase() === v) ?? null;
}

/**
 * Kategori sebuah event, sesuai kolom events.kategori_event (diisi admin).
 * null = acara belum dikategorikan, atau kategorinya sudah dihapus admin dengan pilihan "kosongkan".
 * Acara seperti itu hanya tampil di halaman "Semua".
 */
export function kategoriOf(event: EventItem, daftar: KategoriDef[]): KategoriDef | null {
  return cariKategori(daftar, event.kategori_event);
}

/** Sama dengan kategoriOf, tetapi acara tanpa kategori dianggap masuk halaman "Semua" (untuk label/tema di halaman detail). */
export function kategoriAtauSemua(event: EventItem, daftar: KategoriDef[]): KategoriDef {
  return kategoriOf(event, daftar) ?? SEMUA;
}

/** Harga terendah dan tertinggi dari kelas tiket; null bila belum ada kelas. */
export function rentangHarga(event: EventItem): { min: number; max: number } | null {
  const harga = (event.kategori_tiket ?? []).map((k) => parseFloat(k.harga)).filter((n) => !Number.isNaN(n));
  if (!harga.length) return null;
  return { min: Math.min(...harga), max: Math.max(...harga) };
}

const WIB = "Asia/Jakarta";

/** "Sabtu, 12 Desember 2026" menurut WIB. */
export function formatHariTanggal(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: WIB,
  }).format(new Date(iso));
}

/** "19.00 WIB"; string kosong bila jam tepat 00.00 (di data seed berarti jam belum diketahui). */
export function formatJamWib(iso: string): string {
  const jam = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: WIB }).format(new Date(iso));
  if (jam === "00:00" || jam === "24:00") return "";
  return (
    new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: WIB })
      .format(new Date(iso))
      .replace(":", ".") + " WIB"
  );
}

/** Potongan untuk blok tanggal: { hari: "12", bulan: "DES" } menurut WIB. */
export function potongTanggal(iso: string): { hari: string; bulan: string } {
  const d = new Date(iso);
  return {
    hari: new Intl.DateTimeFormat("id-ID", { day: "2-digit", timeZone: WIB }).format(d),
    bulan: new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: WIB }).format(d).replace(".", "").toUpperCase(),
  };
}
