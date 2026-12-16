# Friendly Error Messages: Bulk Delete Events

## Problem
Error messages tidak jelas dan terlihat seperti bug backend:

**Before (Console):**
```
[ERROR] Gagal menghapus acara ID "10" ":" Error: Event tidak bisa dihapus karena masih terhubung dengan data lain.
[ERROR] Gagal menghapus acara ID "14" ":" Error: Event tidak bisa dihapus karena sudah memiliki 2 pesanan dan belum selesai.
```

**Before (UI):**
```
❌ 1 berhasil dihapus, 4 gagal: Konser A, Konser B, Konser C, Konser D
```

**Problem:**
- Tidak jelas kenapa gagal
- Tidak ada solusi/saran
- Terlihat seperti error backend

---

## Solution

### Error Categorization
Pisahkan error berdasarkan **jenis masalah** dan **kasih solusi** yang jelas:

1. **Upcoming Events (⏳)** - Event masih berjalan ada pesanan
   - **Alasan:** Event belum selesai, masih ada transaksi aktif
   - **Solusi:** Tutup penjualan dulu, lalu hapus

2. **Connected Events (🔗)** - Event terhubung dengan data lain
   - **Alasan:** Foreign key constraint (pesanan/petugas/dll)
   - **Solusi:** Hapus data terkait terlebih dahulu

3. **Other Errors (❌)** - Error lain yang tidak terkategori
   - **Alasan:** Network error, permission, dll
   - **Solusi:** Tampilkan error message asli

---

## Implementation

### File: `fe/components/admin/events.tsx`

```typescript
async function deleteSelectedEvents() {
  // ... (delete logic)
  
  let successCount = 0;
  let upcomingEvents: string[] = [];        // ⏳ Upcoming dengan pesanan
  let connectedEvents: string[] = [];       // 🔗 FK constraint
  let otherErrors: Array<{ name: string; reason: string }> = [];
  
  for (const eventId of Array.from(selectedEvents)) {
    try {
      await deleteAdminEvent(eventId);
      successCount++;
    } catch (err) {
      const eventName = event?.nama_event ?? `ID ${eventId}`;
      const errorMessage = err instanceof Error ? err.message : String(err);
      
      // Categorize by error message
      if (errorMessage.includes('belum selesai') || errorMessage.includes('dan belum')) {
        upcomingEvents.push(eventName);
      } else if (errorMessage.includes('terhubung dengan data lain') || errorMessage.includes('masih terhubung')) {
        connectedEvents.push(eventName);
      } else {
        otherErrors.push({ name: eventName, reason: errorMessage });
      }
    }
  }
  
  // Build friendly message
  const messages: string[] = [];
  
  if (successCount > 0) {
    messages.push(`✅ ${successCount} acara berhasil dihapus.`);
  }
  
  if (upcomingEvents.length > 0) {
    messages.push(`\n⏳ ${upcomingEvents.length} acara masih berjalan (ada pesanan): ${upcomingEvents.join(', ')}.\nGunakan "Tutup Penjualan" jika acara dibatalkan, lalu hapus.`);
  }
  
  if (connectedEvents.length > 0) {
    messages.push(`\n🔗 ${connectedEvents.length} acara terhubung dengan data lain: ${connectedEvents.join(', ')}.\nHapus data terkait terlebih dahulu (pesanan/petugas).`);
  }
  
  if (otherErrors.length > 0) {
    messages.push(`\n❌ ${otherErrors.length} error lain: ${otherErrors.map(e => `${e.name} (${e.reason})`).join(', ')}`);
  }
  
  const finalMessage = messages.join('\n');
  
  // Choose notification type
  if (successCount === count) {
    setNotice(finalMessage);  // All success → green
  } else if (successCount > 0) {
    setNotice(finalMessage);  // Partial → green (but with warnings)
  } else {
    setError(finalMessage);   // All failed → red
  }
}
```

---

## UI Examples

### Example 1: All Success ✅
```
┌────────────────────────────────────────────────┐
│ ✅ 5 acara berhasil dihapus.                   │
│                                          [ X ] │
└────────────────────────────────────────────────┘
```

### Example 2: Upcoming Events ⏳
```
┌────────────────────────────────────────────────┐
│ ✅ 3 acara berhasil dihapus.                   │
│                                                │
│ ⏳ 2 acara masih berjalan (ada pesanan):       │
│ Konser Rock 2024, Stand-up Comedy Night.      │
│ Gunakan "Tutup Penjualan" jika acara          │
│ dibatalkan, lalu hapus.                        │
│                                          [ X ] │
└────────────────────────────────────────────────┘
```

