"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Scanner,
  setZXingModuleOverrides,
  type IDetectedBarcode,
  type IScannerError,
} from "@yudiel/react-qr-scanner";
import { CameraOff, CircleCheck, CircleX, LoaderCircle, ScanLine, TriangleAlert } from "lucide-react";
import { formatJam, formatTanggal, validateTicket, type HasilValidasiTiket } from "@/utils/api";

type Mode = "gunakan" | "cek";
type Phase = "idle" | "scanning" | "validating" | "result";

/** Pemindai gerbang: selalu menandai tiket terpakai begitu valid (tidak ada mode "cek saja"). */
type Tone = "success" | "warning" | "danger";
type Outcome =
  | { kind: "hasil"; hasil: HasilValidasiTiket; mode: Mode }
  | { kind: "error"; message: string; sessionProblem: boolean };

/**
 * Library pemindai memuat decoder WASM dari CDN jsDelivr secara default.
 * Supaya tetap jalan tanpa internet, file-nya disajikan dari /public (lihat langkah instalasi).
 */
const WASM_URL = "/zxing_reader.wasm";
let wasmConfigured = false;
function configureWasmOnce() {
  if (wasmConfigured) return;
  wasmConfigured = true;
  setZXingModuleOverrides({
    locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? WASM_URL : prefix + path),
  });
}

const HASIL_UI: Record<HasilValidasiTiket["hasil"], { title: string; tone: Tone }> = {
  valid: { title: "Tiket valid", tone: "success" },
  sudah_digunakan: { title: "Tiket sudah digunakan", tone: "warning" },
  bukan_hari_event: { title: "Bukan hari event", tone: "warning" },
  belum_lunas: { title: "Pesanan belum lunas", tone: "danger" },
  dibatalkan: { title: "Tiket dibatalkan", tone: "danger" },
  tidak_valid: { title: "QR tidak valid", tone: "danger" },
};

const TONE_STYLE: Record<Tone, { box: string; text: string; Icon: typeof CircleCheck }> = {
  success: { box: "border-[#A7F3D0] bg-[#ECFDF5]", text: "text-[#065F46]", Icon: CircleCheck },
  warning: { box: "border-[#FDE68A] bg-[#FFFBEB]", text: "text-[#92400E]", Icon: TriangleAlert },
  danger: { box: "border-[#FECACA] bg-[#FEF2F2]", text: "text-[#B91C1C]", Icon: CircleX },
};

function describeCameraError(error: IScannerError): string {
  switch (error.kind) {
    case "permission-denied":
      return "Izin kamera ditolak. Klik ikon kamera/gembok di address bar, izinkan kamera untuk situs ini, lalu tekan Mulai pindai lagi.";
    case "no-camera":
      return "Kamera tidak ditemukan di perangkat ini.";
    case "in-use":
      return "Kamera sedang dipakai aplikasi atau tab lain. Tutup yang lain lalu coba lagi.";
    case "insecure-context":
      return "Browser hanya mengizinkan kamera lewat HTTPS atau http://localhost.";
    case "unsupported":
      return "Browser ini tidak mendukung akses kamera. Coba Chrome, Edge, atau Firefox versi terbaru.";
    case "overconstrained":
      return "Kamera tidak cocok dengan pengaturan yang diminta. Coba perangkat atau kamera lain.";
    default:
      return `Pemindai gagal berjalan: ${error.message || "kesalahan tidak diketahui"}.`;
  }
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-[#6B7280]">{label}</dt>
      <dd className="text-right font-semibold text-[#1F2937]">{value}</dd>
    </div>
  );
}

