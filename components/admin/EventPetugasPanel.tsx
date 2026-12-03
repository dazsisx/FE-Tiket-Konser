"use client";

import { useCallback, useEffect, useState } from "react";
import { UserMinus, UserPlus, Users } from "lucide-react";
import {
  addEventPetugas,
  fetchEventPetugas,
  fetchPetugasLoket,
  removeEventPetugas,
  type PenugasanEvent,
  type PetugasLoket,
} from "@/utils/api";

/** Penugasan petugas loket ke satu event (admin). Petugas hanya bisa melihat/menjual event yang ditugaskan. */
export default function EventPetugasPanel({ eventId, eventName }: { eventId: number; eventName: string }) {
  const [data, setData] = useState<PenugasanEvent | null>(null);
  const [semua, setSemua] = useState<PetugasLoket[]>([]);
  const [pilih, setPilih] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [detail, list] = await Promise.all([fetchEventPetugas(eventId), fetchPetugasLoket()]);
      setData(detail);
      setSemua(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Penugasan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => { void load(); }, [load]);

  const ditugaskan = new Set((data?.petugas ?? []).map((p) => p.user_id));
  const tersedia = semua.filter((p) => !ditugaskan.has(p.id));

  async function tambah() {
    if (!pilih) return;
    setWorking(true); setError(null);
    try {
      setData(await addEventPetugas(eventId, Number(pilih)));
      setPilih("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Petugas gagal ditambahkan.");
    } finally {
      setWorking(false);
    }
  }

  async function cabut(userId: number, nama: string | null) {
    if (!window.confirm(`Cabut ${nama ?? "petugas"} dari ${eventName}?`)) return;
    setWorking(true); setError(null);
    try {
      try {
        setData(await removeEventPetugas(eventId, userId));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        // Petugas terakhir: backend minta konfirmasi karena event menjadi terbuka untuk semua petugas.
        if (/petugas terakhir/i.test(msg)) {
          const mode = data?.mode_tanpa_petugas === "tertutup" ? "tidak bisa dijual petugas mana pun" : "terbuka untuk SEMUA petugas loket";
          if (window.confirm(`Ini petugas terakhir. Jika dicabut, event ${mode}. Lanjutkan?`)) {
            setData(await removeEventPetugas(eventId, userId, true));
          }
        } else {
          throw err;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Petugas gagal dicabut.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="mt-6 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white" aria-label="Petugas loket">
      <div className="border-b border-[#E5E7EB] px-4 py-3">
        <p className="flex items-center gap-2 text-sm font-bold"><Users size={16} className="text-[#0F766E]" /> Petugas loket</p>
        <p className="mt-1 text-xs text-[#6B7280]">
          {loading ? "Memuat..." : data?.terbuka_untuk_semua
            ? "Belum ada petugas ditugaskan: acara ini terbuka untuk semua petugas loket."
            : data && data.petugas.length === 0
              ? "Belum ada petugas ditugaskan: acara ini tertutup untuk petugas loket."
              : "Hanya petugas di bawah ini yang bisa menjual acara ini di loket."}
        </p>
      </div>
      {error && <p role="alert" className="mx-4 mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <ul className="divide-y divide-[#EEF0EF]">
        {(data?.petugas ?? []).map((p) => (
          <li key={p.user_id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.nama ?? `User #${p.user_id}`}</p><p className="truncate text-xs text-[#6B7280]">{p.email}</p></div>
            <button type="button" disabled={working} aria-label={`Cabut ${p.nama ?? "petugas"}`} onClick={() => void cabut(p.user_id, p.nama)} className="rounded-md p-2 text-[#B91C1C] hover:bg-red-50 disabled:opacity-50"><UserMinus size={16} /></button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2 border-t border-[#E5E7EB] px-4 py-3">
        <select aria-label="Pilih petugas" value={pilih} onChange={(e) => setPilih(e.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-[#D8DEDA] bg-white px-3 text-sm outline-none focus:border-[#0F766E]">
          <option value="">{tersedia.length ? "Pilih petugas..." : "Tidak ada petugas lain"}</option>
          {tersedia.map((p) => <option key={p.id} value={p.id}>{p.nama} ({p.email})</option>)}
        </select>
        <button type="button" disabled={!pilih || working} onClick={() => void tambah()} className="flex h-10 items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-50"><UserPlus size={16} /> Tugaskan</button>
      </div>
    </section>
  );
}
