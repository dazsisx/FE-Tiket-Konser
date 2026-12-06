import type { PesananRiwayat } from "@/utils/api";

/**
 * Status tampilan sebuah pesanan. Diturunkan dari data backend:
 * status_bayar (pending | lunas | ditolak | kadaluarsa) dan ada-tidaknya bukti bayar.
 * Frontend tidak pernah menentukan sendiri apakah pesanan sudah lunas.
 */
export type StatusKey = "menunggu-pembayaran" | "menunggu-verifikasi" | "berhasil" | "ditolak" | "kedaluwarsa";

export type StatusInfo = {
  key: StatusKey;
  label: string;
  /** kelas untuk lencana status */
  badge: string;
  /** warna titik kecil di lencana / filter */
  dot: string;
};

const INFO: Record<StatusKey, Omit<StatusInfo, "key">> = {
  "menunggu-pembayaran": {
    label: "Menunggu Pembayaran",
    badge: "bg-[#FFFBEB] text-[#B45309] ring-[#F59E0B]/30",
    dot: "bg-[#F59E0B]",
  },
  "menunggu-verifikasi": {
    label: "Menunggu Verifikasi",
    badge: "bg-[#FFFBEB] text-[#B45309] ring-[#F59E0B]/30",
    dot: "bg-[#F59E0B]",
  },
  berhasil: {
    label: "Berhasil",
    badge: "bg-[#ECFDF5] text-[#0F766E] ring-[#0F766E]/25",
    dot: "bg-[#0F766E]",
  },
  ditolak: {
    label: "Ditolak",
    badge: "bg-red-50 text-red-600 ring-red-200",
    dot: "bg-red-500",
  },
  kedaluwarsa: {
    label: "Kedaluwarsa",
    badge: "bg-[#F3F4F6] text-[#6B7280] ring-[#E5E7EB]",
    dot: "bg-[#9CA3AF]",
  },
};

export const STATUS_ORDER: StatusKey[] = [
  "menunggu-pembayaran",
  "menunggu-verifikasi",
  "berhasil",
  "ditolak",
  "kedaluwarsa",
];

export function statusLabel(key: StatusKey): string {
  return INFO[key].label;
}

type StatusInput = Pick<PesananRiwayat, "status_bayar" | "bukti_bayar"> & { batas_bayar?: string | null; dibatalkan_pada?: string | null };

/** Sisa waktu bayar dalam milidetik (negatif = lewat). null jika pesanan tidak punya batas bayar aktif. */
export function sisaWaktuBayar(p: StatusInput, now: number = Date.now()): number | null {
  if (p.status_bayar !== "pending" || p.bukti_bayar || !p.batas_bayar) return null;
  const batas = new Date(p.batas_bayar).getTime();
  return Number.isNaN(batas) ? null : batas - now;
}

/** Format sisa waktu: "24:59" atau "1:05:09" bila lebih dari satu jam. */
export function formatSisaWaktu(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dua = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${dua(m)}:${dua(s)}` : `${dua(m)}:${dua(s)}`;
}

/** `now` opsional: bila diberikan, pesanan yang batas bayarnya sudah lewat langsung tampil kedaluwarsa tanpa menunggu BE. */
export function statusOf(p: StatusInput, now?: number): StatusInfo {
  let key: StatusKey;
  const lewat = now !== undefined && (sisaWaktuBayar(p, now) ?? 1) <= 0;
  switch (lewat ? "kadaluarsa" : p.status_bayar) {
    case "lunas":
      key = "berhasil";
      break;
    case "ditolak":
      key = "ditolak";
      break;
    case "kadaluarsa":
      key = "kedaluwarsa";
      break;
    default:
      key = p.bukti_bayar ? "menunggu-verifikasi" : "menunggu-pembayaran";
  }
  // Pesanan lunas yang dibatalkan/di-refund admin: tetap berkunci "ditolak" (filter & tombol pesan ulang sama), tetapi
  // pembeli melihat "Dibatalkan", bukan "Ditolak" yang menyiratkan pembayarannya bermasalah.
  if (key === "ditolak" && p.dibatalkan_pada) return { key, ...INFO[key], label: "Dibatalkan" };
  return { key, ...INFO[key] };
}

/** Waktu transaksi dibuat (Sequelize mengirim createdAt, created_at dijaga sebagai cadangan). */
export function waktuPesanan(p: Pick<PesananRiwayat, "createdAt" | "created_at">): string | null {
  return p.createdAt ?? p.created_at ?? null;
}
