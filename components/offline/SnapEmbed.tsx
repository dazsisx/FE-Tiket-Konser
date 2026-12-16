"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { MIDTRANS_CLIENT_KEY } from "./config";

type SnapCallbacks = {
  embedId: string;
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
};
type SnapGlobal = { embed: (token: string, options: SnapCallbacks) => void; hide?: () => void };
type SnapWindow = Window & { snap?: SnapGlobal };

/** Token Snap = bagian akhir redirect_url Midtrans (.../snap/v4/redirection/<token>); sandbox/produksi dibaca dari host. */
export function parseSnapUrl(url?: string | null): { token: string; scriptUrl: string } | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/\/redirection\/([0-9a-zA-Z-]{20,})/);
    if (!match || !parsed.hostname.endsWith("midtrans.com")) return null;
    return { token: match[1], scriptUrl: `${parsed.origin}/snap/snap.js` };
  } catch {
    return null;
  }
}

function loadSnapScript(scriptUrl: string): Promise<SnapGlobal> {
  return new Promise((resolve, reject) => {
    const w = window as SnapWindow;
    if (w.snap) { resolve(w.snap); return; }
    let el = document.querySelector<HTMLScriptElement>(`script[data-midtrans-snap="1"]`);
    if (!el) {
      el = document.createElement("script");
      el.src = scriptUrl;
      el.async = true;
      el.dataset.midtransSnap = "1";
      el.setAttribute("data-client-key", MIDTRANS_CLIENT_KEY);
      document.body.appendChild(el);
    }
    el.addEventListener("load", () => (w.snap ? resolve(w.snap) : reject(new Error("Snap tidak tersedia."))), { once: true });
    el.addEventListener("error", () => reject(new Error("Gagal memuat halaman pembayaran.")), { once: true });
  });
}

/**
 * Pilihan metode pembayaran Midtrans yang tampil langsung di halaman (tanpa pembeli memindai QR).
 * Hasil pembayaran tetap dipastikan lewat cek status ke backend: callback Snap hanya memicu pengecekan.
 */
export default function SnapEmbed({
  snapUrl,
  onActivity,
  onFailed,
}: {
  snapUrl: { token: string; scriptUrl: string };
  /** Dipanggil saat Snap melaporkan sukses/pending/ditutup, agar halaman langsung mengecek status. */
  onActivity: () => void;
  /** Snap gagal dimuat/ditampilkan: halaman kembali memakai QR. */
  onFailed: (message: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const activityRef = useRef(onActivity);
  const failedRef = useRef(onFailed);
  useEffect(() => { activityRef.current = onActivity; failedRef.current = onFailed; }, [onActivity, onFailed]);

  useEffect(() => {
    let cancelled = false;
    loadSnapScript(snapUrl.scriptUrl)
      .then((snap) => {
        if (cancelled) return;
        snap.embed(snapUrl.token, {
          embedId: "snap-embed",
          onSuccess: () => activityRef.current(),
          onPending: () => activityRef.current(),
          onClose: () => activityRef.current(),
          onError: () => { activityRef.current(); },
        });
        setLoading(false);
      })
      .catch((err) => { if (!cancelled) failedRef.current(err instanceof Error ? err.message : "Snap gagal ditampilkan."); });
    return () => {
      cancelled = true;
      try { (window as SnapWindow).snap?.hide?.(); } catch { /* abaikan */ }
    };
  }, [snapUrl.scriptUrl, snapUrl.token]);

  return (
    <div className="relative min-h-[520px] w-full bg-white">
      {loading && <div className="absolute inset-0 flex items-center justify-center text-sm text-[#6B7280]"><Loader2 size={18} className="mr-2 animate-spin" /> Memuat pilihan pembayaran…</div>}
      <div id="snap-embed" className="w-full" />
    </div>
  );
}