# 🔔 Notifikasi Frontend - Lok-in

Dokumentasi lengkap implementasi notifikasi di frontend (React/Next.js).

---

## 📋 Yang Sudah Diimplementasikan

### ✅ Komponen & Fitur

1. **NotifikasiBell Component** (`components/ui/NotifikasiBell.tsx`)
   - Icon lonceng dengan badge counter notifikasi belum dibaca
   - Dropdown list 5 notifikasi terakhir
   - Auto-refresh setiap 30 detik (polling)
   - Format waktu relatif ("2 menit lalu", "1 jam lalu", dll)
   - Icon emoji berdasarkan jenis notifikasi
   - Click to redirect ke halaman terkait

2. **API Integration** (`utils/api.ts`)
   - `fetchNotifikasi()` - Ambil daftar notifikasi
   - `fetchNotifikasiCount()` - Hitung notifikasi belum dibaca
   - `tandaiNotifikasiBaca()` - Tandai satu notifikasi dibaca
   - `tandaiSemuaNotifikasiBaca()` - Tandai semua dibaca
   - Type definitions untuk Notifikasi

3. **Integration ke Navbar & AdminShell**
   - Navbar user (pojok kanan atas)
   - AdminShell header (sebelah avatar admin)

---

## 🎨 UI/UX Design

### Bell Icon
```
┌─────────────┐
│   🔔 (5)    │  ← Badge merah dengan counter
└─────────────┘
```

### Dropdown
```
┌──────────────────────────────────────┐
│  Notifikasi    [Tandai semua dibaca] │
├──────────────────────────────────────┤
│ ✅  Pembayaran Diterima        ● NEW │
│     Pembayaran Anda untuk...         │
│     2 menit lalu                     │
├──────────────────────────────────────┤
│ 🔔  Pesanan Baru Masuk               │
│     User memesan tiket...            │
│     1 jam lalu                       │
├──────────────────────────────────────┤
│          [Lihat semua notifikasi]    │
└──────────────────────────────────────┘
```

---

## 🔧 Cara Kerja

### 1. Polling Mechanism
```typescript
// Auto-refresh count setiap 30 detik
useEffect(() => {
  if (!user || !token) return;
  
  loadCount();
  const interval = setInterval(loadCount, 30000);
  
  return () => clearInterval(interval);
}, [user, token]);
```

### 2. Badge Counter
- Fetch `/api/notifikasi/count` setiap 30 detik
- Display badge merah jika count > 0
- Format "9+" jika count > 9

### 3. Dropdown List
- Lazy load: hanya fetch saat dropdown dibuka
- Display 5 notifikasi terakhir
- Highlight notifikasi belum dibaca (background biru muda)

### 4. Click Handler
```typescript
const handleBaca = async (id: number, link: string | null) => {
  // 1. Tandai notifikasi sebagai dibaca
  await tandaiNotifikasiBaca(token, id);
  
  // 2. Update local state (optimistic update)
  setNotifikasi(prev => prev.map(n => n.id === id ? {...n, dibaca: true} : n));
  setCount(prev => Math.max(0, prev - 1));
  
  // 3. Redirect ke halaman terkait (jika ada link)
  if (link) {
    setDropdownOpen(false);
    router.push(link);
  }
};
```

---

## 📊 Jenis Notifikasi & Icon

| Jenis | Icon | Warna | Trigger |
|-------|------|-------|---------|
| `pesanan_diterima` | ✅ | Hijau | Admin terima pembayaran |
| `pesanan_ditolak` | ❌ | Merah | Admin tolak pembayaran |
| `pesanan_baru` | 🔔 | Biru | User upload bukti transfer |
| `pembayaran_lunas` | 🎉 | Hijau | Midtrans settlement |
| `refund_selesai` | 💰 | Kuning | Admin selesaikan refund |

---

## 🔗 Link Redirect

| Jenis Notifikasi | Link | Tujuan |
|------------------|------|--------|
| `pesanan_diterima` | `/pembelian/123` | Halaman detail pesanan user |
| `pesanan_ditolak` | `/pembelian/123` | Halaman detail pesanan user |
| `pesanan_baru` | `/admin/orders/123` | Halaman detail pesanan admin |
| `pembayaran_lunas` | `/pembelian/123` | Halaman detail pesanan user |
| `refund_selesai` | `/pembelian/123` | Halaman detail pesanan user |

---

## 🧪 Testing

### 1. Test Upload Bukti Transfer (Trigger Notif Admin)

**Scenario:**
1. Login sebagai **user** di browser/tab 1
2. Login sebagai **admin** di incognito/tab 2
3. User: Buat pesanan baru → upload bukti transfer
4. Admin: Lihat badge notifikasi bertambah
5. Admin: Klik bell icon → lihat notif "Pesanan Baru Masuk"
6. Admin: Klik notifikasi → redirect ke detail pesanan

