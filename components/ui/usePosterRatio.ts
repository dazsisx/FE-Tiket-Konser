"use client";

import { useCallback, useState, type SyntheticEvent } from "react";

/**
 * Baca rasio asli (lebar / tinggi) poster setelah gambar termuat, lalu batasi di rentang min..max.
 * Dipakai supaya bentuk kartu mengikuti bentuk gambar: tidak terpotong, tanpa pita kosong.
 * Sebelum gambar termuat, rasio = `initial`.
 */
export function usePosterRatio(min: number, max: number, initial: number) {
  const [ratio, setRatio] = useState(initial);

  const apply = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !img.naturalWidth || !img.naturalHeight) return;
      const r = Math.min(max, Math.max(min, img.naturalWidth / img.naturalHeight));
      setRatio((prev) => (Math.abs(prev - r) < 0.001 ? prev : r));
    },
    [min, max]
  );

  // ref: menangkap gambar yang sudah ada di cache (onLoad tidak selalu terpanggil)
  const imgRef = useCallback((img: HTMLImageElement | null) => { if (img?.complete) apply(img); }, [apply]);
  const onLoad = useCallback((e: SyntheticEvent<HTMLImageElement>) => apply(e.currentTarget), [apply]);

  return { ratio, imgRef, onLoad };
}
