"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { Big_Shoulders } from "next/font/google";
import BackButton from "@/components/ui/BackButton";
import WishlistButton from "@/components/wishlist/WishlistButton";
import { ArrowRight, BadgeCheck, ChevronDown, FileText, MapPin, CalendarDays, Clock, Share2, UserRound } from "lucide-react";
import { EventItem, getImageUrl, formatTanggal, getHargaTermurah } from "@/utils/api";
import {
  KATEGORI_BY_SLUG,
  formatHariTanggal,
  formatJamWib,
  kategoriOf,
  potongTanggal,
  rentangHarga,
} from "@/utils/kategori";
import styles from "./event-detail.module.css";

/**
 * Detail event. Bahasa visual sama dengan landing dan halaman /kategori/<slug>:
 * hero gelap + judul condensed, emas + hijau, daftar kelas tiket dengan bar kuota.
 */

type EventDetailProps = { event: EventItem };

const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-display", display: "swap" });

const STATUS_LABEL: Record<string, string> = {
  aktif: "Penjualan dibuka",
  ditutup: "Penjualan ditutup",
  draft: "Belum dibuka",
  selesai: "Acara selesai",
};

const n = (i: number) => ({ "--n": i }) as CSSProperties;

export default function EventDetail({ event }: EventDetailProps) {
  const [activeTab, setActiveTab] = useState<"deskripsi" | "profil">("deskripsi");
  const [copied, setCopied] = useState(false);
  const [posterPortrait, setPosterPortrait] = useState(false);

  const posterUrl = getImageUrl(event.poster);
  const creatorName = event.artis?.nama ?? "Promotor";
  const slug = kategoriOf(event);
  const kategori = KATEGORI_BY_SLUG[slug];
  const { hari, bulan } = potongTanggal(event.tanggal);
  const jam = formatJamWib(event.tanggal);
  const range = rentangHarga(event);
  const price = getHargaTermurah(event.kategori_tiket);
  const priceLabel = range && range.min !== range.max ? "Harga tiket mulai" : "Harga tiket";
  const saleOpen = event.status === "aktif";
  const buyHref = `/pembelian/tiket/${event.id}`;

  // dari ringkasan di hero: buka tab deskripsi lalu gulir ke sana
  function keDeskripsi() {
    setActiveTab("deskripsi");
    document.getElementById("deskripsi")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: event.nama_event, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* dibatalkan pengguna atau tidak didukung */
    }
  }

  const buy = saleOpen ? (
    <Link href={buyHref} className={styles.btn}>
      Beli tiket <ArrowRight size={18} aria-hidden="true" />
    </Link>
  ) : (
    <span className={`${styles.btn} ${styles.btnOff}`} aria-disabled="true">
      {STATUS_LABEL[event.status] ?? "Tidak tersedia"}
    </span>
  );

  return (
    <div className={`${display.variable} ${styles.root} pb-24 sm:pb-20`}>
      <div className={styles.grain} aria-hidden="true" />

      <div className={styles.content}>
        {/* ===== Hero gelap ===== */}
        <header className={`${styles.hero} pt-6 pb-12 sm:pt-8 sm:pb-16`}>
          {posterUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={posterUrl} alt="" aria-hidden="true" className={styles.backdrop} />
          )}
          <div className={styles.heroShade} aria-hidden="true" />

          {/* Poster = latar hero: di layar lebar menempel di kanan lalu memudar ke kiri, di HP jadi banner di atas */}
          {posterUrl && (
            <div className={`${styles.heroPoster} ${posterPortrait ? styles.heroPosterPortrait : ""}`}>
              <Image
                src={posterUrl}
                alt={event.nama_event}
                fill
                unoptimized
                priority
                sizes="(max-width: 1024px) 100vw, 70vw"
                className="object-cover"
                onLoad={(e) => {
                  const img = e.currentTarget;
                  setPosterPortrait(img.naturalWidth / img.naturalHeight < 1.15);
                }}
              />
              <span className={styles.chipDate} aria-hidden="true">
                <span className={`${styles.display} ${styles.chipDay}`}>{hari}</span>
                <span className={styles.chipMon}>{bulan}</span>
              </span>
            </div>
          )}

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <BackButton fallbackHref="/" className={styles.back} />

            <nav aria-label="Breadcrumb" className={styles.crumbs}>
              <Link href="/">DR Star</Link>
              <span aria-hidden="true">/</span>
              <Link href={`/kategori/${slug}`}>{kategori.label}</Link>
              <span aria-hidden="true">/</span>
              <span className={styles.crumbCur} aria-current="page">{event.nama_event}</span>
            </nav>

            {/* Judul + detail + tombol beli, ditumpuk di sisi kiri (poster jadi latar di kanan) */}
            <div className={styles.heroBody}>
              <div>
                <Link href={`/kategori/${slug}`} className={`${styles.kicker} ${styles.in}`} style={n(1)}>
                  {kategori.label}
                </Link>
                <h1 className={`${styles.display} ${styles.title} ${styles.in}`} style={n(2)}>
                  {event.nama_event}
                </h1>
                <p className={`${styles.by} ${styles.in}`} style={n(3)}>
                  oleh <strong>{creatorName}</strong>
                  {event.artis && <BadgeCheck size={17} className="text-[#6EE7B7]" aria-label="Terverifikasi" />}
                </p>
                {event.deskripsi && (
                  <div className={`${styles.in}`} style={n(3)}>
                    <p className={styles.excerpt}>{event.deskripsi}</p>
                    <button type="button" className={styles.excerptLink} onClick={keDeskripsi}>
                      Baca deskripsi lengkap <ChevronDown size={15} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <ul className={`${styles.facts} ${styles.in}`} style={n(4)}>
                <li className={styles.fact}><MapPin size={18} aria-hidden="true" /><span>{event.lokasi}</span></li>
                <li className={styles.fact}>
                  <CalendarDays size={18} aria-hidden="true" />
                  <span>{formatHariTanggal(event.tanggal)}{jam ? ` · ${jam}` : ""}</span>
                </li>
              </ul>

              <div className={`${styles.cta} ${styles.in}`} style={n(5)}>
                <div className={styles.ctaMain}>
                  <div>
                    <div className={styles.ctaFrom}>{priceLabel}</div>
                    <div className={`${styles.display} ${styles.ctaPrice}`}>{price}</div>
                  </div>
                  {buy}
                </div>
                <div className={styles.ctaSecond}>
                  <WishlistButton eventId={event.id} className={styles.ghost} />
                  <button type="button" className={styles.ghost} onClick={() => void share()}>
                    <Share2 size={16} aria-hidden="true" /> Bagikan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* pita */}
        <div className={styles.ribbon} aria-hidden="true">
          <div className={`${styles.display} ${styles.ribbonTrack}`}>
            {[0, 1].map((k) => (
              <span key={k} className={styles.ribbonItem}>
                {Array.from({ length: 8 }, () => `${kategori.label}   /   `).join("")}
              </span>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* ===== Ringkasan ===== */}
          <ul className={`${styles.stats} mt-10`} aria-label="Ringkasan acara">
            <li className={styles.stat}>
              <div className={`${styles.display} ${styles.statValue}`}>{formatTanggal(event.tanggal)}</div>
              <div className={styles.statLabel}>Tanggal</div>
            </li>
            <li className={styles.stat}>
              <div className={`${styles.display} ${styles.statValue}`}>{jam || "Menyusul"}</div>
              <div className={styles.statLabel}>Waktu</div>
            </li>
            <li className={styles.stat}>
              <div className={`${styles.display} ${styles.statValue}`}>{STATUS_LABEL[event.status] ?? event.status}</div>
              <div className={styles.statLabel}>Status</div>
            </li>
          </ul>

          {/* ===== Deskripsi / Profil ===== */}
          <section id="deskripsi" className="mt-14 scroll-mt-6">
            <div className={styles.tabs} role="tablist" aria-label="Informasi acara">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "deskripsi"}
                onClick={() => setActiveTab("deskripsi")}
                className={`${styles.display} ${styles.tab}`}
              >
                <FileText size={20} aria-hidden="true" /> Deskripsi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "profil"}
                onClick={() => setActiveTab("profil")}
                className={`${styles.display} ${styles.tab}`}
              >
                <UserRound size={20} aria-hidden="true" /> Profil kreator
              </button>
            </div>

            <p key={activeTab} className={styles.prose} role="tabpanel">
              {activeTab === "deskripsi"
                ? event.deskripsi || "Belum ada deskripsi untuk event ini."
                : event.artis?.bio || "Belum ada profil kreator untuk event ini."}
            </p>
          </section>
        </div>
      </div>

      {/* bar beli tetap di bawah (mobile) */}
      <div className={styles.dock}>
        <div>
          <div className={styles.dockFrom}>{priceLabel}</div>
          <div className={`${styles.display} ${styles.dockPrice}`}>{price}</div>
        </div>
        {buy}
      </div>

      {copied && <div className={styles.toast} role="status">Tautan disalin</div>}
    </div>
  );
}