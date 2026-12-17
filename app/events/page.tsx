import { redirect } from "next/navigation";
import { fetchKategoriEvent } from "@/utils/api";
import { cariKategori, keDaftarKategori } from "@/utils/kategori";

/**
 * Link lama /events?kategori=<slug|label> dialihkan ke halaman kategori.
 * Daftar kategori diambil dari API (sama dengan admin), jadi kategori baru ikut dikenali.
 * Tanpa parameter atau tidak dikenal -> /kategori/semua.
 * Rute detail /events/[id] tidak terpengaruh.
 */
export default async function EventsIndex({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string | string[] }>;
}) {
  const { kategori } = await searchParams;
  const value = Array.isArray(kategori) ? kategori[0] : kategori;
  const daftar = await fetchKategoriEvent()
    .then((res) => keDaftarKategori(res.data))
    .catch(() => null);
  const hit = daftar ? cariKategori(daftar, value) : null;
  redirect(`/kategori/${hit?.slug ?? "semua"}`);
}
