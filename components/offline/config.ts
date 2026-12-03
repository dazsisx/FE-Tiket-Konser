/** Basis route portal Admin Offline. Ubah di sini jika ingin memindahkan route. */
export const OFFLINE_BASE = "/admin/offline";

/** Batas tiket per transaksi; sama dengan MAX_TIKET di offlineController backend. */
export const MAX_TIKET = 5;

/** Masa berlaku QR pembayaran Midtrans di loket; sama dengan OFFLINE_MIDTRANS_EXPIRY_MINUTES di backend (default 15). */
export const MIDTRANS_EXPIRY_MENIT = 15;

/** Jeda cek status pembayaran Midtrans saat menunggu pembeli membayar. */
export const POLL_INTERVAL_MS = 4000;
