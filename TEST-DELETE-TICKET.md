# Test Delete Kategori Tiket

## Masalah
Tombol hapus kategori tiket di Admin Online tidak berfungsi - tidak ada feedback, tiket tidak terhapus.

## Diagnosis
1. ✅ Backend endpoint `/api/kategori-tiket/:id` (DELETE) sudah ada dan benar
2. ✅ Frontend `deleteTicketCategory()` sudah memanggil endpoint dengan benar
3. ✅ Error handling sudah ditambahkan dengan console.log

## Perbaikan yang Dilakukan

### 1. Validasi Tiket Terjual (Frontend)
Sebelum memanggil API, cek dulu apakah tiket sudah terjual:
```typescript
if (ticket.terjual > 0) {
  setError(`Kategori tiket "${ticket.nama_kelas}" tidak bisa dihapus karena sudah ada ${ticket.terjual} tiket yang terjual.`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  return;
}
```

### 2. Loading State
Tambahkan state `deletingTicketId` untuk:
- Disable tombol edit & delete saat proses berjalan
- Tampilkan spinner loading pada tombol delete
- Mencegah double-click

### 3. Better Error Display
- Error message lebih deskriptif dengan nama kategori tiket
- Auto-scroll ke atas agar error/success message terlihat
- Console.log untuk debugging di browser DevTools

### 4. Konfirmasi yang Jelas
```typescript
window.confirm(`Hapus kategori tiket ${ticket.nama_kelas}?\n\nTindakan ini tidak dapat dibatalkan.`)
```

## Cara Test

1. **Buka browser DevTools** (F12) → tab Console
2. **Login ke Admin Online**: http://localhost:3000/admin/login
3. **Buka halaman Events**: http://localhost:3000/admin/events
4. **Pilih event** yang punya kategori tiket
5. **Klik tombol Trash** pada kategori tiket

### Hasil yang Diharapkan

**Jika tiket belum terjual (terjual = 0):**
- Muncul konfirmasi dialog
- Klik OK → tombol berubah jadi spinner
- Console log: `[DEBUG] Menghapus kategori tiket ID: X`
- Console log: `[DEBUG] Kategori tiket berhasil dihapus, reload data...`
- Muncul notifikasi hijau: "Kategori tiket [nama] berhasil dihapus."
- Kategori hilang dari daftar

**Jika tiket sudah terjual (terjual > 0):**
- **TIDAK** muncul konfirmasi
- Langsung muncul error merah di atas: "Kategori tiket [nama] tidak bisa dihapus karena sudah ada X tiket yang terjual."
- Auto-scroll ke atas

**Jika gagal (network/server error):**
- Console error: `[ERROR] Gagal menghapus kategori tiket: ...`
- Muncul error merah di atas dengan pesan dari backend
- Auto-scroll ke atas

## Backend Validasi

Backend (`kategoriTiketController.js`) sudah memvalidasi:
1. Kategori harus ada
2. `terjual > 0` → error 400
3. Punya pesanan → error 409 (cegah delete kategori yang pernah dipesan meski refund)
4. Foreign key constraint → error 409

## Next Steps

1. Test di browser dengan berbagai kondisi
2. Jika masih tidak berfungsi, cek:
   - Network tab: apakah request DELETE terkirim?
   - Response: status code dan body
   - Console: ada error CORS?
   - Token: masih valid atau expired?
