import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Big_Shoulders, Instrument_Sans } from "next/font/google";
import KategoriExplorer from "@/components/kategori/KategoriExplorer";
import { fetchKategoriEvent, type KategoriEventItem } from "@/utils/api";
import { SEMUA_SLUG, cariHalaman, keDaftarKategori, toSortKey } from "@/utils/kategori";
import { toKotaParam } from "@/utils/kota";

// Judul poster: condensed tebal ala flyer gig. Teks biasa: Instrument Sans.
const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

// Daftar kategori berasal dari database dan bisa berubah kapan saja oleh admin,
// jadi halaman ini tidak boleh dibuat statis saat build (tidak ada generateStaticParams).
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  // /kategori/semua?urut=terlaris  (terdekat | termurah | terlaris)
  // ?kota=jakarta (filter lokasi dari navbar), ?q=kata (pencarian dari navbar)
  searchParams: Promise<{ urut?: string | string[]; kota?: string | string[]; q?: string | string[] }>;
};

/** Daftar kategori terbaru dari API; null bila BE tidak terjangkau (jangan 404-kan halaman karena itu). */
async function muatKategori(): Promise<KategoriEventItem[] | null> {
  try {
    return (await fetchKategoriEvent()).data;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { slug } = await params;
  const items = await muatKategori();
  const halaman = items ? cariHalaman(keDaftarKategori(items), slug) : null;
  if (!halaman) return {};
  return {
    title: slug === SEMUA_SLUG ? "Semua Acara — Tiket Konser" : `${halaman.label} — Tiket Konser`,
    description: `${halaman.tagline} ${halaman.blurb}`.trim(),
  };
}

export default async function KategoriPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { urut, kota, q } = await searchParams;
  const kataKunci = (Array.isArray(q) ? q[0] : q)?.slice(0, 80);

  const items = await muatKategori();
  // Slug yang tidak ada di database (mis. kategori sudah dihapus admin) -> 404.
  if (items && !cariHalaman(keDaftarKategori(items), slug)) notFound();

  return (
    <div className={`${display.variable} ${body.variable}`}>
      <KategoriExplorer
        initialSlug={slug}
        initialKategori={items ?? undefined}
        initialSort={toSortKey(urut) ?? undefined}
        initialKota={toKotaParam(kota)}
        initialQ={kataKunci}
      />
    </div>
  );
}
