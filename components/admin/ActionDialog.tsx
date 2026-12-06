"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";

export type DialogField = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "email" | "password" | "tel";
  placeholder?: string;
  required?: boolean;
  hint?: string;
  initial?: string;
  maxLength?: number;
  autoComplete?: string;
};

type Props = {
  title: string;
  description?: ReactNode;
  fields?: DialogField[];
  confirmLabel: string;
  /** danger = tindakan yang tidak bisa dibatalkan (merah). */
  tone?: "primary" | "danger";
  /** Dipanggil dengan nilai isian (sudah di-trim). Lempar Error untuk menampilkan pesan di dalam dialog. */
  onConfirm: (values: Record<string, string>) => Promise<void> | void;
  onClose: () => void;
  children?: ReactNode;
};

const inputClass = "w-full rounded-lg border border-[#D8DEDA] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]";

/** Dialog konfirmasi dengan isian (alasan, catatan, referensi). Menggantikan window.confirm untuk aksi yang tercatat di audit. */
export default function ActionDialog({ title, description, fields = [], confirmLabel, tone = "primary", onConfirm, onClose, children }: Props) {
  const titleId = useId();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.initial ?? ""])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const firstField = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    mounted.current = true;
    firstField.current?.focus();
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const trimmed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
    const missing = fields.find((field) => field.required && !trimmed[field.name]);
    if (missing) {
      setError(`${missing.label} wajib diisi.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onConfirm(trimmed);
    } catch (err) {
      if (mounted.current) setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" aria-label="Tutup dialog" disabled={busy} className="absolute inset-0 bg-[#1F2937]/40" onClick={onClose} />
      <form role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={submit} className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h3 id={titleId} className="text-lg font-bold">{title}</h3>
          <button type="button" aria-label="Tutup" disabled={busy} onClick={onClose} className="text-[#6B7280] hover:text-[#1F2937]"><X size={18} /></button>
        </div>
        {description && <div className="mt-2 text-sm leading-relaxed text-[#6B7280]">{description}</div>}
        {children}
        <div className="mt-4 space-y-4">
          {fields.map((field, index) => {
            const id = `${titleId}-${field.name}`;
            const common = {
              id,
              value: values[field.name] ?? "",
              maxLength: field.maxLength,
              placeholder: field.placeholder,
              required: field.required,
              autoComplete: field.autoComplete ?? "off",
              onChange: (event: { target: { value: string } }) => setValues((prev) => ({ ...prev, [field.name]: event.target.value })),
              className: inputClass,
            };
            return (
              <div key={field.name}>
                <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-[#374151]">{field.label}{field.required ? " *" : ""}</label>
                {field.type === "textarea" ? (
                  <textarea {...common} rows={3} ref={index === 0 ? (node) => { firstField.current = node; } : undefined} />
                ) : (
                  <input {...common} type={field.type ?? "text"} ref={index === 0 ? (node) => { firstField.current = node; } : undefined} />
                )}
                {field.hint && <p className="mt-1 text-xs text-[#9CA3AF]">{field.hint}</p>}
              </div>
            );
          })}
        </div>
        {error && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" disabled={busy} onClick={onClose} className="rounded-lg border border-[#D8DEDA] px-4 py-2.5 text-sm font-semibold hover:bg-[#F4F8F6] disabled:opacity-50">Batal</button>
          <button type="submit" disabled={busy} className={`rounded-lg px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${tone === "danger" ? "bg-[#DC2626] hover:bg-[#B91C1C]" : "bg-[#0F766E] hover:bg-[#0D625B]"}`}>{busy ? "Memproses..." : confirmLabel}</button>
        </div>
      </form>
    </div>
  );
}
