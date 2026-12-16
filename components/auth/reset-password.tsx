"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { resetPassword } from "@/utils/api";
import AuthShell from "./AuthShell";
import { FormAlert, PasswordField, StrengthMeter, SubmitButton } from "./fields";
import styles from "./auth.module.css";

const PERKS = [
  { icon: Lock, text: "Minimal 8 karakter" },
  { icon: ShieldCheck, text: "Campuran huruf besar, kecil, dan angka" },
  { icon: KeyRound, text: "Beda dari kata sandi sebelumnya" },
];

const CHECK_LABELS = [
  { key: "length", label: "Minimal 8 karakter" },
  { key: "uppercase", label: "1 huruf besar" },
  { key: "lowercase", label: "1 huruf kecil" },
  { key: "number", label: "1 angka" },
] as const;

function getPasswordChecks(password: string) {
  return {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
  };
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const storedEmail = sessionStorage.getItem("resetEmail");
    const storedToken = sessionStorage.getItem("resetToken");
    if (!storedEmail || !storedToken) {
      router.replace("/auth/forgot-password");
      return;
    }
    setEmail(storedEmail);
    setResetToken(storedToken);
  }, [router]);

  const checks = useMemo(() => getPasswordChecks(password), [password]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!password || !confirmPassword) {
      setError("Semua kolom wajib diisi.");
      return;
    }
    if (!Object.values(checks).every(Boolean)) {
      setError("Kata sandi belum memenuhi seluruh syarat.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    if (!email || !resetToken) return;

    try {
      setLoading(true);
      await resetPassword({ email, resetToken, password });
      sessionStorage.removeItem("resetEmail");
      sessionStorage.removeItem("resetToken");
      setSuccess(true);
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengatur ulang kata sandi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      curtainLabel="Sandi Baru"
      kicker="Pulihkan akun"
      title="Sandi Baru"
      tagline="Satu langkah lagi menuju akun kamu."
      blurb="Buat kata sandi baru yang kuat untuk menjaga keamanan akun Lok-in kamu."
      perks={PERKS}
      ticketTag="Atur ulang sandi"
    >
      {success ? (
        <div className={styles.done} role="status">
          <span className={styles.doneIcon} aria-hidden="true">
            <CheckCircle2 size={26} />
          </span>
          <h1 className={`${styles.display} ${styles.heading}`}>Kata Sandi Berhasil Diatur Ulang</h1>
          <span className={styles.bar} aria-hidden="true" />
          <p className={styles.sub}>
            Kata sandi kamu sudah diperbarui. Kamu akan diarahkan ke halaman masuk, atau langsung masuk dengan kata sandi baru.
          </p>
          <p className={styles.switch} style={{ textAlign: "left" }}>
            <Link href="/auth/login" className={styles.switchLink} style={{ marginLeft: 0 }}>
              Ke halaman masuk
            </Link>
          </p>
        </div>
      ) : (
        <>
          <h1 className={`${styles.display} ${styles.heading}`}>Buat Kata Sandi Baru</h1>
          <span className={styles.bar} aria-hidden="true" />
          <p className={styles.sub}>Kata sandi baru harus berbeda dari kata sandi yang pernah kamu gunakan sebelumnya.</p>

          {error && <FormAlert>{error}</FormAlert>}

          <form onSubmit={handleSubmit} noValidate className={styles.form}>
            <div className={styles.stack}>
              <PasswordField
                id="password"
                label="Kata Sandi Baru"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Buat kata sandi baru"
              />
              <StrengthMeter password={password} />
              <ul className={styles.checks}>
                {CHECK_LABELS.map((item) => (
                  <li key={item.key} className={styles.checkItem} data-ok={checks[item.key]}>
                    <CheckCircle2 size={13} aria-hidden="true" />
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>

            <PasswordField
              id="confirmPassword"
              label="Konfirmasi Kata Sandi"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Masukkan ulang kata sandi baru"
            />

            <SubmitButton loading={loading} loadingText="Menyimpan...">
              Atur Ulang Kata Sandi
            </SubmitButton>
          </form>
        </>
      )}
    </AuthShell>
  );
}