### Example 3: Connected Events 🔗
```
┌────────────────────────────────────────────────┐
│ ✅ 2 acara berhasil dihapus.                   │
│                                                │
│ 🔗  3 acara terhubung dengan data lain:        │
│ Festival Musik, Konser Amal, Event Test.      │
│ Hapus data terkait terlebih dahulu             │
│ (pesanan/petugas).                             │
│                                          [ X ] │
└────────────────────────────────────────────────┘
```

### Example 4: Mixed Errors 🔥
```
┌────────────────────────────────────────────────┐
│ ✅ 1 acara berhasil dihapus.                   │
│                                                │
│ ⏳ 2 acara masih berjalan (ada pesanan):       │
│ Konser Rock, Comedy Show.                      │
│ Gunakan "Tutup Penjualan" jika acara          │
│ dibatalkan, lalu hapus.                        │
│                                                │
│ 🔗  3 acara terhubung dengan data lain:        │
│ Festival A, Festival B, Festival C.            │
│ Hapus data terkait terlebih dahulu.           │
│                                                │
│ ❌ 1 error lain: Event XYZ (Network error)    │
│                                          [ X ] │
└────────────────────────────────────────────────┘
```

### Example 5: All Failed ❌
```
┌────────────────────────────────────────────────┐
│ ⏳ 5 acara masih berjalan (ada pesanan):       │
│ Event A, Event B, Event C, Event D, Event E.  │
│ Gunakan "Tutup Penjualan" jika acara          │
│ dibatalkan, lalu hapus.                        │
└────────────────────────────────────────────────┘
(Red background karena all failed)
```

---

## Whitespace Preservation

### CSS Class
```tsx
<span className="whitespace-pre-line">{notice}</span>
```

**Effect:**
- `\n` di string → newline di UI
- Multi-line text render dengan benar
- Emoji icon (⏳ 🔗 ❌) aligned

**Before (without whitespace-pre-line):**
```
✅ 2 acara berhasil dihapus. ⏳ 1 acara masih berjalan...
(all in one line, sulit dibaca)
```

**After (with whitespace-pre-line):**
```
✅ 2 acara berhasil dihapus.

⏳ 1 acara masih berjalan (ada pesanan): ...
Gunakan "Tutup Penjualan"...
```

---

## Error Message Detection

### Pattern Matching
```typescript
// Upcoming events
if (errorMessage.includes('belum selesai') || errorMessage.includes('dan belum')) {
  upcomingEvents.push(eventName);
}

// Connected data (FK constraint)
else if (errorMessage.includes('terhubung dengan data lain') || errorMessage.includes('masih terhubung')) {
  connectedEvents.push(eventName);
}

// Other errors
else {
  otherErrors.push({ name: eventName, reason: errorMessage });
}
```

**Backend Error Messages:**
1. `"Event tidak bisa dihapus karena sudah memiliki 2 pesanan dan belum selesai."`
   → Match: `'belum selesai'` → **Upcoming Event**

2. `"Event tidak bisa dihapus karena masih terhubung dengan data lain."`
   → Match: `'terhubung dengan data lain'` → **Connected Event**

3. `"Network error: Failed to fetch"`
   → No match → **Other Error** (dengan reason asli)

---

## User Flow

### Scenario 1: User Hapus Upcoming Event
1. User centang "Konser Rock 2024" (ada pesanan, upcoming)
2. Klik "Hapus 1 acara"
3. Konfirmasi OK
4. **Notifikasi muncul:**
   ```
   ⏳ 1 acara masih berjalan (ada pesanan): Konser Rock 2024.
   Gunakan "Tutup Penjualan" jika acara dibatalkan, lalu hapus.
   ```
5. User klik tombol "Tutup Penjualan"
6. Event status jadi "ditutup"
7. Hapus lagi → **Success** ✅

### Scenario 2: User Hapus Event dengan FK Constraint
1. User centang "Festival Musik Lama"
2. Klik "Hapus 1 acara"
3. **Notifikasi muncul:**
   ```
   🔗 1 acara terhubung dengan data lain: Festival Musik Lama.
   Hapus data terkait terlebih dahulu (pesanan/petugas).
   ```
