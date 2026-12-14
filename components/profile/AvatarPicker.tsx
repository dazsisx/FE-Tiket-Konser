"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Big_Shoulders } from "next/font/google";
import styles from "./profile.module.css";

const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-display", display: "swap" });

/** 6 avatar bawaan (3 cowok, 3 cewek); sama dengan aplikasi mobile. File ada di /public/avatars. */
export const AVATARS = [
  { id: "cowo-1", gender: "cowok", label: "Avatar cowok 1" },
  { id: "cowo-2", gender: "cowok", label: "Avatar cowok 2" },
  { id: "cowo-3", gender: "cowok", label: "Avatar cowok 3" },
  { id: "cewe-1", gender: "cewek", label: "Avatar cewek 1" },
  { id: "cewe-2", gender: "cewek", label: "Avatar cewek 2" },
  { id: "cewe-3", gender: "cewek", label: "Avatar cewek 3" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export const avatarSrc = (id: string) => `/avatars/${id}.png`;

/** Ubah avatar bawaan menjadi File supaya bisa diunggah lewat endpoint avatar yang sama. */
export async function avatarFile(id: string): Promise<File> {
  const res = await fetch(avatarSrc(id));
  if (!res.ok) throw new Error("Avatar gagal dimuat.");
  const blob = await res.blob();
  return new File([blob], `avatar-${id}.png`, { type: "image/png" });
}

export default function AvatarPicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (id: AvatarId) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  // Dirender di body: pembungkus avatar punya transform/animasi yang membuat position:fixed ikut terjebak di dalamnya.
  return createPortal(
    <div className={`${display.variable} ${styles.pickerBackdrop}`} onClick={onClose}>
      <div
        className={styles.picker}
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-picker-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.pickerHead}>
          <div>
            <span className={styles.kicker}>Foto profil</span>
            <h2 id="avatar-picker-title" className={`${styles.display} ${styles.pickerTitle}`}>
              Pilih avatar
            </h2>
          </div>
          <button type="button" className={styles.pickerClose} onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {(["cowok", "cewek"] as const).map((gender) => (
          <div key={gender} className={styles.pickerGroup}>
            <p className={styles.pickerGroupTitle}>{gender}</p>
            <div className={styles.pickerRow}>
              {AVATARS.filter((a) => a.gender === gender).map((a) => (
                <button key={a.id} type="button" className={styles.pickerItem} onClick={() => onPick(a.id)} aria-label={`Pakai ${a.label}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={avatarSrc(a.id)} alt="" width={256} height={256} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>,
    document.body
  );
}
