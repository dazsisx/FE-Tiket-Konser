"use client";

import Link from "next/link";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import GuestLookup from "../guest-lookup";

/**
 * Halaman nomor lama diarahkan ke flow OTP yang aman. Backend mengirim OTP ke
 * email pembeli agar nomor telepon saja tidak dapat digunakan untuk membuka
 * data transaksi orang lain.
 */
export default function CekPembelianNomor() {
  return (
    <main className="min-h-screen bg-[#fffbf5] px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-[#5d6b67] hover:text-[#0f766e]">
          <ArrowLeft size={16} /> Kembali ke beranda
        </Link>
        <section className="rounded-3xl border border-[#e1e8e5] bg-white p-6 shadow-[0_18px_55px_rgba(21,54,45,0.08)] sm:p-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#ecfdf5] px-3 py-1.5 text-xs font-bold text-[#047857]">
              <ShieldCheck size={15} /> Verifikasi aman
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#17352f] sm:text-4xl">Cek pembelian tiket</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#61716c] sm:text-base">
              Untuk melindungi data pembeli, pengecekan pesanan sekarang diverifikasi melalui OTP email. Gunakan email yang dicantumkan saat pembelian.
            </p>
            <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#0f766e]"><Mail size={16} /> Kode verifikasi dikirim ke email pembeli.</p>
          </div>
          <GuestLookup />
        </section>
      </div>
    </main>
  );
}