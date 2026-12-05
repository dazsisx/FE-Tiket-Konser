import type { EventItem } from "@/utils/api";

/**
 * Daftar kategori halaman /kategori/<slug>.
 * `label` dan `slug` HARUS sama dengan BE-TiketKonser/utils/kategoriEvent.js
 * (label = nilai kolom events.kategori_event). Menambah kategori: tambah di kedua tempat,
 * di FE juga tambahkan ikonnya di utils/kategoriIcons.ts.
 */
export type KategoriSlug =
  | "konser"
  | "festival"
  | "musik-live"
  | "akustik"
  | "stand-up-comedy"
  | "fan-meeting"
  | "teater"
  | "olahraga"
  | "workshop"
  | "seminar"
  | "pameran"
  | "kuliner";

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
  slug: KategoriSlug;
  label: string;
  /** kalimat pendek di bawah judul besar */
  tagline: string;
  /** satu baris penjelasan isi kategori */
  blurb: string;
  theme: KategoriTheme;
  /** warna penegas di atas kertas tiket (harus cukup gelap untuk teks putih-krem) */
  ticketAccent: string;
};

export const KATEGORI: KategoriDef[] = [
  {
    slug: "konser",
    label: "Konser",
    tagline: "Satu panggung, satu nama, ribuan suara.",
    blurb: "Tur artis dan show tunggal dengan kelas tiket bertingkat, dari tribun sampai barisan depan.",
    theme: {
      bg: "#0F3D38",
      ink: "#FFF4DC",
      muted: "rgba(255,244,220,0.72)",
      accent: "#F6B93B",
      onAccent: "#1B2A27",
      line: "rgba(255,244,220,0.22)",
    },
    ticketAccent: "#0F766E",
  },
  {
    slug: "festival",
    label: "Festival",
    tagline: "Berhari-hari, banyak panggung, tanpa jeda.",
    blurb: "Pass harian dan multi-hari, paket rombongan, dan tiket early entry.",
    theme: {
      bg: "#C42E16",
      ink: "#FFF1E0",
      muted: "rgba(255,241,224,0.8)",
      accent: "#FFD23F",
      onAccent: "#3A1208",
      line: "rgba(255,241,224,0.3)",
    },
    ticketAccent: "#C42E16",
  },
  {
    slug: "musik-live",
    label: "Musik Live",
    tagline: "Ruang kecil, suara penuh, jarak sedekat itu.",
    blurb: "Showcase dan gig di venue intim. Biasanya hanya ada presale dan tiket di tempat.",
    theme: {
      bg: "#111418",
      ink: "#F4F1EA",
      muted: "rgba(244,241,234,0.7)",
      accent: "#6EE7B7",
      onAccent: "#07211A",
      line: "rgba(244,241,234,0.2)",
    },
    ticketAccent: "#0B7A5A",
  },
  {
    slug: "akustik",
    label: "Akustik",
    tagline: "Gitar, suara, dan ruangan yang ikut diam.",
    blurb: "Sesi duduk dan nyanyi bareng. Cari kursi, bawa telinga.",
    theme: {
      bg: "#E9DCC3",
      ink: "#2B1D12",
      muted: "rgba(43,29,18,0.72)",
      accent: "#B4501E",
      onAccent: "#FFF6E6",
      line: "rgba(43,29,18,0.24)",
    },
    ticketAccent: "#B4501E",
  },
  {
    slug: "stand-up-comedy",
    label: "Stand-up Comedy",
    tagline: "Satu mic, satu jam, perut sakit.",
    blurb: "Show tunggal dan open mic komika dari berbagai kota, lengkap dengan tiket meja dan barisan depan.",
    theme: {
      bg: "#FFC83D",
      ink: "#241A05",
      muted: "rgba(36,26,5,0.72)",
      accent: "#241A05",
      onAccent: "#FFC83D",
      line: "rgba(36,26,5,0.24)",
    },
    ticketAccent: "#8A5A00",
  },
  {
    slug: "fan-meeting",
    label: "Fan Meeting",
    tagline: "Bertemu langsung, tanpa layar di antara kita.",
    blurb: "Fan meeting dan meet & greet dengan paket soundcheck, foto bersama, dan tanda tangan.",
    theme: {
      bg: "#F7B5CD",
      ink: "#3B0B22",
      muted: "rgba(59,11,34,0.72)",
      accent: "#C2185B",
      onAccent: "#FFF0F6",
      line: "rgba(59,11,34,0.24)",
    },
    ticketAccent: "#C2185B",
  },
  {
    slug: "teater",
    label: "Teater",
    tagline: "Tirai naik, cerita dimulai.",
    blurb: "Teater, drama musikal, tari, dan pertunjukan panggung dengan tempat duduk bernomor.",
    theme: {
      bg: "#3B1260",
      ink: "#F7EBFF",
      muted: "rgba(247,235,255,0.72)",
      accent: "#F2C94C",
      onAccent: "#2A0B45",
      line: "rgba(247,235,255,0.24)",
    },
    ticketAccent: "#5B21B6",
  },
  {
    slug: "olahraga",
    label: "Olahraga",
    tagline: "Dukung dari tribun, rasakan sampai garis akhir.",
    blurb: "Pertandingan liga, turnamen, dan event lari dengan tiket tribun dan paket peserta.",
    theme: {
      bg: "#0B4F9C",
      ink: "#F2F8FF",
      muted: "rgba(242,248,255,0.72)",
      accent: "#C6F135",
      onAccent: "#0A2A52",
      line: "rgba(242,248,255,0.24)",
    },
    ticketAccent: "#0B4F9C",
  },
  {
    slug: "workshop",
    label: "Workshop",
    tagline: "Datang bawa rasa penasaran, pulang bawa karya.",
    blurb: "Kelas praktik singkat dengan kuota terbatas: musik, seni, kriya, fotografi, dan kreatif lainnya.",
    theme: {
      bg: "#CFE3C0",
      ink: "#16301A",
      muted: "rgba(22,48,26,0.72)",
      accent: "#2F7A3A",
      onAccent: "#F2FBEA",
      line: "rgba(22,48,26,0.24)",
    },
    ticketAccent: "#2F7A3A",
  },
  {
    slug: "seminar",
    label: "Seminar",
    tagline: "Dengar dari yang sudah menjalani.",
    blurb: "Seminar, talkshow, dan konferensi dengan tiket pelajar, umum, dan paket networking.",
    theme: {
      bg: "#2B2D42",
      ink: "#EDF2F4",
      muted: "rgba(237,242,244,0.72)",
      accent: "#FF9F1C",
      onAccent: "#2B2D42",
      line: "rgba(237,242,244,0.24)",
    },
    ticketAccent: "#C2570C",
  },
  {
    slug: "pameran",
    label: "Pameran",
    tagline: "Jalan pelan-pelan, lihat lebih banyak.",
    blurb: "Pameran seni, pop culture, dan ekspo dengan tiket harian, akhir pekan, dan terusan.",
    theme: {
      bg: "#EDEAE4",
      ink: "#161616",
      muted: "rgba(22,22,22,0.72)",
      accent: "#E63946",
      onAccent: "#FFF5F5",
      line: "rgba(22,22,22,0.24)",
    },
    ticketAccent: "#C62828",
  },
  {
    slug: "kuliner",
    label: "Kuliner",
    tagline: "Datang lapar, pulang puas.",
    blurb: "Festival makanan, wine & coffee tasting, dan pasar jajanan dengan tiket masuk plus voucher.",
    theme: {
      bg: "#F4A259",
      ink: "#2D1606",
      muted: "rgba(45,22,6,0.72)",
      accent: "#8B1E1E",
      onAccent: "#FFF3E0",
      line: "rgba(45,22,6,0.24)",
    },
    ticketAccent: "#8B1E1E",
  },
];

