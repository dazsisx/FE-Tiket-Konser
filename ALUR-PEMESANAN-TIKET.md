# 🎫 Alur Pemesanan Tiket - Lok-in

Dokumentasi lengkap mengenai alur pemesanan tiket untuk pengguna (customer) di platform Lok-in.

---

## 📋 Daftar Isi

1. [Alur Pemesanan Tiket Normal](#alur-pemesanan-tiket-normal)
2. [Alur Pemesanan Tiket Barengan (Group Booking)](#alur-pemesanan-tiket-barengan-group-booking)
3. [Status Pesanan](#status-pesanan)
4. [Metode Pembayaran](#metode-pembayaran)
5. [Validasi dan Aturan](#validasi-dan-aturan)

---

## 🎯 Alur Pemesanan Tiket Normal

Alur pemesanan tiket standar untuk individu yang membeli untuk diri sendiri.

### 1. **Pilih Event & Kategori Tiket**

```
Halaman: /events/[eventId]
```

**Langkah-langkah:**
- User membuka halaman detail event
- Melihat informasi event (poster, deskripsi, tanggal, lokasi, harga)
- Memilih kategori tiket yang tersedia (VIP, Reguler, Festival, dll)
- Melihat kuota tiket yang tersisa untuk setiap kategori
- Memasukkan jumlah tiket yang ingin dibeli

**Validasi:**
- ✅ Event harus dalam status `aktif` (penjualan dibuka)
- ✅ Kategori tiket masih memiliki kuota tersedia
- ✅ Jumlah tiket yang dibeli tidak melebihi kuota tersedia
- ✅ User harus sudah login (jika belum, diarahkan ke halaman login)

### 2. **Klik Tombol "Beli Tiket"**

**Yang Terjadi:**
- Sistem memeriksa ketersediaan tiket
- Sistem membuat pesanan dengan status `pending`
- User diarahkan ke halaman pembayaran

### 3. **Halaman Pembayaran**

```
Halaman: /pembelian/[pesananId]
```

**Informasi yang Ditampilkan:**
- Detail pesanan (nama event, kategori, jumlah tiket)
- Total harga yang harus dibayar
- Waktu expired pembayaran (biasanya 24 jam)
- Pilihan metode pembayaran

**Metode Pembayaran:**

#### A. **Transfer Bank Manual**
- User memilih "Transfer Bank Manual"
- Melihat detail rekening tujuan
- Melakukan transfer dari bank/e-wallet
- Upload bukti transfer (screenshot/foto)
- Status pesanan: `pending` (menunggu verifikasi admin)

#### B. **Midtrans (Otomatis)**
- User memilih "Bayar dengan Midtrans"
- Klik tombol "Bayar Sekarang"
- Redirect ke Snap Midtrans
- Pilih metode pembayaran di Midtrans (Credit Card, GoPay, ShopeePay, Bank Transfer, dll)
- Selesaikan pembayaran
- Redirect kembali ke platform Lok-in
- Status pesanan otomatis berubah:
  - Jika berhasil: `lunas`
  - Jika gagal: tetap `pending` atau `batal`

### 4. **Verifikasi Pembayaran**

**Untuk Transfer Manual:**
- Admin login ke dashboard admin online
- Buka menu **"Pesanan"** (`/admin/orders`)
- Lihat pesanan dengan status `pending`
- Klik detail pesanan
- Periksa bukti transfer yang diupload
- Admin memilih aksi:
  - ✅ **Terima** → Status menjadi `lunas`, tiket dikirim ke email user
  - ❌ **Tolak** → Status menjadi `batal`, dana tidak masuk, kuota tiket dikembalikan

**Untuk Midtrans (Otomatis):**
- Tidak perlu verifikasi manual
- Sistem otomatis update status berdasarkan callback dari Midtrans
- Jika pembayaran sukses → langsung `lunas`

### 5. **Tiket Diterbitkan**

**Setelah Status `lunas`:**
- User menerima email konfirmasi
- Email berisi:
  - E-ticket dengan QR Code unik
  - Detail event (tanggal, waktu, lokasi)
  - Instruksi untuk scan tiket di venue
- User juga bisa download tiket dari halaman **"Profil"** → **"Pesanan Saya"**

### 6. **Scan Tiket di Venue**

```
Halaman Admin: /admin/scan
```

- User datang ke venue dengan QR Code tiket
- Petugas scan QR Code menggunakan admin dashboard
- Sistem validasi:
  - ✅ Tiket valid → Status `terpakai`, pintu masuk dibuka
  - ❌ Tiket sudah dipakai → Ditolak, tampilkan peringatan
  - ❌ Tiket tidak valid → Ditolak

---

## 👥 Alur Pemesanan Tiket Barengan (Group Booking)

Alur untuk membeli tiket dalam jumlah banyak dan didistribusikan ke teman/keluarga.

### 1. **Pilih Event & Jumlah Tiket**

```
Halaman: /events/[eventId]
```

**Langkah-langkah:**
- User memilih event yang diinginkan
- Memilih kategori tiket
- Memasukkan jumlah tiket lebih dari 1 (misalnya 5 tiket)
- Klik **"Beli Tiket Barengan"** atau **"Group Booking"**

### 2. **Input Data Peserta**

```
Halaman: /pembelian/group/[pesananId]
```

**Formulir Data Peserta:**

Untuk setiap tiket, user memasukkan:
- **Nama Lengkap** peserta
- **Email** peserta (opsional, untuk kirim tiket)
- **Nomor HP** peserta (opsional)

**Contoh untuk 5 tiket:**

```
Tiket #1
├─ Nama: Ahmad Fauzi
├─ Email: ahmad@email.com
└─ HP: 08123456789

Tiket #2
├─ Nama: Siti Nurhaliza
├─ Email: siti@email.com
└─ HP: 08198765432

Tiket #3
├─ Nama: Budi Santoso
├─ Email: budi@email.com
└─ HP: 08111222333

... dan seterusnya
```

**Catatan Penting:**
- Pembeli utama (user yang login) akan tercatat sebagai pemesan
- Setiap tiket akan memiliki QR Code unik
- Email bisa sama untuk beberapa tiket (semua dikirim ke email pembeli)

### 3. **Review & Konfirmasi**

**Halaman Review:**
- Daftar semua peserta
- Total harga: `Harga tiket × Jumlah tiket`
- Tombol **"Lanjut ke Pembayaran"**

### 4. **Pembayaran**

**Sama seperti alur normal:**

#### Opsi A: Transfer Manual
- Pilih "Transfer Bank Manual"
- Upload bukti transfer **satu kali** untuk semua tiket
- Status: `pending` (menunggu verifikasi)

#### Opsi B: Midtrans
- Bayar **satu kali** untuk total semua tiket
- Redirect ke Midtrans Snap
- Selesaikan pembayaran
- Auto-update status

### 5. **Distribusi Tiket**

**Setelah Pembayaran Lunas:**

#### Jika Email Peserta Diisi:
- Sistem kirim email ke **setiap peserta** dengan tiket masing-masing
- Email berisi:
  - Nama peserta pada tiket
  - QR Code unik tiket tersebut
  - Detail event
  - Informasi bahwa tiket dibeli oleh [Nama Pembeli]

#### Jika Email Tidak Diisi:
- Semua tiket dikirim ke email **pembeli utama**
- Pembeli harus forward/share tiket ke masing-masing peserta
- Bisa download semua tiket dalam satu PDF atau zip

### 6. **Scan Individual di Venue**

**Penting:**
- Setiap peserta scan tiket masing-masing
- Tidak bisa scan satu QR Code untuk beberapa orang
- Tiket yang sudah di-scan tidak bisa dipakai lagi (mencegah duplikasi)

---

## 📊 Status Pesanan

Berikut adalah status pesanan dalam sistem:

| Status | Deskripsi | Aksi User | Aksi Admin |
|--------|-----------|-----------|------------|
| **pending** | Pesanan dibuat, menunggu pembayaran/verifikasi | Upload bukti transfer | Verifikasi pembayaran |
| **lunas** | Pembayaran berhasil/diverifikasi | Download tiket | - |
| **batal** | Pesanan dibatalkan (tolak/expired) | - | Bisa refund jika perlu |
| **refund_pending** | Proses refund sedang berjalan | Tunggu konfirmasi | Proses pengembalian dana |
| **refund_selesai** | Refund selesai, dana dikembalikan | - | - |

### Expired Pesanan

**Aturan Expired:**
- Pesanan dengan status `pending` akan otomatis `batal` jika:
  - **24 jam** sejak pembuatan pesanan (untuk transfer manual)
  - **1 jam** untuk pembayaran Midtrans yang tidak diselesaikan
- Tiket yang dibatalkan otomatis dikembalikan ke kuota

**Background Service:**
```javascript
// be/services/pesananKadaluarsaService.js
// Cron job yang berjalan setiap 10 menit
// Memeriksa pesanan expired dan membatalkannya
```

---

## 💳 Metode Pembayaran

### 1. Transfer Bank Manual

**Kelebihan:**
- Bisa dari bank/e-wallet apapun
- Tidak ada biaya tambahan platform

**Kekurangan:**
- Harus menunggu verifikasi admin
- Proses lebih lama (bisa 1-24 jam)

**Flow:**
```
User → Pilih Transfer Manual 
     → Lihat detail rekening 
     → Transfer 
     → Upload bukti 
     → Tunggu verifikasi admin 
     → Tiket diterbitkan
```

### 2. Midtrans (Otomatis)

**Kelebihan:**
- Proses cepat (real-time)
- Otomatis tanpa verifikasi manual
- Banyak pilihan metode (GoPay, OVO, QRIS, Credit Card, dll)

**Kekurangan:**
- Ada biaya transaksi dari Midtrans
- Perlu integrasi teknis

**Flow:**
```
User → Pilih Midtrans 
     → Redirect ke Snap 
     → Pilih metode (GoPay/QRIS/dll) 
     → Bayar 
     → Auto lunas 
     → Tiket langsung diterbitkan
```

---

## ✅ Validasi dan Aturan

### Validasi Pembelian Tiket

1. **User harus login**
   - Belum login → redirect ke `/auth/login`

2. **Event harus aktif**
   - Status event: `aktif`
   - Tanggal event belum lewat

3. **Kuota tiket tersedia**
   - Jumlah beli ≤ Kuota tersisa
   - Kuota dihitung real-time

4. **Rate Limiting**
   - Maksimal 5 pembelian per user per 10 menit
   - Mencegah spam/bot

### Validasi Upload Bukti Transfer

1. **Format file:** JPG, PNG, PDF
2. **Ukuran maksimal:** 5MB
3. **Harus ada file:** Tidak boleh kosong

### Validasi Scan Tiket

1. **QR Code valid**
   - Tiket ada di database
   - Tiket untuk event yang benar

2. **Status tiket belum dipakai**
   - Jika sudah `terpakai` → ditolak

3. **Waktu event sesuai**
   - Scan hanya bisa dilakukan H-1 sampai H+1 event

---

## 🛠️ Teknologi yang Digunakan

### Frontend
- **Next.js 15** - Framework React
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling

### Backend
- **Node.js + Express** - REST API
- **PostgreSQL** - Database
- **Midtrans Node SDK** - Payment gateway
- **Nodemailer** - Email service
- **QR Code Generator** - Generate unique QR

### Services
- **Cron Jobs** - Auto-cancel expired orders
- **Email Queue** - Async email sending
- **File Upload** - Multer middleware

---

## 📞 Troubleshooting

### Pembayaran Tidak Terverifikasi

**Penyebab:**
- Bukti transfer tidak jelas
- Nominal transfer tidak sesuai
- Rekening tujuan salah

**Solusi:**
- Hubungi admin via menu "Kontak"
- Upload ulang bukti transfer yang jelas
- Pastikan transfer ke rekening yang benar

### Tiket Tidak Diterima via Email

**Penyebab:**
- Email masuk ke spam/junk
- Email salah/typo
- Server email bermasalah

**Solusi:**
- Cek folder spam/junk
- Download tiket manual dari halaman "Pesanan Saya"
- Hubungi support jika tetap tidak menerima

### QR Code Tidak Bisa Di-scan

**Penyebab:**
- Tiket sudah dipakai sebelumnya
- QR Code rusak/tidak jelas
- Event belum dimulai/sudah selesai

**Solusi:**
- Pastikan menggunakan tiket asli (bukan screenshot dari screenshot)
- Download ulang tiket dari akun
- Hubungi petugas venue untuk bantuan

---

## 📧 Kontak & Support

Jika mengalami kendala dalam pemesanan tiket:

- **Email:** support@lokin.id
- **Admin Dashboard:** Hubungi melalui menu "Kontak Kami"
- **Hotline:** (Jika tersedia)

---

**Terakhir diperbarui:** Desember 2026  
**Versi Dokumen:** 1.0
