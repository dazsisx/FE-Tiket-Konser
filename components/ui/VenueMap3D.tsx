"use client";

import { useEffect, useRef, useState } from "react";
import type { VenueSceneApi } from "@/utils/venue3d/scene";
import type { Scene3DInput } from "@/utils/venueMapping";

/**
 * Denah 3D (three.js). Scene-nya file yang sama dengan aplikasi mobile
 * (utils/venue3d/scene.ts); three.js dimuat lazy supaya halaman lain tidak ikut berat.
 */
export default function VenueMap3D({
  input,
  onPick,
  onUnsupported,
  className = "",
}: {
  input: Scene3DInput;
  onPick: (tierId: number | null) => void;
  /** Dipanggil kalau WebGL tidak ada / scene gagal, supaya pemanggil jatuh ke denah 2D. */
  onUnsupported: () => void;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<VenueSceneApi | null>(null);
  const inputRef = useRef(input);
  const pickRef = useRef(onPick);
  const failRef = useRef(onUnsupported);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    inputRef.current = input;
    pickRef.current = onPick;
    failRef.current = onUnsupported;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let api: VenueSceneApi | null = null;
    import("@/utils/venue3d/scene")
      .then((m) => {
        if (cancelled) return;
        if (!m.webglAvailable()) {
          failRef.current();
          return;
        }
        try {
          api = m.createVenueScene(host, inputRef.current, {
            onPick: (_zoneId, tierId) => pickRef.current(tierId),
            onError: () => failRef.current(),
          });
          apiRef.current = api;
          setReady(true);
        } catch {
          failRef.current();
        }
      })
      .catch(() => failRef.current());
    return () => {
      cancelled = true;
      api?.dispose();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.update(input);
  }, [input]);

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#0b1211] ${className}`}>
      <div ref={hostRef} className="h-[430px] w-full sm:h-[520px] lg:h-[580px]" role="img" aria-label="Denah venue 3D. Geser untuk memutar, cubit atau gulir untuk zoom." />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-[#fff8ea]/80">Memuat denah 3D…</div>
      )}
    </div>
  );
}
