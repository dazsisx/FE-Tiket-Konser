"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Check, ChevronDown, LayoutGrid, MapPin } from "lucide-react";
import type { EventItem } from "@/utils/api";
import { useKategori } from "@/contexts/KategoriContext";
import { ikonKategori } from "@/utils/kategoriIcons";
import { kotaLabelDariSlug, kotaPilihan } from "@/utils/kota";

export type Panel = "search" | "kategori" | "lokasi" | "profile" | null;

const DISPLAY = "[font-family:var(--font-display),'Arial_Narrow',Impact,sans-serif]";

const trigger = (active: boolean, filled = false) =>
  `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors lg:px-4 ${
    active
      ? "border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]"
      : filled
        ? "border-[#0F766E]/40 bg-[#F3FBF8] text-[#0F766E] hover:border-[#0F766E]"
        : "border-[#DAD3C2] bg-transparent text-[#1F2937] hover:border-[#B9B09A]"
  }`;

const popover =
  "absolute top-[calc(100%+0.5rem)] left-0 z-50 rounded-2xl border border-[#E7E2D6] bg-white p-2 shadow-[0_18px_40px_rgba(31,41,55,0.14)]";

/** Tombol "Kategori" + kartu pilihan kategori. */
export function KategoriMenu({
  panel,
  setPanel,
  kota,
}: {
  panel: Panel;
  setPanel: (p: Panel) => void;
  kota: string | null;
}) {
  const open = panel === "kategori";
  const { kategori } = useKategori();
  const qs = kota ? `?kota=${kota}` : "";

  return (
    <div className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setPanel(open ? null : "kategori")}
        aria-expanded={open}
        aria-haspopup="true"
        className={trigger(open)}
      >
        <LayoutGrid size={16} aria-hidden="true" />
        <span className="hidden lg:inline">Kategori</span>
        <span className="sr-only lg:hidden">Kategori</span>
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className={`${popover} max-h-[calc(100vh-6rem)] w-[26rem] overflow-y-auto lg:w-[40rem] xl:w-[54rem]`}>
          {/* melebar ke samping (2/3/4 kolom) supaya daftar kategori tidak memanjang ke bawah */}
          <ul className="grid grid-cols-2 gap-1 lg:grid-cols-3 xl:grid-cols-4">
            {kategori.map((k) => {
              const Icon = ikonKategori(k.ikon);
              return (
                <li key={k.slug}>
                  <Link
                    href={`/kategori/${k.slug}${qs}`}
                    onClick={() => setPanel(null)}
                    className="group flex h-full items-center gap-2.5 rounded-xl p-2.5 transition-colors hover:bg-[#F6F1E4]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E7E2D6] text-[#0F766E] transition-colors group-hover:border-[#0F766E]">
                      <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 items-center">
                      <span className={`block text-lg leading-none font-extrabold tracking-wide uppercase text-[#1F2937] ${DISPLAY}`}>
                        {k.label}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={`/kategori/semua${qs}`}
            onClick={() => setPanel(null)}
            className="mt-1 flex items-center justify-between rounded-xl border-t border-[#EFE9D8] px-3 pt-3 pb-2 text-sm font-semibold text-[#0F766E] hover:underline"
          >
            Lihat semua acara
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </div>
  );
}

/** Tombol lokasi + kartu pilihan kota. Pilihan disimpan di URL (?kota=). */
export function LokasiMenu({
  panel,
  setPanel,
  events,
  kota,
  onPick,
}: {
  panel: Panel;
  setPanel: (p: Panel) => void;
  events: EventItem[];
  kota: string | null;
  onPick: (slug: string | null) => void;
}) {
  const open = panel === "lokasi";
  const options = useMemo(() => kotaPilihan(events), [events]);
  const label = kota ? (options.find((o) => o.slug === kota)?.label ?? kotaLabelDariSlug(kota)) : null;

  return (
    <div className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setPanel(open ? null : "lokasi")}
        aria-expanded={open}
        aria-haspopup="true"
        className={trigger(open, !!label)}
      >
        <MapPin size={16} aria-hidden="true" />
        <span className={`max-w-[7rem] truncate ${label ? "" : "hidden lg:inline"}`}>{label ?? "Lokasi"}</span>
        {!label && <span className="sr-only lg:hidden">Lokasi</span>}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className={`${popover} w-[22rem] lg:w-[33rem] xl:w-[44rem]`}>
          <p className="px-3 pt-2 pb-1 text-[11px] font-bold tracking-[0.14em] text-[#8B8472] uppercase">Pilih lokasi</p>
          {/* melebar ke samping (2/3/4 kolom) supaya daftar kota tidak memanjang ke bawah */}
          <ul className="grid max-h-[min(24rem,calc(100vh-8rem))] grid-cols-2 gap-x-1 overflow-y-auto lg:grid-cols-3 xl:grid-cols-4">
            <li>
              <KotaRow selected={!kota} onClick={() => onPick(null)}>
                Semua lokasi
              </KotaRow>
            </li>
            {options.map((o) => (
              <li key={o.slug}>
                <KotaRow selected={kota === o.slug} onClick={() => onPick(o.slug)} muted={!o.ada}>
                  {o.label}
                </KotaRow>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function KotaRow({
  selected,
  muted = false,
  onClick,
  children,
}: {
  selected: boolean;
  /** kota populer yang belum punya acara: tampil lebih pudar, tetap bisa dipilih */
  muted?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-[#F6F1E4] ${
        selected ? "font-bold text-[#0F766E]" : muted ? "font-medium text-[#8B8472]" : "font-medium text-[#1F2937]"
      }`}
    >
      <span className="flex h-4 w-4 shrink-0 items-center justify-center">
        {selected && <Check size={15} strokeWidth={2.5} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}
