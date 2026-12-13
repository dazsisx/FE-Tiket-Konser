# 🎛️ Panduan Admin Online - Lok-in

Panduan lengkap untuk administrator dalam mengelola platform Lok-in secara online.

---

## 📋 Daftar Isi

1. [Akses Admin Dashboard](#akses-admin-dashboard)
2. [Navigasi Sidebar](#navigasi-sidebar)
3. [Halaman Ringkasan](#halaman-ringkasan)
4. [Kelola Artis](#kelola-artis)
5. [Kelola Acara & Tiket](#kelola-acara--tiket)
6. [Kelola Pesanan](#kelola-pesanan)
7. [Pindai Tiket](#pindai-tiket)
8. [Laporan Penjualan](#laporan-penjualan)
9. [Laporan Loket](#laporan-loket)
10. [Shift Kasir](#shift-kasir)
11. [Akun & Petugas](#akun--petugas)
12. [Log Aktivitas](#log-aktivitas)
13. [Tips & Best Practices](#tips--best-practices)

---

## 🔐 Akses Admin Dashboard

### Login Admin

**URL:** `https://lokin.id/admin/login`

**Langkah-langkah:**
1. Buka halaman login admin
2. Masukkan **Email** dan **Password** admin
3. Klik **"Masuk"**
4. Jika berhasil, akan diarahkan ke Dashboard

**Catatan:**
- Hanya akun dengan role `admin` yang bisa akses
- Jika lupa password, hubungi admin utama untuk reset

---

## 🧭 Navigasi Sidebar

Sidebar berada di sisi kiri dashboard dan konsisten di semua halaman.

### Menu Utama

| Menu | Icon | Fungsi | URL |
|------|------|--------|-----|
| **Ringkasan** | 📊 | Dashboard utama dengan statistik | `/admin` |
| **Artis** | 🎵 | Kelola data artis/performer | `/admin/artists` |
| **Acara & Tiket** | 📅 | Kelola event dan kategori tiket | `/admin/events` |
| **Pesanan** | 📋 | Verifikasi dan kelola pesanan | `/admin/orders` |
| **Pindai Tiket** | 🎫 | Scan QR Code tiket di venue | `/admin/scan` |
| **Laporan Penjualan** | 📈 | Laporan penjualan online | `/admin/laporan` |
| **Laporan Loket** | 📄 | Laporan penjualan offline | `/admin/loket/laporan` |
| **Shift Kasir** | 💰 | Kelola shift kasir offline | `/admin/loket/shift` |
| **Akun & Petugas** | 👥 | Kelola admin dan petugas | `/admin/accounts` |
| **Log Aktivitas** | 📝 | Riwayat aktivitas admin | `/admin/audit` |

### Status Sidebar

- **Menu aktif:** Latar belakang hijau `#0F766E`, teks putih
- **Menu tidak aktif:** Teks abu-abu, hover menjadi hijau muda
- **Responsif:** Di mobile, sidebar bisa dibuka/tutup dengan tombol menu

---

## 📊 Halaman Ringkasan

**URL:** `/admin`

### Tampilan Utama

Dashboard memberikan overview operasional harian:

#### 1. **Statistik Utama (Cards)**

```
┌─────────────────────────┐  ┌─────────────────────────┐
│ Pendapatan Lunas        │  │ Tiket Terjual           │
│ Rp 15.000.000          │  │ 234 tiket               │
│ 42 pesanan berhasil     │  │ Dari transaksi lunas    │
└─────────────────────────┘  └─────────────────────────┘

┌─────────────────────────┐  ┌─────────────────────────┐
│ Acara Aktif             │  │ Perlu Diverifikasi      │
│ 8 acara                 │  │ 5 pesanan               │
│ 15 total acara          │  │ Menunggu review         │
└─────────────────────────┘  └─────────────────────────┘
```

**Penjelasan:**
- **Pendapatan Lunas:** Total revenue dari pesanan berstatus `lunas`
- **Tiket Terjual:** Jumlah tiket yang sudah terjual
- **Acara Aktif:** Event dengan status `aktif` (penjualan dibuka)
- **Perlu Diverifikasi:** Pesanan `pending` yang perlu dicek admin

#### 2. **Alert Refund Tertunda**

Jika ada refund yang belum selesai, akan muncul notifikasi kuning:

```
⚠️ 3 refund belum selesai.
   Pesanan sudah dibatalkan tetapi dana pembeli belum terkonfirmasi kembali.
   [Tindak lanjuti di Pesanan →]
```

**Aksi:** Klik link untuk langsung ke halaman Pesanan

#### 3. **Acara Terdekat**

Daftar event dengan jadwal paling dekat:

```
┌─────────────────────────────────────────────────┐
│ [Poster] KONSER SHEILA ON 7                    │
│          Jakarta, GBK · Penjualan buka  [aktif]│
├─────────────────────────────────────────────────┤
│ [Poster] FESTIVAL JAZZ GUNUNG                   │
│          Bromo · Penjualan tutup      [ditutup]│
└─────────────────────────────────────────────────┘
```

#### 4. **Menunggu Verifikasi**

Pesanan terbaru yang perlu dicek:

```
┌─────────────────────────────────────────────┐
│ Ahmad Fauzi               Rp 500.000        │
│ KONSER SHEILA ON 7 · 2 tiket               │
├─────────────────────────────────────────────┤
│ Siti Nurhaliza            Rp 1.200.000     │
│ FESTIVAL JAZZ GUNUNG · 4 tiket             │
└─────────────────────────────────────────────┘
```

---

## 🎵 Kelola Artis

**URL:** `/admin/artists`

### Fungsi Utama

#### Tambah Artis Baru
1. Klik tombol **"Tambah Artis"**
2. Isi formulir:
   - **Nama Artis:** (wajib)
   - **Bio/Deskripsi:** (opsional)
   - **Genre:** (opsional)
3. Klik **"Simpan"**

#### Edit Artis
1. Klik tombol **"Edit"** pada artis yang ingin diubah
2. Update data
3. Klik **"Update"**

#### Hapus Artis
1. Klik tombol **"Hapus"**
2. Konfirmasi penghapusan
3. ⚠️ **Hati-hati:** Artis yang sudah terhubung dengan event tidak bisa dihapus

---

## 📅 Kelola Acara & Tiket

**URL:** `/admin/events`

### Status Event

| Status | Arti | Warna Badge |
|--------|------|-------------|
| **draft** | Belum dipublikasikan | 🟡 Kuning |
| **aktif** | Penjualan dibuka | 🟢 Hijau |
| **ditutup** | Penjualan ditutup | ⚪ Abu-abu |
| **selesai** | Acara sudah selesai | ⚫ Gelap |

### Tambah Event Baru

#### Langkah 1: Data Dasar Event
```
Nama Event: KONSER SHEILA ON 7
Deskripsi: Konser akustik Sheila On 7 di Jakarta
Tanggal: 2026-12-25
Waktu: 19:00
Lokasi: GBK, Jakarta
Kota: Jakarta
Kategori: Konser
Artis: [Pilih dari dropdown]
Status: draft
```

#### Langkah 2: Upload Poster
- Format: JPG, PNG
- Ukuran maks: 5MB
- Rekomendasi: 1080x1350px (portrait)

#### Langkah 3: Tambah Kategori Tiket

Untuk setiap kategori tiket, isi:
```
Nama Kategori: VIP
Harga: 500000
Kuota: 100
Deskripsi: Akses VIP dengan tempat duduk terdepan
Area/Venue: Section A, Rows 1-5
```

Bisa tambah beberapa kategori:
- VIP: Rp 500.000
- Reguler: Rp 250.000
- Festival: Rp 150.000

#### Langkah 4: Publikasi
- Simpan sebagai **"draft"** dulu untuk review
- Ubah status jadi **"aktif"** untuk buka penjualan
- Ubah jadi **"ditutup"** untuk tutup penjualan (tapi event masih ada)

### Edit Event

1. Klik event yang ingin diedit
2. Update data yang perlu diubah
3. **Penting:**
   - Jangan edit harga/kuota jika sudah ada pesanan
   - Jika perlu tutup penjualan, ubah status jadi `ditutup`

### Hapus Event

⚠️ **Sangat Hati-hati!**
- Event dengan pesanan tidak bisa dihapus
- Gunakan status `ditutup` atau `selesai` sebagai gantinya

---

## 📋 Kelola Pesanan

**URL:** `/admin/orders`

### Status Pesanan

| Status | Arti | Aksi yang Diperlukan |
|--------|------|----------------------|
| **pending** | Menunggu verifikasi transfer | ✅ Verifikasi atau ❌ Tolak |
| **lunas** | Pembayaran berhasil | ✓ Sudah selesai |
| **batal** | Pesanan dibatalkan | - |
| **refund_pending** | Proses refund | 💰 Proses pengembalian |
| **refund_selesai** | Refund selesai | ✓ Sudah selesai |

### Verifikasi Pesanan (Transfer Manual)

#### Langkah-langkah:

1. **Filter Pesanan Pending**
   - Gunakan filter status: `pending`
   - Urutkan by tanggal terbaru

2. **Buka Detail Pesanan**
   - Klik pesanan yang ingin diverifikasi
   - Lihat informasi:
     ```
     Pemesan: Ahmad Fauzi
     Email: ahmad@email.com
     HP: 08123456789
     
     Event: KONSER SHEILA ON 7
     Kategori: VIP
     Jumlah: 2 tiket
     Total: Rp 1.000.000
     
     Metode: Transfer Manual
     Bukti Transfer: [Lihat Gambar/PDF]
     ```

3. **Periksa Bukti Transfer**
   - Klik **"Lihat Bukti Transfer"**
   - Cocokkan:
     - ✅ Nominal transfer sesuai
     - ✅ Rekening tujuan benar
     - ✅ Tanggal transfer dalam batas waktu
     - ✅ Screenshot/foto jelas

4. **Ambil Keputusan**

   **Jika VALID:**
   - Klik tombol **"Terima Pesanan"**
   - Konfirmasi
   - Sistem akan:
     - Update status → `lunas`
     - Generate QR Code tiket
     - Kirim email dengan e-ticket ke user
     - Kurangi kuota tiket

   **Jika TIDAK VALID:**
   - Klik tombol **"Tolak Pesanan"**
   - Isi alasan penolakan (opsional tapi recommended)
   - Konfirmasi
   - Sistem akan:
     - Update status → `batal`
     - Kembalikan kuota tiket
     - Kirim email notifikasi penolakan ke user

### Pesanan Midtrans (Otomatis)

- Tidak perlu verifikasi manual
- Status otomatis update berdasarkan webhook Midtrans
- Admin hanya perlu monitoring

### Handle Refund

Jika user meminta refund (pesanan sudah lunas tapi mau dibatalkan):

1. **Buka Detail Pesanan**
2. Klik **"Proses Refund"**
3. Konfirmasi:
   - Nominal refund
   - Metode pengembalian (transfer balik)
   - Nomor rekening user
4. Update status → `refund_pending`
5. **Transfer dana kembali ke user**
6. Setelah transfer selesai:
   - Klik **"Konfirmasi Refund Selesai"**
   - Upload bukti transfer refund
   - Status → `refund_selesai`
   - Kuota tiket dikembalikan

---

## 🎫 Pindai Tiket

**URL:** `/admin/scan`

### Cara Menggunakan Scanner

#### Persiapan
1. Buka halaman `/admin/scan` di laptop/tablet
2. Pastikan kamera device berfungsi
3. Izinkan akses kamera saat diminta browser

#### Proses Scan

**Langkah 1: Aktifkan Kamera**
- Klik tombol **"Mulai Scan"**
- Kamera akan aktif
- Arahkan kamera ke QR Code tiket user

**Langkah 2: Scan QR Code**
- Posisikan QR Code di tengah frame
- Sistem otomatis membaca QR

**Langkah 3: Validasi**

Hasil scan akan menampilkan:

✅ **TIKET VALID**
```
╔═══════════════════════════════════╗
║  ✓ TIKET VALID                    ║
╠═══════════════════════════════════╣
║  Nama: Ahmad Fauzi                ║
║  Event: KONSER SHEILA ON 7        ║
║  Kategori: VIP                    ║
║  Tiket ID: TKT-20261225-001       ║
║                                   ║
║  Status: Belum digunakan          ║
║  [TERIMA ENTRY] ✓                 ║
╚═══════════════════════════════════╝
```
👉 **Aksi:** Klik **"Terima Entry"**, user boleh masuk

❌ **TIKET SUDAH DIGUNAKAN**
```
╔═══════════════════════════════════╗
║  ✗ TIKET SUDAH DIPAKAI            ║
╠═══════════════════════════════════╣
║  Nama: Ahmad Fauzi                ║
║  Event: KONSER SHEILA ON 7        ║
║  Tiket ID: TKT-20261225-001       ║
║                                   ║
║  Digunakan: 25 Des 2026, 18:45    ║
║  Petugas: Admin Offline A         ║
║                                   ║
║  [TOLAK] ✗                        ║
╚═══════════════════════════════════╝
```
👉 **Aksi:** Tolak entry, jelaskan ke user

❌ **TIKET TIDAK VALID**
```
╔═══════════════════════════════════╗
║  ✗ TIKET TIDAK VALID              ║
╠═══════════════════════════════════╣
║  QR Code tidak dikenali           ║
║  atau bukan tiket Lok-in          ║
║                                   ║
║  Hubungi support untuk bantuan    ║
╚═══════════════════════════════════╝
```
👉 **Aksi:** Tolak entry, arahkan user ke customer service

#### Tips Scan
- 📱 Pastikan QR Code jelas (tidak blur/pecah)
- 💡 Gunakan pencahayaan yang cukup
- 🔄 Jika gagal scan, minta user zoom QR Code
- 📧 Jika QR rusak, verifikasi manual lewat email/ID pesanan

---

## 📈 Laporan Penjualan

**URL:** `/admin/laporan`

### Jenis Laporan

#### 1. Laporan Harian
- Total penjualan per hari
- Jumlah tiket terjual
- Breakdown per event

#### 2. Laporan Event
- Penjualan per event
- Kategori tiket terlaris
- Status pesanan

#### 3. Laporan Periode
- Filter by tanggal mulai - tanggal akhir
- Export ke Excel/PDF

### Export Laporan
1. Pilih filter (tanggal, event, status)
2. Klik **"Export Excel"** atau **"Export PDF"**
3. File akan terdownload

---

## 📄 Laporan Loket

**URL:** `/admin/loket/laporan`

Laporan khusus untuk penjualan offline (admin offline di venue).

### Filter Laporan
- **By Event:** Pilih event tertentu
- **By Tanggal:** Range tanggal penjualan
- **By Admin Offline:** Pilih petugas tertentu
- **By Metode Bayar:** Tunai, QRIS, Transfer

### Data yang Ditampilkan
```
╔═══════════════════════════════════════════════╗
║ LAPORAN LOKET OFFLINE                         ║
╠═══════════════════════════════════════════════╣
║ Event: KONSER SHEILA ON 7                     ║
║ Tanggal: 25 Desember 2026                     ║
║                                               ║
║ Total Penjualan: Rp 10.500.000               ║
║ Jumlah Tiket: 42 tiket                        ║
║                                               ║
║ Breakdown Metode:                             ║
║ - Tunai:    Rp 5.000.000  (20 tiket)         ║
║ - QRIS:     Rp 3.500.000  (14 tiket)         ║
║ - Transfer: Rp 2.000.000  (8 tiket)          ║
║                                               ║
║ Petugas: Admin Offline A                      ║
╚═══════════════════════════════════════════════╝
```

---

## 💰 Shift Kasir

**URL:** `/admin/loket/shift`

Kelola shift kerja admin offline (kasir loket).

### Buka Shift
1. Admin offline login
2. Klik **"Buka Shift"**
3. Sistem catat:
   - Waktu mulai shift
   - Saldo awal (untuk tunai)

### Tutup Shift
1. Klik **"Tutup Shift"**
2. Input:
   - Saldo akhir
   - Jumlah transaksi
   - Catatan (jika ada)
3. Sistem hitung:
   - Total penjualan dalam shift
   - Selisih saldo (jika ada)

### Rekap Shift
Lihat riwayat shift:
```
Shift #1
Petugas: Admin Offline A
Waktu: 25 Des 2026, 10:00 - 18:00
Transaksi: 42 tiket
Total: Rp 10.500.000
Status: ✓ Selesai
```

---

## 👥 Akun & Petugas

**URL:** `/admin/accounts`

### Kelola Admin

#### Tambah Admin Baru
1. Klik **"Tambah Admin"**
2. Isi data:
   ```
   Nama: Budi Santoso
   Email: budi@lokin.id
   Password: (generate otomatis atau manual)
   Role: admin / admin_offline
   ```
3. Klik **"Simpan"**
4. Email konfirmasi dikirim ke admin baru

#### Role Admin

| Role | Akses | Fungsi |
|------|-------|--------|
| **admin** | Dashboard online penuh | Kelola semua fitur dari dashboard |
| **admin_offline** | Hanya penjualan offline | Jual tiket di loket venue |

### Kelola Petugas Event

Assign petugas ke event tertentu:

1. Buka halaman **"Akun & Petugas"**
2. Tab **"Petugas Event"**
3. Klik **"Assign Petugas"**
4. Pilih:
   - Event
   - Admin/petugas
   - Role (scanner, kasir, koordinator)
5. Simpan

### Reset Password

Jika admin lupa password:
1. Klik **"Reset Password"** pada akun tersebut
2. Password baru digenerate otomatis
3. Kirim password baru via email

---

## 📝 Log Aktivitas

**URL:** `/admin/audit`

### Apa yang Dicatat?

Semua aktivitas admin dicatat di log audit:

```
[2026-12-10 14:30:15] Admin John Doe
   → Menerima pesanan #PES-20261210-042
   → Status: pending → lunas
   → Detail: Ahmad Fauzi, 2 tiket VIP KONSER SHEILA ON 7

[2026-12-10 14:25:08] Admin Jane Smith
   → Menambah event baru: FESTIVAL JAZZ GUNUNG
   → Status: draft

[2026-12-10 14:20:33] Admin John Doe
   → Menolak pesanan #PES-20261210-039
   → Alasan: Bukti transfer tidak sesuai
```

### Filter Log
- **By Tanggal:** Pilih range tanggal
- **By Admin:** Filter by nama admin
- **By Aksi:** Create, Update, Delete, Approve, Reject

### Export Log
- Export ke CSV untuk arsip/laporan
- Berguna untuk audit internal

---

## 💡 Tips & Best Practices

### ✅ DO's (Yang Harus Dilakukan)

1. **Verifikasi Cepat**
   - Cek pesanan pending setiap beberapa jam
   - Jangan biarkan user menunggu terlalu lama

2. **Teliti Saat Verifikasi**
   - Cocokkan nominal hingga sen terakhir
   - Pastikan rekening tujuan benar
   - Cek tanggal transfer dalam batas waktu

3. **Update Status Event**
   - Ubah status event sesuai kondisi (aktif/ditutup/selesai)
   - Tutup penjualan jika kuota habis atau event sudah dekat

4. **Monitor Kuota**
   - Pantau kuota tiket setiap kategori
   - Tambah kuota jika diperlukan (sebelum penjualan dibuka)

5. **Backup Data**
   - Export laporan secara berkala
   - Simpan di storage aman

6. **Komunikasi**
   - Jika tolak pesanan, beri alasan yang jelas
   - Responsif terhadap pertanyaan user

### ❌ DON'Ts (Yang Harus Dihindari)

1. **Jangan Edit Event Sembarangan**
   - Jangan ubah harga jika sudah ada pesanan
   - Jangan hapus kategori tiket yang sudah terjual

2. **Jangan Verifikasi Tanpa Cek**
   - Jangan asal terima pesanan tanpa lihat bukti transfer
   - Jangan terima transfer yang nominal nya tidak sesuai

3. **Jangan Share Akun**
   - Setiap admin harus punya akun sendiri
   - Untuk tracking audit log yang akurat

4. **Jangan Lupa Logout**
   - Selalu logout setelah selesai
   - Terutama jika pakai komputer publik

5. **Jangan Abaikan Alert**
   - Perhatikan notifikasi refund tertunda
   - Tindak lanjuti dengan cepat

### 🚀 Workflow yang Efisien

#### Pagi Hari (09:00 - 10:00)
1. ✅ Login ke dashboard
2. ✅ Cek halaman **Ringkasan** untuk overview
3. ✅ Buka **Pesanan** → verifikasi semua pesanan pending
4. ✅ Cek **Alert** refund atau masalah lain

#### Siang Hari (12:00 - 13:00)
1. ✅ Verifikasi pesanan baru yang masuk
2. ✅ Cek **Acara Terdekat** untuk pastikan status benar
3. ✅ Monitor **Laporan Penjualan** untuk update harian

#### Sore Hari (17:00 - 18:00)
1. ✅ Verifikasi pesanan terakhir
2. ✅ Export laporan harian
3. ✅ Cek **Log Aktivitas** untuk review hari ini
4. ✅ Logout

---

## 🆘 Troubleshooting

### Masalah Umum & Solusi

#### 1. Bukti Transfer Tidak Jelas

**Masalah:** User upload screenshot blur/terpotong

**Solusi:**
- Tolak pesanan dengan alasan "Bukti transfer tidak jelas"
- Minta user upload ulang dengan instruksi:
  - Foto harus jelas
  - Tampilkan nominal, tanggal, rekening tujuan
  - Format JPG/PNG/PDF

#### 2. Nominal Transfer Tidak Sesuai

**Masalah:** Transfer Rp 999.000, harusnya Rp 1.000.000

**Solusi:**
- Hubungi user via email/WA
- Minta transfer kekurangan Rp 1.000
- Atau tolak dan minta transfer ulang dengan nominal benar

#### 3. Tiket Tidak Terkirim ke Email User

**Masalah:** Pesanan sudah lunas tapi user tidak terima tiket

**Solusi:**
1. Cek di **Log Aktivitas** apakah email terkirim
2. Minta user cek spam/junk folder
3. Jika tetap tidak ada:
   - Buka detail pesanan
   - Klik **"Kirim Ulang Email"**
   - Atau download tiket manual dan kirim via WA

#### 4. QR Code Tidak Bisa Di-scan

**Masalah:** Saat event, QR Code user tidak terbaca

**Solusi:**
- Minta user buka tiket dari email (bukan screenshot)
- Zoom QR Code hingga jelas
- Jika tetap gagal, verifikasi manual:
  - Buka halaman **Pesanan**
  - Cari by nama/email user
  - Cek status tiket (`lunas` dan `belum digunakan`)
  - Jika valid, izinkan masuk dan update status manual

#### 5. Refund Tertunda Lama

**Masalah:** Sudah proses refund tapi belum selesai

**Solusi:**
- Pastikan transfer refund sudah dilakukan
- Upload bukti transfer di detail pesanan
- Konfirmasi refund selesai
- Hubungi user untuk konfirmasi dana sudah masuk

---

## 📞 Kontak Support

Jika mengalami masalah teknis atau butuh bantuan:

- **IT Support:** tech@lokin.id
- **Admin Utama:** admin@lokin.id
- **Hotline:** 0812-3456-7890 (WhatsApp)

---

## 📚 Referensi Dokumen Lainnya

- [Alur Pemesanan Tiket](./ALUR-PEMESANAN-TIKET.md) - Untuk memahami flow user
- [README Admin Sync](../be/README-ADMIN-SYNC.md) - Teknis sinkronisasi admin
- [README Kota](../be/README-KOTA.md) - Manajemen kota event

---

**Terakhir diperbarui:** Desember 2026  
**Versi Dokumen:** 1.0  
**Tim Lok-in** 🎉
