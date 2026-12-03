"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { OFFLINE_BASE } from "./config";
import { formatDateTime } from "./format";
import { fetchCurrentShift, formatRupiah, type ShiftKasir } from "@/utils/api";

/** Status shift petugas: terbuka (kas awal) atau belum dibuka (dan apakah wajib sebelum menjual). */
export default function ShiftBanner({ detailed = false }: { detailed?: boolean }) {
  const [state, setState] = useState<{ shift: ShiftKasir | null; wajib: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentShift()
      .then((res) => { if (!cancelled) setState({ shift: res.shift, wajib: res.shift_wajib }); })
      .catch(() => { if (!cancelled) setState(null); });
    return () => { cancelled = true; };
  }, []);

  if (!state) return null;
  const { shift, wajib } = state;

  if (shift) {
    return (
      <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 print:hidden">
        <Wallet size={18} className="shrink-0" />
        <span className="min-w-0 flex-1"><strong>Shift terbuka</strong> sejak {formatDateTime(shift.dibuka_pada)}{detailed ? ` · kas awal ${formatRupiah(shift.kas_awal)}` : ""}</span>
        <Link href={`${OFFLINE_BASE}/shift`} className="font-bold underline">Kelola shift</Link>
      </div>
    );
  }

  return (
    <div role="status" className={`mb-6 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm print:hidden ${wajib ? "border-amber-300 bg-amber-50 text-amber-900" : "border-[#E5E7EB] bg-white text-[#6B7280]"}`}>
      <Wallet size={18} className="shrink-0" />
      <span className="min-w-0 flex-1">{wajib ? <><strong>Buka shift dulu</strong> sebelum menjual tiket.</> : "Belum ada shift terbuka. Buka shift agar kas tunai Anda bisa direkonsiliasi."}</span>
      <Link href={`${OFFLINE_BASE}/shift`} className="font-bold text-[#0F766E] underline">Buka shift</Link>
    </div>
  );
}