export const KATEGORI_BY_SLUG: Record<KategoriSlug, KategoriDef> = Object.fromEntries(
  KATEGORI.map((k) => [k.slug, k])
) as Record<KategoriSlug, KategoriDef>;

/** Peta jumlah per kategori yang sudah berisi 0 untuk semua kategori (tidak perlu menulis ulang daftar slug). */
export function jumlahKosong(): Record<KategoriSlug, number> {
  return Object.fromEntries(KATEGORI.map((k) => [k.slug, 0])) as Record<KategoriSlug, number>;
}

export function isKategoriSlug(value: string): value is KategoriSlug {
  return value in KATEGORI_BY_SLUG;
}

/* ============================================================
   Halaman /kategori/semua: gabungan seluruh kategori
   ------------------------------------------------------------
   "semua" BUKAN kategori acara, jadi sengaja tidak masuk KATEGORI.
   Daftar KATEGORI dipakai admin (pilihan kategori event), navbar, dan
   kartu kategori di landing. "semua" hanya tampilan di halaman kategori.
   ============================================================ */

export const SEMUA_SLUG = "semua" as const;
export type PageSlug = KategoriSlug | typeof SEMUA_SLUG;
export type PageDef = Omit<KategoriDef, "slug"> & { slug: PageSlug };

export const SEMUA: PageDef = {
  slug: SEMUA_SLUG,
  label: "Semua",
  tagline: "Semua panggung, satu tempat.",
  blurb: "Seluruh acara dari semua kategori. Urutkan dari yang terdekat, termurah, atau terlaris.",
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

/** Urutan tab di halaman kategori: Semua dulu, lalu tiap kategori. */
export const PAGE_KATEGORI: PageDef[] = [SEMUA, ...KATEGORI];

export const PAGE_BY_SLUG: Record<PageSlug, PageDef> = Object.fromEntries(
  PAGE_KATEGORI.map((k) => [k.slug, k])
) as Record<PageSlug, PageDef>;

export function isPageSlug(value: string): value is PageSlug {
  return Object.prototype.hasOwnProperty.call(PAGE_BY_SLUG, value);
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

/** Terima slug atau label ("Musik Live") dan kembalikan slug baku, atau null. */
export function toSlug(value?: string | null): KategoriSlug | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  const hit = KATEGORI.find((k) => k.slug === v || k.label.toLowerCase() === v);
  return hit?.slug ?? null;
}

/**
 * Kategori sebuah event.
 * 1) Pakai kolom kategori_event dari backend bila ada.
 * 2) Cadangan untuk event lama yang belum dikategorikan admin: tebak dari nama,
 *    genre artis, dan nama kelas tiket. Event yang tidak cocok apa pun jatuh ke "konser".
 */
export function kategoriOf(event: EventItem): KategoriSlug {
  const explicit = toSlug(event.kategori_event);
  if (explicit) return explicit;

  const nama = event.nama_event.toLowerCase();
  const genre = (event.artis?.genre ?? "").toLowerCase();
  const kelas = (event.kategori_tiket ?? []).map((k) => k.nama_kelas.toLowerCase());

  if (/akustik|acoustic|unplugged/.test(`${nama} ${genre}`)) return "akustik";
  if (/festival|fest\b|day pass|\d-day/.test(nama) || kelas.some((n) => /\b(day|daily) pass\b|\d-day pass/.test(n))) {
    return "festival";
  }
  return "konser";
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
