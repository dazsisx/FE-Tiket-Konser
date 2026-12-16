"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/utils/api";

type KategoriEvent = {
  slug: string;
  label: string;
  kelompok: string;
  ikon: string;
  tagline: string;
  deskripsi: string;
  jumlah_acara: number;
};

type KelompokEvent = {
  key: string;
  label: string;
};

export default function CategoriesPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();
  const [categories, setCategories] = useState<KategoriEvent[]>([]);
  const [kelompok, setKelompok] = useState<KelompokEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/admin/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/");
      return;
    }

    loadCategories();
  }, [authLoading, router, user]);

  async function loadCategories() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/event/kategori`);
      
      if (!res.ok) {
        throw new Error("Gagal memuat kategori");
      }

      const json = await res.json();
      
      if (!json.success) {
        throw new Error(json.message || "Gagal memuat kategori");
      }

      setCategories(json.data || []);
      setKelompok(json.kelompok || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat kategori");
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || !user || user.role !== "admin") {
    return <main className="min-h-screen bg-[#F7FAF8]" />;
  }

  return (
    <AdminShell active="dashboard" userName={user.nama} onLogout={logout}>
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">MASTER DATA</p>
        <h2 className="mt-1 text-3xl font-bold tracking-tight">Kategori Acara</h2>
        <p className="mt-2 text-sm text-[#6B7280]">
          Daftar kategori event yang tersedia di platform. Kategori dikelola di <code className="rounded bg-[#F3F4F6] px-2 py-0.5 text-xs">be/utils/kategoriEvent.js</code>
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-white" />
          ))}
        </div>
      ) : categories.length > 0 ? (
        <div className="space-y-6">
          {kelompok.map((group) => {
            const groupCategories = categories.filter((c) => c.kelompok === group.key);
            if (groupCategories.length === 0) return null;

            return (
              <div key={group.key}>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#6B7280]">
                  {group.label}
                </h3>
                <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                  <table className="w-full">
                    <thead className="bg-[#F9FAFB] text-left text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                      <tr>
                        <th className="px-6 py-3">Kategori</th>
                        <th className="px-6 py-3">Slug</th>
                        <th className="px-6 py-3">Tagline</th>
                        <th className="px-6 py-3">Deskripsi</th>
                        <th className="px-6 py-3 text-center">Jumlah Event</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {groupCategories.map((category) => (
                        <tr key={category.slug} className="hover:bg-[#F9FAFB]">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-[#111827]">{category.label}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#6B7280]">
                            <code className="rounded bg-[#F3F4F6] px-2 py-1 text-xs">{category.slug}</code>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#6B7280]">{category.tagline}</td>
                          <td className="px-6 py-4 text-sm text-[#6B7280]">{category.deskripsi}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-xs font-semibold text-[#065F46]">
                              {category.jumlah_acara}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#C9D2CD] bg-white px-5 py-12 text-center">
          <p className="font-semibold">Belum ada kategori</p>
          <p className="mt-1 text-sm text-[#6B7280]">Backend belum mengembalikan data kategori.</p>
        </div>
      )}
    </AdminShell>
  );
}
