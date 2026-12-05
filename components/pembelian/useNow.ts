import { useEffect, useState } from "react";

/** Waktu sekarang (ms) yang diperbarui tiap detik selama `aktif`; berhenti otomatis saat tidak dibutuhkan. */
export function useNow(aktif: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!aktif) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [aktif]);
  return now;
}