export default function TicketScanner({ onLogout }: { onLogout: () => void }) {
  // Kamera langsung menyala saat halaman dibuka; bila izin ditolak, handleError mengembalikan ke "idle".
  const [phase, setPhase] = useState<Phase>("scanning");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // busyRef: kunci supaya satu QR tidak terkirim berulang selama validasi/hasil masih tampil.
  // runRef: penanda "giliran" agar respons lama diabaikan jika petugas sudah berhenti/lanjut.
  const busyRef = useRef(false);
  const runRef = useRef(0);
  const lastQrRef = useRef<string | null>(null);

  useEffect(() => {
    configureWasmOnce();
  }, []);

  const submit = useCallback(async (qr: string, useMode: Mode) => {
    const run = ++runRef.current;
    busyRef.current = true;
    lastQrRef.current = qr;
    setOutcome(null);
    setPhase("validating");
    try {
      const hasil = await validateTicket(qr, useMode);
      if (run !== runRef.current) return;
      setOutcome({ kind: "hasil", hasil, mode: useMode });
    } catch (err) {
      if (run !== runRef.current) return;
      const message = err instanceof Error ? err.message : "Terjadi kesalahan tak terduga.";
      // Pesan 401 dari BE selalu memuat kata "login" atau "Token".
      setOutcome({ kind: "error", message, sessionProblem: /login|token/i.test(message) });
    }
    setPhase("result");
  }, []);

  const handleScan = useCallback(
    (codes: IDetectedBarcode[]) => {
      if (busyRef.current) return;
      const qr = codes.map((c) => c.rawValue?.trim()).find(Boolean);
      if (!qr) return;
      void submit(qr, "gunakan");
    },
    [submit]
  );

  const handleError = useCallback((error: IScannerError) => {
    if (error.kind === "aborted") return;
    runRef.current += 1;
    busyRef.current = false;
    setOutcome(null);
    setCameraError(describeCameraError(error));
    setPhase("idle");
  }, []);

  const start = () => {
    runRef.current += 1;
    busyRef.current = false;
    setCameraError(null);
    setOutcome(null);
    setPhase("scanning");
  };

  const stop = () => {
    runRef.current += 1;
    busyRef.current = false;
    setOutcome(null);
    setPhase("idle");
  };

  const scanNext = () => {
    runRef.current += 1;
    busyRef.current = false;
    setOutcome(null);
    setPhase("scanning");
  };

  const cameraOn = phase !== "idle";

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-3">
      {cameraError && (
        <div role="alert" className="flex gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]">
          <CameraOff size={20} className="mt-0.5 shrink-0" />
          <p>{cameraError}</p>
        </div>
      )}

      {/* Tinggi menyesuaikan layar supaya tidak perlu scroll; hasil pindai tampil sebagai lapisan di atas kamera. */}
      <div className="relative h-[calc(100dvh-210px)] min-h-[340px] w-full overflow-hidden rounded-2xl bg-[#1F2937] lg:max-h-[620px]">
        {cameraOn ? (
          <Scanner
            onScan={handleScan}
            onError={handleError}
            formats={["qr_code"]}
            constraints={{ facingMode: "environment" }}
            paused={phase !== "scanning"}
            components={{ finder: true }}
            sound={false}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-white/80">
            <ScanLine size={44} />
            <p className="text-sm">Kamera belum aktif. Tekan “Mulai pindai” dan izinkan akses kamera di browser.</p>
          </div>
        )}
        {phase === "validating" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#1F2937]/70 text-white" role="status">
            <LoaderCircle size={36} className="animate-spin" />
            <p className="text-sm font-semibold">Memeriksa tiket…</p>
          </div>
        )}
        {phase === "result" && outcome && (
          <div aria-live="polite" className="absolute inset-0 overflow-y-auto bg-[#1F2937]/80 p-3 backdrop-blur-sm">
            <ResultCard outcome={outcome} onNext={scanNext} onLogout={onLogout} />
          </div>
        )}
      </div>

      {phase === "idle" ? (
        <button type="button" onClick={start} className="rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-bold text-white hover:bg-[#0B5E58]">
          Mulai pindai
        </button>
      ) : (
        <button type="button" onClick={stop} className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-bold text-[#1F2937] hover:bg-[#F3F4F6]">
          Hentikan pemindaian
        </button>
      )}
    </section>
  );
}

function ResultCard({
  outcome,
  onNext,
  onLogout,
}: {
  outcome: Outcome;
  onNext: () => void;
  onLogout: () => void;
}) {
  if (outcome.kind === "error") {
    const { box, text, Icon } = TONE_STYLE.danger;
    return (
      <div role="alert" className={`rounded-2xl border p-5 ${box}`}>
        <div className={`flex items-center gap-2 text-lg font-bold ${text}`}>
          <Icon size={22} /> {outcome.sessionProblem ? "Sesi login bermasalah" : "Validasi gagal"}
        </div>
        <p className="mt-2 text-sm text-[#1F2937]">{outcome.message}</p>
        <div className="mt-4 flex gap-3">
          {outcome.sessionProblem && (
            <button type="button" onClick={onLogout} className="flex-1 rounded-xl bg-[#DC2626] px-4 py-3 text-sm font-bold text-white">
              Login ulang
            </button>
          )}
          <button type="button" onClick={onNext} className="flex-1 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-bold text-[#1F2937]">
            Coba pindai lagi
          </button>
        </div>
      </div>
    );
  }

  const { hasil } = outcome;
  // Valid hanya jika server menyatakan hasil "valid" DAN success true.
  const isValid = hasil.hasil === "valid" && hasil.success === true;
  // Hasil "valid" yang tidak disertai success:true, atau kode hasil yang tak dikenal, dianggap respons tidak sesuai.
  const known = hasil.hasil === "valid" && !isValid ? undefined : HASIL_UI[hasil.hasil];
  const ui = known ?? { title: "Respons tidak sesuai", tone: "danger" as Tone };
  const { box, text, Icon } = TONE_STYLE[ui.tone];
  const data = hasil.data;

  return (
    <div className={`rounded-2xl border p-4 ${box}`}>
      <div className={`flex items-center gap-2 text-xl font-bold ${text}`}>
        <Icon size={26} /> {ui.title}
      </div>
      <p className="mt-1.5 text-sm text-[#1F2937]">{hasil.message}</p>

      {data && (
        <dl className="mt-3 space-y-1.5 border-t border-black/10 pt-4">
          {data.event && <InfoRow label="Event" value={data.event.nama_event} />}
          {data.kategori && <InfoRow label="Kategori" value={data.kategori} />}
          <InfoRow label="Tiket" value={`${data.nomor_urut} dari ${data.dari}`} />
          {data.kode_booking && <InfoRow label="Kode booking" value={data.kode_booking} />}
          {data.nama_pembeli && <InfoRow label="Pembeli" value={data.nama_pembeli} />}
          {data.digunakan_pada && (
            <InfoRow label="Digunakan pada" value={`${formatTanggal(data.digunakan_pada)} • ${formatJam(data.digunakan_pada)}`} />
          )}
        </dl>
      )}

      <div className="mt-3 flex gap-3">
        <button type="button" onClick={onNext} className="flex-1 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-bold text-[#1F2937]">
          Pindai tiket berikutnya
        </button>
      </div>
    </div>
  );
}