4. User buka panel Petugas → hapus assignment
5. Atau user buka Orders → void/refund pesanan
6. Hapus lagi → **Success** ✅

### Scenario 3: Bulk Delete Mixed
1. User centang 10 events:
   - 5 past events tanpa pesanan
   - 3 upcoming events dengan pesanan
   - 2 events dengan FK constraint
2. Klik "Hapus 10 acara"
3. **Notifikasi muncul:**
   ```
   ✅ 5 acara berhasil dihapus.
   
   ⏳ 3 acara masih berjalan (ada pesanan): ...
   Gunakan "Tutup Penjualan" jika acara dibatalkan, lalu hapus.
   
   🔗 2 acara terhubung dengan data lain: ...
   Hapus data terkait terlebih dahulu (pesanan/petugas).
   ```
4. User handle 3 upcoming + 2 connected separately

---

## Benefits

### Before
```
❌ 1 berhasil, 4 gagal: Konser A, Konser B, Konser C, Konser D
```
**Problems:**
- Tidak tahu kenapa gagal
- Tidak tahu cara fix
- Semua event dianggap sama

### After
```
✅ 1 acara berhasil dihapus.

⏳ 2 acara masih berjalan (ada pesanan): Konser A, Konser B.
Gunakan "Tutup Penjualan" jika acara dibatalkan, lalu hapus.

🔗 2 acara terhubung dengan data lain: Konser C, Konser D.
Hapus data terkait terlebih dahulu (pesanan/petugas).
```
**Benefits:**
- ✅ Jelas **kenapa** gagal (upcoming vs FK)
- ✅ Jelas **cara fix** ("Tutup Penjualan" / "Hapus data terkait")
- ✅ Events dikategorikan (tidak semua dianggap sama)
- ✅ Visual icons (⏳ 🔗 ❌) untuk quick scan

---

## Technical Details

### Message Builder
```typescript
const messages: string[] = [];

// Always start with success (if any)
if (successCount > 0) {
  messages.push(`✅ ${successCount} acara berhasil dihapus.`);
}

// Then warnings/errors
if (upcomingEvents.length > 0) {
  messages.push(`\n⏳ ${upcomingEvents.length} acara masih berjalan...`);
}

// Join with empty string (not '\n') because each message already has '\n'
const finalMessage = messages.join('');
```

**Result:**
```
✅ 2 acara berhasil dihapus.
(blank line)
⏳ 1 acara masih berjalan...
```

### Notification Color Logic
```typescript
if (successCount === count) {
  setNotice(finalMessage);  // Green: all success
} else if (successCount > 0) {
  setNotice(finalMessage);  // Green: partial success (with warnings)
} else {
  setError(finalMessage);   // Red: all failed
}
```

**Design Decision:**
- Partial success = **Green** (optimistic)
  - User berhasil delete beberapa
  - Warnings ditampilkan tapi bukan "error"
- All failed = **Red** (pessimistic)
  - User tidak berhasil delete apa-apa
  - Butuh action sebelum retry

---

## Future Enhancements

### 1. Auto-Fix untuk Upcoming Events
```tsx
// Jika error = upcoming events
<button onClick={autoCloseAndDelete}>
  Tutup Penjualan & Hapus
</button>
```

### 2. Show Connected Data Count
```
🔗 1 acara terhubung dengan data lain: Festival Musik.
   - 50 pesanan
   - 3 petugas ditugaskan
```

### 3. Progress Bar untuk Bulk Delete
```
Menghapus acara... 7 / 10
████████░░ 70%

✅ 5 berhasil
⏳ 2 pending (upcoming)
```

---

## Testing Checklist

- [ ] Delete upcoming event → ⏳ message dengan solusi
- [ ] Delete connected event → 🔗 message dengan solusi
- [ ] Bulk delete mixed → Categorized messages
- [ ] All success → Green notification
- [ ] Partial success → Green with warnings
- [ ] All failed → Red error
- [ ] Multi-line text render correctly (whitespace-pre-line)
- [ ] Emoji icons visible
- [ ] Close button works

---

## Commit Message

```
feat: friendly error messages for bulk delete events

- Categorize errors: upcoming (⏳), connected (🔗), other (❌)
- Add actionable solutions for each error type
- Multi-line notification with whitespace-pre-line
- Visual icons for quick error scanning
- Partial success shows as warning (green) not error

Improves UX: users know WHY delete failed and HOW to fix
```