**Expected Result:**
- ✅ Badge admin berubah dari 0 → 1
- ✅ Dropdown menampilkan notifikasi baru (highlight biru)
- ✅ Klik notifikasi → redirect ke `/admin/orders/[id]`
- ✅ Setelah klik, badge berkurang 1

### 2. Test Verifikasi Admin (Trigger Notif User)

**Scenario:**
1. Admin: Buka detail pesanan pending
2. Admin: Klik "Terima Pesanan"
3. User: Refresh atau tunggu 30 detik
4. User: Badge notifikasi bertambah
5. User: Klik bell → lihat notif "Pembayaran Diterima"
6. User: Klik notifikasi → redirect ke detail pesanan

**Expected Result:**
- ✅ Badge user bertambah
- ✅ Notifikasi muncul dengan icon ✅
- ✅ Link redirect ke `/pembelian/[id]`

### 3. Test Tandai Semua Dibaca

**Scenario:**
1. User memiliki 5 notifikasi belum dibaca
2. Badge menunjukkan angka 5
3. Klik bell → klik "Tandai semua dibaca"

**Expected Result:**
- ✅ Badge berubah jadi 0
- ✅ Semua notifikasi di dropdown tidak ada dot biru
- ✅ Background biru hilang

---

## 🎯 Fitur yang Belum Dibuat (Future Enhancement)

### 1. Halaman Notifikasi Lengkap
**Path:** 
- User: `/profile/notifikasi`
- Admin: `/admin/notifikasi`

**Fitur:**
- Semua notifikasi (tidak cuma 5)
- Pagination
- Filter by jenis
- Filter by status (dibaca/belum)
- Bulk actions (tandai semua, hapus)

### 2. Real-time dengan WebSocket
**Saat ini:** Polling setiap 30 detik  
**Future:** WebSocket untuk instant notification

**Implementasi:**
```typescript
// Setup WebSocket connection
const ws = new WebSocket('ws://localhost:5000/ws');

ws.onmessage = (event) => {
  const notif = JSON.parse(event.data);
  
  // Update badge
  setCount(prev => prev + 1);
  
  // Show toast
  toast.success(notif.judul);
};
```

### 3. Toast/Pop-up Notification
Saat ada notifikasi baru, tampilkan toast di pojok kanan bawah:

```
┌──────────────────────────────┐
│ ✅ Pembayaran Diterima       │
│    Pembayaran Anda telah...  │
│    [Lihat]  [Tutup]          │
└──────────────────────────────┘
```

**Library:** `react-hot-toast` atau `sonner`

### 4. Push Notification (Browser)
Request permission untuk browser push notification.

---

## 📝 Catatan Implementasi

### Performance Optimization

1. **Polling Interval**
   - Current: 30 detik
   - Bisa disesuaikan berdasarkan kebutuhan
   - Lebih cepat = lebih real-time, tapi lebih banyak request

2. **Lazy Loading**
   - Notifikasi hanya di-fetch saat dropdown dibuka
   - Mengurangi unnecessary API calls

3. **Optimistic Update**
   - Update local state langsung setelah action
   - Tidak perlu tunggu response API
   - UX lebih responsive

### Error Handling

```typescript
try {
  await tandaiNotifikasiBaca(token, id);
  // Success: update UI
} catch (error) {
  console.error("Error:", error);
  // Error: tampilkan error message (opsional)
  // State tetap unchanged
}
```

### Mobile Responsive

- Bell icon visible di semua breakpoint
- Dropdown auto-adjust position (kanan atas)
- Touch-friendly (button padding cukup besar)

---

## 🚀 Deployment Checklist

Sebelum deploy ke production:

- [ ] Run migration `20261210_notifikasi.sql` di production DB
- [ ] Test polling di production (pastikan tidak terlalu cepat)
- [ ] Test dengan banyak user concurrent
- [ ] Monitor API performance (`/api/notifikasi/count`)
- [ ] Setup error tracking (Sentry, LogRocket, dll)

---

## 🐛 Troubleshooting

### Badge tidak update otomatis
**Cause:** Polling tidak jalan  
**Fix:** Cek console error, pastikan token valid

### Notifikasi tidak muncul setelah action
**Cause:** Backend belum kirim notifikasi  
**Fix:** Cek backend logs, pastikan `notifPesananBaru()` dipanggil

### Dropdown terpotong di layar kecil
**Cause:** CSS overflow  
**Fix:** Adjust dropdown position atau gunakan modal di mobile

---

**Dibuat:** 10 Desember 2026  
**Version:** 1.0
