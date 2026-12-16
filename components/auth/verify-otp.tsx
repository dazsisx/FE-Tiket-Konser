"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { verifyResetOtp, resendResetOtp } from "@/utils/api";
import AuthShell from "./AuthShell";
import { FormAlert, SubmitButton } from "./fields";
import styles from "./auth.module.css";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60; // detik

const PERKS = [
  { icon: Mail, text: "Kode dikirim ke email kamu" },
  { icon: ShieldCheck, text: "Berlaku singkat demi keamanan" },
  { icon: KeyRound, text: "Lanjut buat kata sandi baru" },
];

export default function VerifyOtpPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const storedEmail = sessionStorage.getItem("resetEmail");
    if (!storedEmail) {
      router.replace("/auth/forgot-password");
      return;
    }
    setEmail(storedEmail);
  }, [router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const focusInput = (index: number) => {
    inputsRef.current[index]?.focus();
  };

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean[clean.length - 1];
      return next;
    });
    if (index < OTP_LENGTH - 1) focusInput(index + 1);
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      focusInput(index - 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((d, i) => (next[i] = d));
    setDigits(next);
    focusInput(Math.min(pasted.length, OTP_LENGTH - 1));
  };

  const code = digits.join("");

  const handleVerify = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      setError(null);

      if (code.length !== OTP_LENGTH) {
        setError("Masukkan 6 digit kode OTP.");
        return;
      }
      if (!email) return;

      try {
        setLoading(true);
        const res = await verifyResetOtp({ email, otp: code });
        // Simpan reset token sementara untuk halaman reset password
        if (res?.resetToken) {
          sessionStorage.setItem("resetToken", res.resetToken);
        }
        router.push("/auth/reset-password");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Kode OTP tidak valid atau kedaluwarsa.");
      } finally {
        setLoading(false);
      }
    },
    [code, email, router]
  );

  const handleResend = async () => {
    if (!email || cooldown > 0) return;
    setError(null);
    try {
      setResending(true);
      await resendResetOtp({ email });
      setCooldown(RESEND_COOLDOWN);
      setDigits(Array(OTP_LENGTH).fill(""));
      focusInput(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim ulang kode OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      curtainLabel="Verifikasi"
      kicker="Pulihkan akun"
      title="Verifikasi Email"
      tagline="Hampir selesai, tinggal satu langkah lagi."
      blurb="Verifikasi email kamu untuk melanjutkan proses pengaturan ulang kata sandi."
      perks={PERKS}
      ticketTag="Kode OTP"
    >
      <h1 className={`${styles.display} ${styles.heading}`}>Verifikasi Email Kamu</h1>
      <span className={styles.bar} aria-hidden="true" />
      <p className={styles.sub}>
        Masukkan 6 digit kode verifikasi yang kami kirim ke <span className={styles.mailTo}>{email ?? "email kamu"}</span>.
      </p>

      {error && <FormAlert>{error}</FormAlert>}

      <form onSubmit={handleVerify} className={styles.form}>
        <div className={styles.otp} role="group" aria-label="Kode verifikasi 6 digit">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputsRef.current[i] = el;
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={d}
              data-filled={d !== ""}
              aria-label={`Digit ${i + 1}`}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              className={styles.otpBox}
            />
          ))}
        </div>

        <SubmitButton loading={loading} loadingText="Memverifikasi...">
          Verifikasi Kode
        </SubmitButton>
      </form>

      <p className={styles.resend}>
        {cooldown > 0 ? (
          <>
            Kirim ulang kode dalam <b>{cooldown}s</b>
          </>
        ) : (
          <button type="button" onClick={handleResend} disabled={resending} className={styles.resendBtn}>
            {resending ? "Mengirim ulang..." : "Kirim Ulang Kode OTP"}
          </button>
        )}
      </p>

      <p className={styles.switch}>
        Salah email?
        <Link href="/auth/forgot-password" className={styles.switchLink}>
          Ganti
        </Link>
      </p>
    </AuthShell>
  );
}
