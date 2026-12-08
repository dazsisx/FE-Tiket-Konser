"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Silkscreen } from "next/font/google";
import { getImageUrl, type EventItem } from "@/utils/api";
import { kotaOf } from "@/utils/kota";
import styles from "./promo-tiket.module.css";

const pixel = Silkscreen({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-pixel", display: "swap" });

/** Rentang "minggu ini" = 7 hari ke depan dari sekarang */
const HARI = 7;
/** Petak poster di layar arcade: 1 baris (3 petak) untuk <= 3 event, 2 baris (6 petak) kalau lebih */
const BARIS_1 = 3;
const BARIS_2 = 6;
/** Jeda perpindahan kursor pilihan (ms) */
const JEDA_KURSOR = 1400;
const TICKER = "AMANKAN TIKETMU SEBELUM KEHABISAN  //  ";

type Props = { events: EventItem[]; href: string };

/** Event + tanggal yang sudah di-parse (lihat parseTanggal) */
type Waktu = { e: EventItem; tgl: Date; hanyaTgl: boolean };

/* ---------- data statis dekorasi (piksel) ---------- */

// [x, lebar, tinggi] gedung latar, satuan viewBox 300 x 80
const GEDUNG: Array<[number, number, number]> = [
  [0, 18, 38], [18, 12, 24], [30, 20, 52], [50, 14, 30], [64, 18, 44], [82, 12, 22],
  [206, 14, 28], [220, 20, 46], [240, 12, 30], [252, 18, 56], [270, 14, 34], [284, 16, 48],
];
// jendela gedung yang berkedip: [x, y, delay]
const JENDELA: Array<[number, number, number]> = [
  [34, 34, 0], [40, 46, 1.1], [68, 44, 0.5], [72, 56, 1.7], [224, 40, 0.8], [230, 52, 0.2],
  [256, 30, 1.4], [262, 46, 0.6], [288, 44, 1.9], [24, 52, 1.3], [276, 56, 0.9],
];
// kilau latar: [x, y, delay] dalam satuan poster 300 x 470
const BINTANG: Array<[number, number, number]> = [
  [22, 46, 0], [270, 40, 0.7], [14, 140, 1.3], [284, 204, 0.3], [10, 300, 1.8],
];
// awan piksel: [x, y, lebar] per baris
const AWAN: Array<[number, number, number]> = [[8, 0, 16], [4, 4, 32], [0, 8, 44], [4, 12, 36]];

function PixelHeart() {
  const r: Array<[number, number, number]> = [
    [1, 0, 2], [4, 0, 2],
    [0, 1, 7], [0, 2, 7],
    [1, 3, 5], [2, 4, 3], [3, 5, 1],
  ];
  return (
    <svg viewBox="0 0 7 6" shapeRendering="crispEdges" aria-hidden="true">
      {r.map(([x, y, w], i) => (
        <rect key={i} x={x} y={y} width={w} height={1} fill="#F5A000" />
      ))}
      <rect x={1} y={1} width={1} height={1} fill="#F8F5EF" />
    </svg>
  );
}

function PixelSmile() {
  return (
    <svg viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M2 0h4v1h1v1h1v4h-1v1h-1v1H2V7H1V6H0V2h1V1h1z" fill="#FFC02E" />
      <path d="M2 1h4v1H2z" fill="#F8F5EF" />
      <rect x={2} y={3} width={1} height={1} fill="#172333" />
      <rect x={5} y={3} width={1} height={1} fill="#172333" />
      <path d="M2 5h1v1h2V5h1v1H5v1H3V6H2z" fill="#172333" />
    </svg>
  );
}

/** Dua segitiga piksel (pengganti karakter ◂◂ yang tidak ada di font pixel) */
function Chev({ right }: { right?: boolean }) {
  return (
    <svg
      className={`${styles.chev} ${right ? styles.chevR : ""}`}
      viewBox="0 0 10 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M0 4 4 0v8zM5 4 9 0v8z" fill="currentColor" />
    </svg>
  );
}

function Awan({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 44 16" shapeRendering="crispEdges" aria-hidden="true">
      {AWAN.map(([x, y, w], i) => (
        <rect key={i} x={x} y={y} width={w} height={4} fill="currentColor" />
      ))}
    </svg>
  );
}

function Joystick({ side }: { side: "l" | "r" }) {
  return (
    <span className={styles.joy} data-side={side}>
      <span className={styles.joyBase} />
      <span className={styles.joyStick}>
        <span className={styles.joyBall} />
      </span>
    </span>
  );
}

/* ---------- hook kecil ---------- */

const Q_GERAK = "(prefers-reduced-motion: reduce)";
function subscribeGerak(cb: () => void) {
  const m = window.matchMedia(Q_GERAK);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
const snapshotGerak = () => window.matchMedia(Q_GERAK).matches;
const snapshotGerakServer = () => false;

/** true kalau pengguna meminta gerakan dikurangi (ikut berubah kalau pengaturannya diganti). */
function useKurangiGerak() {
  return useSyncExternalStore(subscribeGerak, snapshotGerak, snapshotGerakServer);
}

/**
 * Angka yang naik dari 0 ke `value`.
 * Teksnya ditulis langsung ke DOM lewat ref, jadi tidak ada setState per frame
 * dan seluruh arcade tidak ikut dirender ulang.
 */
function CountUp({ value, diam }: { value: number; diam: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (diam || value === 0) {
      el.textContent = String(value);
      return;
    }
    el.textContent = "0";
    let raf = 0;
    const mulai = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - mulai) / 900);
      el.textContent = String(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, diam]);
  return <span ref={ref} />;
}

function inisial(nama: string) {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();
}

function unik(daftar: Array<string | null | undefined>, maks: number) {
  const hasil: string[] = [];
  for (const d of daftar) {
    const v = d?.trim();
    if (v && !hasil.some((h) => h.toLowerCase() === v.toLowerCase())) hasil.push(v);
    if (hasil.length >= maks) break;
  }
  return hasil;
}

/* ---------- tanggal ---------- */

const RE_TGL = /^\d{4}-\d{2}-\d{2}$/;
const RE_TGL_JAM_LOKAL = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

/**
 * - "YYYY-MM-DD"            -> tanggal kalender, dibuat di zona waktu LOKAL (bukan UTC),
 *                              jadi 2026-12-10 selalu tampil sebagai tanggal 10 di mana pun.
 * - "YYYY-MM-DD HH:mm[:ss]" -> waktu lokal (spasi diganti "T" supaya konsisten di semua browser).
 * - ISO lengkap (ada Z/offset) -> instan waktu absolut, dibiarkan seperti biasa.
 */
function parseTanggal(s: string): { tgl: Date; hanyaTgl: boolean } {
  const v = (s ?? "").trim();
  if (RE_TGL.test(v)) {
    const [y, m, d] = v.split("-").map(Number);
    return { tgl: new Date(y, m - 1, d), hanyaTgl: true };
  }
  return { tgl: new Date(RE_TGL_JAM_LOKAL.test(v) ? v.replace(" ", "T") : v), hanyaTgl: false };
}

/** Awal hari (00:00 lokal) dari sebuah timestamp */
function awalHari(ms: number) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Geser n hari kalender (aman terhadap perubahan DST) */
function tambahHari(ms: number, n: number) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
}

