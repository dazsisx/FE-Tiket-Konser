"use client";

import Image from "next/image";
import { MapPin, Printer } from "lucide-react";
import { areaLabel } from "@/components/ui/VenueMap";
import { formatRupiah, formatTanggal, type PesananOffline } from "@/utils/api";
import { buyerName, formatDateTime, isVoided, metodeLabel, orderDate, statusInfo } from "./format";

/** Bukti pembelian tiket offline (QR + kode tiket dari backend). */
export default function Receipt({ order }: { order: PesananOffline }) {
  const phone = order.no_telepon_pembeli ?? order.user?.no_telepon;
  const email = order.email_pembeli ?? order.user?.email;
  const status = statusInfo(order);
  const voided = isVoided(order);
  const menunggu = order.status_bayar === "pending" && !voided;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">Bukti pembelian</p>
          <h3 className="mt-1 text-xl font-bold">{order.event?.nama_event ?? "Acara"}</h3>
          {order.event && (
            <p className="mt-1 flex items-center gap-1 text-sm text-[#6B7280]"><MapPin size={14} /> {order.event.lokasi} · {formatTanggal(order.event.tanggal)}</p>
          )}
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status.className}`}>{status.label}</span>
      </div>

      {voided && (
        <div role="status" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-bold">Transaksi ini dibatalkan{order.dibatalkan_pada ? ` · ${formatDateTime(order.dibatalkan_pada)}` : ""}</p>
          {order.alasan_batal && <p className="mt-1">Alasan: {order.alasan_batal}</p>}
          <p className="mt-1 text-xs">Tiket tidak berlaku dan tidak bisa dipindai.</p>
          {order.perlu_refund_manual && <p className="mt-1 text-xs font-bold">Dana pembeli harus dikembalikan manual lewat dashboard payment gateway.</p>}
        </div>
      )}

      <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        {menunggu ? (
          <div className="flex flex-col items-center">
            {order.payment_qr ? (
              <Image src={order.payment_qr} alt="QR pembayaran non-tunai" width={176} height={176} unoptimized className="h-44 w-44 rounded-xl border border-[#E5E7EB]" />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] px-3 text-center text-xs text-[#9CA3AF]">Memuat QR pembayaran…</div>
            )}
            <p className="mt-2 text-xs font-semibold text-amber-800">Menunggu pembayaran non-tunai</p>
          </div>
        ) : (
        <div className="flex flex-wrap justify-center gap-4">
          {(order.tiket?.length ? order.tiket : [{ nomor_urut: 1, kode: order.kode_tiket ?? undefined, status: "aktif" as const, digunakan_pada: null, qr_code: order.qr_code }]).map((tiket) => (
            <div key={tiket.nomor_urut} className="flex flex-col items-center">
              {tiket.qr_code ? (
                <Image src={tiket.qr_code} alt={`QR tiket ${tiket.nomor_urut}`} width={176} height={176} unoptimized className="h-44 w-44 rounded-xl border border-[#E5E7EB]" />
              ) : (
                <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] px-3 text-center text-xs text-[#9CA3AF]">{tiket.status === "terpakai" ? "Tiket sudah digunakan" : tiket.status === "dibatalkan" ? "Tiket dibatalkan" : "QR tidak tersedia"}</div>
              )}
              <p className="mt-2 font-mono text-sm font-bold tracking-wider">{tiket.kode ?? order.kode_tiket ?? "-"}</p>
              {(order.tiket?.length ?? 0) > 1 && <p className="text-xs text-[#6B7280]">Tiket {tiket.nomor_urut} dari {order.jumlah}</p>}
            </div>
          ))}
        </div>
        )}

        <dl className="grid w-full flex-1 grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-[#6B7280]">Kode booking</dt><dd className="font-mono font-semibold">{order.kode_tiket ?? "-"}</dd>
          <dt className="text-[#6B7280]">No. transaksi</dt><dd className="font-semibold">#{order.id}</dd>
          <dt className="text-[#6B7280]">Waktu</dt><dd className="font-semibold">{formatDateTime(orderDate(order))}</dd>
          <dt className="text-[#6B7280]">Pembeli</dt><dd className="font-semibold">{buyerName(order)}</dd>
          {phone && (<><dt className="text-[#6B7280]">Telepon</dt><dd className="font-semibold">{phone}</dd></>)}
          {email && (<><dt className="text-[#6B7280]">Email</dt><dd className="break-all font-semibold">{email}</dd></>)}
          <dt className="text-[#6B7280]">Kategori</dt><dd className="font-semibold">{order.kategori_tiket?.nama_kelas ?? "-"}{areaLabel(order.kategori_tiket?.area) ? ` · ${areaLabel(order.kategori_tiket?.area)}` : ""}</dd>
          <dt className="text-[#6B7280]">Pembayaran</dt><dd className="font-semibold">{metodeLabel(order)}</dd>
          <dt className="text-[#6B7280]">Jumlah</dt><dd className="font-semibold">{order.jumlah} tiket</dd>
          <dt className="text-[#6B7280]">Total</dt><dd className="text-base font-bold text-[#0F766E]">{formatRupiah(order.total_harga)}</dd>
          {order.petugas && (<><dt className="text-[#6B7280]">Petugas</dt><dd className="font-semibold">{order.petugas.nama}</dd></>)}
        </dl>
      </div>

      {order.email_terkirim === true && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 print:hidden">E-tiket sudah dikirim ke {email ?? "email pembeli"}.</p>}
      {order.email_terkirim === false && <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 print:hidden">E-tiket gagal dikirim ke email. Tiket tetap sah — cetak bukti ini atau coba lagi nanti.</p>}

      <button type="button" onClick={() => window.print()} className="mt-5 flex items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6] print:hidden"><Printer size={16} /> Cetak bukti</button>
    </div>
  );
}
