import { Banknote, QrCode } from "lucide-react";
import { formatRupiah, type ShiftRincian as Rincian } from "@/utils/api";

/** Rincian kas satu shift: tunai (direkonsiliasi dengan laci) dipisah dari Midtrans (masuk rekening gateway). */
export default function ShiftRincian({ rincian }: { rincian: Rincian }) {
  const { tunai, midtrans } = rincian;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-[#E5E7EB] p-4">
        <p className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]"><Banknote size={15} /> Tunai (laci kas)</p>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-[#6B7280]">Kas awal</dt><dd className="font-semibold">{formatRupiah(tunai.kas_awal)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-[#6B7280]">Penjualan tunai ({tunai.transaksi} transaksi · {tunai.tiket} tiket)</dt><dd className="font-semibold">{formatRupiah(tunai.penjualan)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-[#6B7280]">Pembatalan tunai ({tunai.pembatalan.transaksi})</dt><dd className="font-semibold text-red-700">-{formatRupiah(tunai.pembatalan.nilai)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-[#E5E7EB] pt-2"><dt className="font-bold">Seharusnya di laci</dt><dd className="font-bold text-[#0F766E]">{formatRupiah(tunai.seharusnya)}</dd></div>
        </dl>
      </div>
      <div className="rounded-xl border border-[#E5E7EB] p-4">
        <p className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]"><QrCode size={15} /> Non-tunai (tidak masuk laci)</p>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-[#6B7280]">Transaksi lunas</dt><dd className="font-semibold">{midtrans.transaksi} · {midtrans.tiket} tiket</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-[#6B7280]">Pendapatan</dt><dd className="font-semibold">{formatRupiah(midtrans.pendapatan)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-[#6B7280]">Menunggu pembayaran</dt><dd className="font-semibold text-amber-700">{midtrans.menunggu}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-[#9CA3AF]">Dicocokkan dengan saldo non-tunai, bukan dengan uang di laci.</p>
      </div>
    </div>
  );
}
