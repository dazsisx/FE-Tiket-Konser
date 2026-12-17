"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { useKategori } from "@/contexts/KategoriContext";
import styles from "./footer.module.css";

/**
 * Kolom "Jelajahi" di footer. Footer adalah server component, jadi bagian yang butuh daftar kategori
 * dari admin (lewat KategoriContext) dipisah ke komponen klien ini. Markup dan kelas CSS sama persis
 * dengan LinkColumn di index.tsx (dua lajur).
 */
export default function ExploreColumn({ title }: { title: string }) {
  const { kategori } = useKategori();
  const links = [
    { label: "Beranda", href: "/" },
    { label: "Semua Acara", href: "/kategori/semua" },
    ...kategori.map((k) => ({ label: k.label, href: `/kategori/${k.slug}` })),
  ];

  return (
    <nav aria-label={title} className={styles.colWide}>
      <h3 className={`${styles.display} ${styles.colTitle}`}>{title}</h3>
      <ul className={`${styles.list} ${styles.listCols}`} style={{ "--rows": Math.ceil(links.length / 2) } as CSSProperties}>
        {links.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className={styles.link}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
