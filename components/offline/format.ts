import type { EventItem, PesananOffline } from "@/utils/api";

/** createdAt (Sequelize underscored) dengan cadangan created_at. */
export function orderDate(order: Pick<PesananOffline, "createdAt" | "created_at">): string | undefined {
  return order.createdAt ?? order.created_at;
}

export function formatDateTime(value?: string): string {
  if (!value) return "Tanggal tidak tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

/** Kunci tanggal YYYY-MM-DD menurut WIB (sama dengan acuan "hari ini" di backend). */
export function wibDateKey(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(date);
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Apakah event masih boleh dijual di loket. Aturan sama dengan assertEventOpenForSale di backend
 * (utils/eventSales.js): status "aktif" dan belum lewat 23:59:59 WIB pada tanggal acara.
 * Backend tetap yang memutuskan; ini hanya agar petugas tidak memilih event yang pasti ditolak.
 */
export function isEventOnSale(event: Pick<EventItem, "status" | "tanggal">, now: Date = new Date()): boolean {
  if (event.status !== "aktif") return false;
  const date = new Date(event.tanggal);
  if (Number.isNaN(date.getTime())) return false;
  const startOfDay = Math.floor((date.getTime() + WIB_OFFSET_MS) / DAY_MS) * DAY_MS - WIB_OFFSET_MS;
  return now.getTime() < startOfDay + DAY_MS;
}

export function buyerName(order: PesananOffline): string {
  return order.nama_pembeli ?? order.user?.nama ?? "Pembeli";
}

/** Transaksi yang dibatalkan (void): status_bayar "ditolak" + dibatalkan_pada terisi. */
export function isVoided(order: Pick<PesananOffline, "dibatalkan_pada">): boolean {
  return Boolean(order.dibatalkan_pada);
}

/** Transaksi offline lama (sebelum ada metode bayar) semuanya tunai. */
export function metodeOf(order: Pick<PesananOffline, "metode_bayar">): "tunai" | "midtrans" {
  return order.metode_bayar === "midtrans" ? "midtrans" : "tunai";
}

export function metodeLabel(order: Pick<PesananOffline, "metode_bayar">): string {
  return metodeOf(order) === "midtrans" ? "Non-tunai" : "Tunai";
}

/** Label + warna status yang dipakai di riwayat & struk. Transaksi void tampil "Dibatalkan", bukan "Ditolak". */
export function statusInfo(order: Pick<PesananOffline, "status_bayar" | "dibatalkan_pada">): { label: string; className: string } {
  if (isVoided(order)) return { label: "Dibatalkan", className: "bg-red-50 text-red-700" };
  switch (order.status_bayar) {
    case "lunas": return { label: "Lunas", className: "bg-emerald-50 text-emerald-800" };
    case "pending": return { label: "Menunggu bayar", className: "bg-amber-50 text-amber-800" };
    case "kadaluarsa": return { label: "Kedaluwarsa", className: "bg-gray-100 text-gray-600" };
    default: return { label: "Ditolak", className: "bg-red-50 text-red-700" };
  }
}
