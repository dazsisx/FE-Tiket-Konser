"use client";

import { useCallback, useMemo, useState } from "react";
import VenueMap, { OffMapChips } from "@/components/ui/VenueMap";
import VenueMap3D from "@/components/ui/VenueMap3D";
import type { KategoriTiket } from "@/utils/api";
import type { VenueLayout } from "@/utils/venueLayouts";
import { buildScene3DInput } from "@/utils/venueMapping";

type Selection = { id: number; qty: number } | null;

/** Denah 3D dipakai kalau kategori tiket 3 atau lebih; di bawah itu denah 2D. */
export const MIN_TIERS_FOR_3D = 3;

/**
 * Pemilih denah: 2D bila kategori < 3 (atau WebGL tidak tersedia), selain itu 3D
 * dengan tombol untuk pindah ke denah 2D.
 */
export default function VenueExplorer({
  layout,
  tiers,
  selected,
  saleOpen = true,
  title = "",
  onSelect,
}: {
  layout: VenueLayout;
  tiers: KategoriTiket[];
  selected: Selection;
  saleOpen?: boolean;
  title?: string;
  onSelect: (tier: KategoriTiket) => void;
}) {
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState("");
  const eligible = tiers.length >= MIN_TIERS_FOR_3D && !failed;
  const show3D = eligible && mode === "3d";

  const { input, mapping } = useMemo(() => buildScene3DInput(layout, tiers, selected, saleOpen, title), [layout, tiers, selected, saleOpen, title]);

  const onPick = useCallback(
    (tierId: number | null) => {
      const tier = tiers.find((t) => t.id === tierId);
      if (!tier) return;
      const z = input.zones.find((x) => x.tierId === tier.id);
      if (!z?.available) {
        setNote(saleOpen ? `${tier.nama_kelas} sudah habis.` : "Penjualan tiket sedang tidak dibuka.");
        return;
      }
      setNote("");
      if (selected?.id !== tier.id) onSelect(tier);
    },
    [tiers, input.zones, saleOpen, selected?.id, onSelect],
  );
  const unsupported = useCallback(() => setFailed(true), []);

  const toggle = eligible && (
    <div role="tablist" className="mb-3 inline-flex rounded-full bg-[#F3F4F6] p-1">
      {(["3d", "2d"] as const).map((m) => (
        <button
          key={m}
          type="button"
          role="tab"
          aria-selected={mode === m}
          onClick={() => setMode(m)}
          className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${mode === m ? "bg-[#1F2937] text-white" : "text-[#6B7280] hover:text-[#1F2937]"}`}
        >
          {m === "3d" ? "Tampilan 3D" : "Denah 2D"}
        </button>
      ))}
    </div>
  );

  if (!show3D) {
    return (
      <div>
        {toggle}
        <VenueMap layout={layout} tiers={tiers} selected={selected} saleOpen={saleOpen} onSelect={onSelect} />
      </div>
    );
  }
  return (
    <div>
      {toggle}
      <VenueMap3D input={input} onPick={onPick} onUnsupported={unsupported} />
      {note && <p className="mt-2 text-sm font-semibold text-[#B91C1C]">{note}</p>}
      <OffMapChips offMap={mapping.offMap} selected={selected} saleOpen={saleOpen} onSelect={onSelect} />
    </div>
  );
}
