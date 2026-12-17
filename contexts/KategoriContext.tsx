"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchKategoriEvent, type KategoriEventItem } from "@/utils/api";
import { halamanKategori, keDaftarKategori, type KategoriDef, type PageDef } from "@/utils/kategori";

/**
 * Daftar kategori acara untuk seluruh sisi user, diambil dari API (tabel kategori_event) — sumber
 * yang sama dengan halaman admin Kategori. Jadi kategori yang dihapus/ditambah/diubah admin ikut
 * berubah di navbar, footer, halaman /kategori, dan detail acara.
 *
 * Disegarkan: saat aplikasi dibuka, saat tab kembali aktif/fokus, dan tiap 60 detik selama tab terlihat.
 * `jumlah` per kategori dari API sengaja tidak dipakai (itu hitungan semua status, termasuk draft);
 * halaman kategori menghitung sendiri dari acara yang memang tampil publik.
 */
type Nilai = {
  /** kategori dari admin, sudah berurutan; kosong selama belum termuat */
  kategori: KategoriDef[];
  /** "Semua" + kategori, untuk tab halaman kategori */
  halaman: PageDef[];
  /** true sampai respons pertama (sukses atau gagal) diterima */
  loading: boolean;
  /** true bila sudah pernah berhasil memuat; membedakan "daftar kosong" dari "belum termuat" */
  siap: boolean;
  segarkan: () => Promise<void>;
};

const Konteks = createContext<Nilai | null>(null);

const INTERVAL_MS = 60_000;

export function KategoriProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<KategoriEventItem[] | null>(null);
  const [loading, setLoading] = useState(true);

  const segarkan = useCallback(async () => {
    try {
      const res = await fetchKategoriEvent();
      setItems(res.data);
    } catch {
      /* BE sedang tidak terjangkau: pertahankan daftar terakhir yang berhasil dimuat */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void segarkan();
    const bilaTerlihat = () => {
      if (document.visibilityState === "visible") void segarkan();
    };
    const timer = setInterval(bilaTerlihat, INTERVAL_MS);
    window.addEventListener("focus", bilaTerlihat);
    document.addEventListener("visibilitychange", bilaTerlihat);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", bilaTerlihat);
      document.removeEventListener("visibilitychange", bilaTerlihat);
    };
  }, [segarkan]);

  const nilai = useMemo<Nilai>(() => {
    const kategori = items ? keDaftarKategori(items) : [];
    return { kategori, halaman: halamanKategori(kategori), loading, siap: items !== null, segarkan };
  }, [items, loading, segarkan]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useKategori(): Nilai {
  const ctx = useContext(Konteks);
  if (!ctx) throw new Error("useKategori harus dipakai di dalam <KategoriProvider>.");
  return ctx;
}
