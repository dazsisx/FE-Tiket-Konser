"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import type { Artis } from "@/utils/api";

/** Satu artis di lineup. `id` ada kalau artis sudah tersimpan; tanpa `id` = akan dibuat saat acara disimpan. */
export type LineupItem = { id?: number; nama: string; genre?: string };

const norm = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

export default function ArtistLineupInput({
  value,
  onChange,
  artists,
}: {
  value: LineupItem[];
  onChange: (next: LineupItem[]) => void;
  artists: Artis[];
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [genreOpen, setGenreOpen] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const q = norm(query);
  const taken = useMemo(
    () => new Set(value.map((item) => (item.id ? `id:${item.id}` : `nama:${norm(item.nama)}`))),
    [value]
  );

  const suggestions = useMemo(
    () =>
      artists
        .filter((artist) => !taken.has(`id:${artist.id}`) && !taken.has(`nama:${norm(artist.nama)}`))
        .filter((artist) => !q || norm(`${artist.nama} ${artist.genre ?? ""}`).includes(q))
        .slice(0, 6),
    [artists, taken, q]
  );

  // Ketikan yang persis sama dengan artis lama tidak ditawarkan sebagai "buat baru" (mencegah duplikat)
  const exact = q ? artists.find((artist) => norm(artist.nama) === q) : undefined;
  const canCreate = q.length > 0 && !exact && !taken.has(`nama:${q}`);
  const options: Array<{ kind: "existing"; artist: Artis } | { kind: "new"; nama: string }> = [
    ...suggestions.map((artist) => ({ kind: "existing" as const, artist })),
    ...(canCreate ? [{ kind: "new" as const, nama: query.trim().replace(/\s+/g, " ") }] : []),
  ];

  function add(item: LineupItem) {
    if (value.some((v) => (item.id && v.id === item.id) || norm(v.nama) === norm(item.nama))) return;
    onChange([...value, item]);
    setQuery("");
    setActive(0);
    inputRef.current?.focus();
  }

  function pick(option: (typeof options)[number]) {
    if (option.kind === "existing") add({ id: option.artist.id, nama: option.artist.nama, genre: option.artist.genre ?? undefined });
    else add({ nama: option.nama });
  }

  function removeAt(index: number) {
    onChange(value.filter((_, i) => i !== index));
    setGenreOpen(null);
  }

  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
    setGenreOpen(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(options.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter" || event.key === ",") {
      // Enter di dalam form tidak boleh menyimpan acara
      if (event.key === "Enter") event.preventDefault();
      if (!q) {
        if (event.key === ",") event.preventDefault();
        return;
      }
      event.preventDefault();
      const chosen = options[active] ?? options[0];
      if (chosen) pick(chosen);
      else if (exact) add({ id: exact.id, nama: exact.nama, genre: exact.genre ?? undefined });
    } else if (event.key === "Backspace" && !query && value.length > 0) {
      removeAt(value.length - 1);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <div
        className="mt-1.5 flex min-h-[42px] flex-wrap items-center gap-2 rounded-md border border-[#D8DEDA] bg-white px-2.5 py-2 focus-within:border-[#0F766E]"
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((item, index) => (
          <span key={`${item.id ?? "baru"}-${item.nama}`} className="relative">
            <span
              className={`inline-flex items-center gap-1 rounded-full py-1 pl-2.5 pr-1 text-xs font-semibold ${
                item.id ? "bg-[#EAF4F0] text-[#0F766E]" : "bg-[#FFF6E0] text-[#8A5A00]"
              }`}
            >
              {index === 0 && value.length > 1 && (
                <span className="rounded bg-[#0F766E] px-1 text-[10px] font-bold uppercase tracking-wide text-white">Utama</span>
              )}
              <button
                type="button"
                title={item.id ? item.nama : "Artis baru, klik untuk mengisi genre"}
                onClick={(event) => {
                  event.stopPropagation();
                  if (!item.id) setGenreOpen(genreOpen === index ? null : index);
                }}
                className={item.id ? "cursor-default" : "cursor-pointer underline decoration-dotted"}
              >
                {item.nama}
                {!item.id && <span className="ml-1 font-normal">(baru)</span>}
              </button>
              {value.length > 1 && (
                <>
                  <button type="button" aria-label={`Geser ${item.nama} ke depan`} disabled={index === 0} onClick={(e) => { e.stopPropagation(); move(index, -1); }} className="rounded-full p-0.5 hover:bg-black/10 disabled:opacity-30"><ChevronLeft size={13} /></button>
                  <button type="button" aria-label={`Geser ${item.nama} ke belakang`} disabled={index === value.length - 1} onClick={(e) => { e.stopPropagation(); move(index, 1); }} className="rounded-full p-0.5 hover:bg-black/10 disabled:opacity-30"><ChevronRight size={13} /></button>
                </>
              )}
              <button type="button" aria-label={`Hapus ${item.nama}`} onClick={(e) => { e.stopPropagation(); removeAt(index); }} className="rounded-full p-0.5 hover:bg-black/10"><X size={13} /></button>
            </span>
            {genreOpen === index && !item.id && (
              <span className="absolute left-0 top-full z-20 mt-1 flex w-56 items-center gap-1 rounded-md border border-[#D8DEDA] bg-white p-2 shadow-lg" onClick={(e) => e.stopPropagation()}>
                <input
                  autoFocus
                  placeholder="Genre (opsional)"
                  maxLength={100}
                  value={item.genre ?? ""}
                  onChange={(e) => onChange(value.map((v, i) => (i === index ? { ...v, genre: e.target.value } : v)))}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); setGenreOpen(null); inputRef.current?.focus(); } }}
                  className="w-full rounded border border-[#D8DEDA] px-2 py-1 text-xs font-normal outline-none focus:border-[#0F766E]"
                />
              </span>
            )}
          </span>
        ))}
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          value={query}
          maxLength={100}
          placeholder={value.length === 0 ? "Ketik nama artis, lalu Enter" : "Tambah artis lain…"}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className="min-w-[140px] flex-1 border-0 bg-transparent py-0.5 text-sm font-normal outline-none"
        />
      </div>

      {open && options.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-[#D8DEDA] bg-white py-1 text-sm font-normal shadow-lg">
          {options.map((option, index) => (
            <li
              key={option.kind === "existing" ? `a-${option.artist.id}` : "new"}
              role="option"
              aria-selected={index === active}
              onMouseDown={(e) => { e.preventDefault(); pick(option); }}
              onMouseEnter={() => setActive(index)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2 ${index === active ? "bg-[#EAF4F0]" : ""}`}
            >
              {option.kind === "existing" ? (
                <>
                  <span className="font-semibold">{option.artist.nama}</span>
                  {option.artist.genre && <span className="text-xs text-[#6B7280]">{option.artist.genre}</span>}
                </>
              ) : (
                <>
                  <Plus size={14} className="text-[#B7791F]" />
                  <span>Buat artis baru “<strong>{option.nama}</strong>”</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