/** true kalau elemen fokus karena keyboard (bukan klik mouse/sentuh) */
function fokusKeyboard(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false;
  try {
    return el.matches(":focus-visible");
  } catch {
    return true; // browser lama: anggap keyboard, lebih aman untuk aksesibilitas
  }
}

function PromoTiket({ events, href }: Props) {
  const diam = useKurangiGerak();

  // "sekarang" baru diisi setelah mount supaya render server dan browser tidak berbeda
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setNow(Date.now()), 0);
    return () => clearTimeout(id);
  }, []);

  // Pergantian hari: satu timer saja, dijadwalkan ke tengah malam berikutnya.
  // Saat tab kembali terlihat (mis. laptop baru bangun dari sleep) hari dicek ulang.
  const hariIni = now === null ? null : awalHari(now);
  useEffect(() => {
    if (hariIni === null) return;
    let id: ReturnType<typeof setTimeout>;
    const jadwal = () => {
      id = setTimeout(cek, Math.max(tambahHari(hariIni, 1) - Date.now(), 0) + 500);
    };
    const cek = () => {
      const s = Date.now();
      if (awalHari(s) !== hariIni) setNow(s);
      else jadwal(); // timer terpicu sedikit lebih awal -> jadwalkan lagi
    };
    const saatTerlihat = () => {
      if (document.hidden) return;
      clearTimeout(id); // jangan sampai ada dua timer sekaligus
      cek();
    };
    jadwal();
    document.addEventListener("visibilitychange", saatTerlihat);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", saatTerlihat);
    };
  }, [hariIni]);

  const pekan = useMemo<Waktu[] | null>(() => {
    if (now === null) return null;
    const awal = awalHari(now);
    const batasJam = now + HARI * 86_400_000;
    const batasTgl = tambahHari(awal, HARI);
    return events
      .map((e) => ({ e, ...parseTanggal(e.tanggal) }))
      .filter(({ tgl, hanyaTgl }) => {
        const t = tgl.getTime();
        if (Number.isNaN(t)) return false;
        // tanggal tanpa jam: dihitung per hari kalender (hari ini ikut masuk)
        return hanyaTgl ? t >= awal && t <= batasTgl : t >= now && t <= batasJam;
      })
      .sort((a, b) => a.tgl.getTime() - b.tgl.getTime());
  }, [events, now]);

  const jumlah = pekan ? pekan.length : null;
  const ada = jumlah !== null && jumlah > 0;

  // petak poster: kalau lebih dari kapasitas, petak terakhir jadi "+N lagi"
  const petak = ada && jumlah! > BARIS_1 ? BARIS_2 : BARIS_1;
  const lebih = ada && jumlah! > petak;
  const tampil = pekan ? pekan.slice(0, lebih ? petak - 1 : petak) : [];
  const sisa = ada ? jumlah! - tampil.length : 0;
  const kosong = Math.max(0, petak - tampil.length - (lebih ? 1 : 0));
  const n = tampil.length;

  /* ---------- kursor pilihan + joystick + tombol ----------
     Semua dikendalikan lewat atribut data-* di DOM (bukan state React) supaya
     perpindahan kursor tiap 1,4 detik tidak merender ulang komponen. */
  const rootRef = useRef<HTMLElement>(null);
  const tilesRef = useRef<HTMLUListElement>(null);
  const aktifRef = useRef(0);
  const hoverRef = useRef(false); // mouse sedang di atas area poster
  const fokusRef = useRef(false); // fokus keyboard sedang di dalam area poster
  const terlihatRef = useRef(true);

  const pilih = useCallback((i: number, bunyi = true) => {
    const root = rootRef.current;
    const ul = tilesRef.current;
    if (!root || !ul) return;
    aktifRef.current = i;
    ul.querySelectorAll<HTMLElement>("[data-tile]").forEach((el, k) => {
      el.dataset.on = String(k === i);
    });
    root.dataset.col = String(i % 3);
    root.dataset.row = String(Math.floor(i / 3));
    // ganti nilai ini = animasi "tombol ditekan" berganti nama = animasi mulai lagi
    if (bunyi) root.dataset.tick = root.dataset.tick === "1" ? "0" : "1";
  }, []);

  // data berubah (mis. filter kota) -> kursor kembali ke poster pertama
  useEffect(() => {
    pilih(0, false);
    // elemen yang sedang fokus bisa hilang tanpa memicu blur -> sinkronkan ulang status fokus
    const aktif = document.activeElement;
    fokusRef.current = !!tilesRef.current?.contains(aktif) && fokusKeyboard(aktif);
    if (!tilesRef.current?.matches(":hover")) hoverRef.current = false;
  }, [n, pilih]);

  // kursor berpindah sendiri; berhenti saat di-hover/fokus keyboard, tab tersembunyi, atau di luar layar
  useEffect(() => {
    if (n < 2 || diam) return;
    const id = setInterval(() => {
      if (hoverRef.current || fokusRef.current || document.hidden || !terlihatRef.current) return;
      pilih((aktifRef.current + 1) % n);
    }, JEDA_KURSOR);
    return () => clearInterval(id);
  }, [n, diam, pilih]);

  // jeda semua animasi CSS saat kartu di luar layar atau tab tidak aktif
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sinkron = () => {
      root.dataset.live = String(terlihatRef.current && !document.hidden);
    };
    const io = new IntersectionObserver(([entry]) => {
      terlihatRef.current = entry.isIntersecting;
      sinkron();
    });
    io.observe(root);
    document.addEventListener("visibilitychange", sinkron);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sinkron);
    };
  }, []);

  // perangkat low-end / hemat data -> CSS mematikan animasi dekoratif (data-lite="true")
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const rendah =
      (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) ||
      (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2) ||
      nav.connection?.saveData === true;
    root.dataset.lite = String(rendah);
  }, []);

  /* ---------- data tampilan ---------- */
  const berikut = pekan?.[0];
  const tglBerikut = berikut?.tgl ?? null;
  const hari = tglBerikut?.toLocaleDateString("id-ID", { weekday: "short" }).replace(".", "").toUpperCase();
  const tglAngka = tglBerikut?.getDate();
  const bulan = tglBerikut?.toLocaleDateString("id-ID", { month: "short" }).replace(".", "").toUpperCase();
  // tanggal tanpa jam tidak menampilkan jam (supaya tidak muncul "00.00" yang menyesatkan)
  const jam =
    tglBerikut && berikut && !berikut.hanyaTgl
      ? tglBerikut.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      : null;
  const kotaBerikut = berikut ? kotaOf(berikut.e) : null;

  // chip kategori & kota diambil dari event minggu ini (atau semua event kalau pekan ini kosong)
  const sumber = ada ? pekan!.map((p) => p.e) : events;
  const kategori = unik(sumber.map((e) => e.kategori_event), 1);
  const kota = unik(sumber.map((e) => kotaOf(e)), 1);

  const popupIsi = (
    <>
      <div className={styles.popBar}>
        <span>NEXT UP</span>
        <i /> <i /> <i />
      </div>
      <div className={styles.popBody}>
        <strong>{berikut ? berikut.e.nama_event : "SEGERA HADIR"}</strong>
        <span>
          {berikut
            ? `${hari} ${jam ?? `${tglAngka} ${bulan}`}${kotaBerikut ? ` · ${kotaBerikut}` : ""}`
            : "Pantau terus"}
        </span>
      </div>
    </>
  );

  return (
    <section
      ref={rootRef}
      className={`${pixel.variable} ${styles.promo}`}
      aria-label="Event minggu ini"
      data-live="true"
      data-col="0"
      data-row="0"
      data-tick="0"
      data-solo={n < 2}
    >
      <div className={styles.stage}>
        {/* ===== latar: langit grid, awan, speaker, gedung ===== */}
        <div className={styles.ceiling} aria-hidden="true">
          <i />
        </div>
        <div className={styles.floor} aria-hidden="true">
          <i />
        </div>
        <Awan className={`${styles.cloud} ${styles.cloudA}`} />
        <Awan className={`${styles.cloud} ${styles.cloudB}`} />
        <span className={`${styles.speaker} ${styles.spL}`} aria-hidden="true" />
        <span className={`${styles.speaker} ${styles.spR}`} aria-hidden="true" />
        <svg className={styles.city} viewBox="0 0 300 80" preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden="true">
          {GEDUNG.map(([x, w, h], i) => (
            <rect key={i} x={x} y={80 - h} width={w} height={h} fill="#6B4000" />
          ))}
          {JENDELA.map(([x, y, d], i) => (
            <rect key={i} className={styles.win} x={x} y={y} width={3} height={3} fill="#FFC02E" style={{ "--w": `${d}s` } as CSSProperties} />
          ))}
        </svg>
        {BINTANG.map(([x, y, d], i) => (
          <span
            key={i}
            className={styles.star}
            aria-hidden="true"
            style={{ left: `${(x / 300) * 100}%`, top: `${(y / 470) * 100}%`, "--s": `${d}s` } as CSSProperties}
          />
        ))}

        {/* ===== presented by ===== */}
        <div className={styles.presented} aria-hidden="true">
          <span>PRESENTED BY</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-lok-in-light.svg" alt="" />
        </div>
        <div className={`${styles.bubble} ${styles.bubbleRock}`} aria-hidden="true">
          <span>🤘</span>
          <span>🤘</span>
          <span>🤘</span>
        </div>
        {berikut ? (
          // duplikat pintasan mouse ke event terdekat; pembaca layar & keyboard memakai petak poster
          <Link href={`/events/${berikut.e.id}`} className={`${styles.popup} ${styles.popupLink}`} tabIndex={-1} aria-hidden="true">
            {popupIsi}
          </Link>
        ) : (
          <div className={styles.popup} aria-hidden="true">
            {popupIsi}
          </div>
        )}

        {/* ===== mesin arcade ===== */}
        <div className={styles.cab} data-soon={!ada}>
          <div className={styles.marquee}>
            <div className={styles.marqueeIn}>
              <i className={styles.glow} aria-hidden="true" />
              <i className={`${styles.bulbs} ${styles.bulbsTop}`} aria-hidden="true" />
              <i className={`${styles.bulbs} ${styles.bulbsBot}`} aria-hidden="true" />
              <i className={styles.sheen} aria-hidden="true" />
              <i className={`${styles.spark} ${styles.sparkL}`} aria-hidden="true" />
              <i className={`${styles.spark} ${styles.sparkR}`} aria-hidden="true" />
              <h2 className={styles.title}>
                {ada ? (
                  <>
                    {/* pembaca layar membaca kalimat utuh, bukan angka yang sedang naik */}
                    <span className={styles.sr}>{jumlah} event minggu ini</span>
                    <span aria-hidden="true">
                      <span className={styles.num}>
                        <CountUp value={jumlah!} diam={diam} />
                      </span>{" "}
                      Event
                      <br />
                      minggu ini
                    </span>
                  </>
                ) : jumlah === null ? (
                  <>
                    <span className={styles.sr}>Event minggu ini</span>
                    <span aria-hidden="true">
                      <span className={`${styles.num} ${styles.loading}`}>?</span> Event
                      <br />
                      minggu ini
                    </span>
                  </>
                ) : (
                  <>
                    Event seru
                    <br />
                    segera hadir
                  </>
                )}
              </h2>
            </div>
          </div>

          <div className={styles.bezel}>
            <div className={styles.screen}>
              <div className={styles.head} aria-hidden="true">
                <span className={styles.diamond} />
                <span className={styles.cursor}>7 HARI KE DEPAN</span>
                <span className={styles.diamond} />
              </div>
              <div className={styles.ready} aria-hidden="true">
                <span className={styles.readyHeart}>
                  <PixelHeart />
                </span>
                <span className={styles.readyPill}>{ada ? "SIAP BERBURU TIKET?" : "INSERT COIN"}</span>
              </div>

              {/* Autoplay dijeda selama mouse di atas ATAU fokus keyboard di dalam area ini.
                  onFocus/onBlur bergelembung dari semua link (termasuk "+N lagi"); autoplay baru
                  llanjut kalau fokus benar-benar keluar dari <ul> (relatedTarget di luar). */}
              <ul
                ref={tilesRef}
                className={styles.tiles}
                onMouseLeave={() => {
                  hoverRef.current = false;
                }}
                onFocus={(ev) => {
                  fokusRef.current = fokusKeyboard(ev.target);
                }}
                onBlur={(ev) => {
                  if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) fokusRef.current = false;
                }}
              >
                {tampil.map(({ e, tgl, hanyaTgl }, i) => {
                  const url = getImageUrl(e.poster);
                  const tglPanjang = tgl.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
                  const tglJam = hanyaTgl
                    ? tglPanjang
                    : `${tglPanjang}, ${tgl.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`;
                  return (
                    <li key={e.id} style={{ "--i": i } as CSSProperties}>
                      <Link
                        href={`/events/${e.id}`}
                        className={styles.tile}
                        data-tile
                        data-on={i === 0}
                        title={e.nama_event}
                        onMouseEnter={() => {
                          hoverRef.current = true;
                          pilih(i);
                        }}
                        onFocus={() => pilih(i)}
                      >
                        <span className={styles.poster}>
                          {url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={url} alt={`Poster ${e.nama_event}`} loading="lazy" decoding="async" />
                          ) : (
                            <b aria-hidden="true">{inisial(e.nama_event)}</b>
                          )}
                          <span className={styles.day} aria-hidden="true">
                            {tgl.getDate()}
                          </span>
                        </span>
                        <span className={styles.name} aria-hidden="true">
                          {e.nama_event}
                        </span>
                        <span className={styles.sr}>
                          {url ? "" : `${e.nama_event}, `}
                          {tglJam}
                        </span>
                      </Link>
                    </li>
                  );
                })}
                {lebih && (
                  <li style={{ "--i": tampil.length } as CSSProperties}>
                    <Link href={href} className={`${styles.tile} ${styles.more}`}>
                      <span className={styles.poster} aria-hidden="true">
                        <b>+{sisa}</b>
                      </span>
                      <span className={styles.name} aria-hidden="true">
                        LAGI
                      </span>
                      <span className={styles.sr}>Lihat {sisa} event lainnya</span>
                    </Link>
                  </li>
                )}
                {Array.from({ length: kosong }, (_, i) => (
                  <li key={`k${i}`} style={{ "--i": tampil.length + i } as CSSProperties} aria-hidden="true">
                    <span className={`${styles.tile} ${styles.empty}`}>
                      <span className={styles.poster}>
                        <b>?</b>
                      </span>
                      <span className={styles.name}>{ada ? "-" : "SOON"}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <div className={styles.ctaRow}>
                <Chev />
                <Link href={href} className={styles.cta}>
                  <span className={styles.ctaText}>Lihat semua event</span>
                  <ArrowRight className={styles.ctaIcon} size={11} strokeWidth={3} aria-hidden="true" />
                </Link>
                <Chev right />
              </div>

              <i className={styles.roll} aria-hidden="true" />
            </div>
          </div>

          {/* panel kontrol: joystick & tombol ikut bergerak saat poster dipilih */}
          <div className={styles.panel} aria-hidden="true">
            <Joystick side="l" />
            <span className={styles.btns}>
              <i /> <i /> <i />
            </span>
            <span className={styles.slot}>
              <span className={styles.ticket}>
                <b>ADMIT</b>
                <em>LOK-IN</em>
              </span>
              <span className={styles.slotMouth} />
            </span>
            <span className={`${styles.btns} ${styles.btnsR}`}>
              <i /> <i /> <i />
            </span>
            <Joystick side="r" />
          </div>

          {/* papan info bawah: pengganti daftar sponsor */}
          <div className={styles.base}>
            {(kategori.length > 0 || kota.length > 0) && (
              <div className={styles.cols}>
                {kategori.length > 0 && (
                  <div className={styles.col}>
                    <span className={styles.label}>KATEGORI</span>
                    <span className={styles.chips}>
                      {kategori.map((k) => (
                        <em key={k}>{k}</em>
                      ))}
                    </span>
                  </div>
                )}
                {kategori.length > 0 && kota.length > 0 && <i className={styles.vr} aria-hidden="true" />}
                {kota.length > 0 && (
                  <div className={styles.col}>
                    <span className={styles.label}>KOTA</span>
                    <span className={styles.chips}>
                      {kota.map((k) => (
                        <em key={k}>{k}</em>
                      ))}
                    </span>
                  </div>
                )}
              </div>
            )}
            <div className={styles.ticker} aria-hidden="true">
              <span>{TICKER.repeat(4)}</span>
              <span>{TICKER.repeat(4)}</span>
            </div>
          </div>
        </div>

        {/* ===== gelembung & stiker yang melayang ===== */}
        <div className={`${styles.bubble} ${styles.bubbleRec}`} aria-hidden="true">
          <i className={styles.dotRec} />
          <span className={styles.wave}>
            {Array.from({ length: 6 }, (_, i) => (
              <b key={i} style={{ "--b": i } as CSSProperties} />
            ))}
          </span>
        </div>
        <div className={`${styles.bubble} ${styles.bubblePlay}`} aria-hidden="true">
          <i className={styles.tri} />
          <span className={styles.wave}>
            {Array.from({ length: 6 }, (_, i) => (
              <b key={i} style={{ "--b": i + 3 } as CSSProperties} />
            ))}
          </span>
        </div>
        <div className={`${styles.bubble} ${styles.bubbleDate}`} aria-hidden="true">
          <strong>{ada ? tglAngka : "?"}</strong>
          <span>{ada ? bulan : "SOON"}</span>
        </div>
        <span className={`${styles.sticker} ${styles.stHeart}`} aria-hidden="true">
          <PixelHeart />
        </span>
        <span className={`${styles.sticker} ${styles.stSmile}`} aria-hidden="true">
          <PixelSmile />
        </span>
        <span className={`${styles.sticker} ${styles.stSmile2}`} aria-hidden="true">
          <PixelSmile />
        </span>

        <i className={`${styles.check} ${styles.checkL}`} aria-hidden="true" />
        <i className={`${styles.check} ${styles.checkR}`} aria-hidden="true" />
      </div>
    </section>
  );
}

/** Render ulang hanya kalau isi event yang dipakai komponen ini benar-benar berubah
 *  (induk membuat array `filtered` baru di setiap render). */
function samaProps(a: Props, b: Props) {
  if (a.href !== b.href || a.events.length !== b.events.length) return false;
  return a.events.every((e, i) => {
    const f = b.events[i];
    return (
      e === f ||
      (e.id === f.id &&
        e.tanggal === f.tanggal &&
        e.nama_event === f.nama_event &&
        e.poster === f.poster &&
        e.kategori_event === f.kategori_event &&
        e.kota === f.kota &&
        e.lokasi === f.lokasi)
    );
  });
}

export default memo(PromoTiket, samaProps);