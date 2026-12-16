"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, ChevronDown, CirclePlus, Edit3, ImagePlus, MapPin, Plus, Search, Ticket, Trash2, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EventPetugasPanel from "@/components/admin/EventPetugasPanel";
import { useAuth } from "@/contexts/AuthContext";
import {
  deleteAdminEvent,
  deleteTicketCategory,
  fetchArtists,
  fetchEvents,
  formatRupiah,
  formatTanggal,
  getImageUrl,
  saveAdminEvent,
  saveTicketCategory,
  setAdminEventStatus,
  type Artis,
  type EventItem,
  type KategoriTiket,
} from "@/utils/api";
import { KATEGORI } from "@/utils/kategori";
import { LAYOUT_OPTIONS } from "@/utils/venueLayouts";
import { AREA_OPTIONS, areaLabel } from "@/components/ui/VenueMap";
import { kotaOf, kotaOptions } from "@/utils/kota";

type EventDraft = { nama_event: string; deskripsi: string; tanggal: string; lokasi: string; kota: string; artis_ids: number[]; venue_layout: string; kategori_event: string; status: string };
type TicketDraft = { nama_kelas: string; harga: string; kuota: string; area: string };

const emptyEvent: EventDraft = { nama_event: "", deskripsi: "", tanggal: "", lokasi: "", kota: "", artis_ids: [], venue_layout: "", kategori_event: "", status: "aktif" };
const emptyTicket: TicketDraft = { nama_kelas: "", harga: "", kuota: "", area: "" };

// Pilihan status event (nilai = kolom events.status)
const STATUS_OPTIONS = [
  { value: "aktif", label: "Dijual" },
  { value: "ditutup", label: "Ditutup" },
  { value: "draft", label: "Draft (belum tampil)" },
  { value: "selesai", label: "Selesai" },
];

// Status di database: draft | aktif | ditutup | selesai
const statusMeta: Record<string, { label: string; className: string }> = {
  aktif: { label: "Dijual", className: "bg-emerald-50 text-emerald-800" },
  ditutup: { label: "Ditutup", className: "bg-gray-100 text-gray-600" },
  draft: { label: "Draft", className: "bg-amber-50 text-amber-800" },
  selesai: { label: "Selesai", className: "bg-slate-100 text-slate-600" },
};

// Jadwal acara selalu WIB (UTC+7), sama dengan halaman User dan aturan penjualan di backend,
// apa pun zona waktu browser admin.
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function toDateTimeInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 16);
}

function fromDateTimeInput(value: string) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+07:00` : value;
}

export default function AdminEvents() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [artists, setArtists] = useState<Artis[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingArtists, setLoadingArtists] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [eventDialog, setEventDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [eventDraft, setEventDraft] = useState<EventDraft>(emptyEvent);
  const [poster, setPoster] = useState<File | null>(null);
  const [ticketDialog, setTicketDialog] = useState(false);
  const [editingTicket, setEditingTicket] = useState<KategoriTiket | null>(null);
  const [ticketDraft, setTicketDraft] = useState<TicketDraft>(emptyTicket);
  const [deletingTicketId, setDeletingTicketId] = useState<number | null>(null);
  const [selectedTickets, setSelectedTickets] = useState<Set<number>>(new Set());
  const [isDeletingMultiple, setIsDeletingMultiple] = useState(false);
  const [selectedEvents, setSelectedEvents] = useState<Set<number>>(new Set());
  const [isDeletingMultipleEvents, setIsDeletingMultipleEvents] = useState(false);
  const [showForceDeleteDialog, setShowForceDeleteDialog] = useState(false);
  const [forceDeleteEventIds, setForceDeleteEventIds] = useState<number[]>([]);

  async function loadData() {
    const [eventData, artistData] = await Promise.all([fetchEvents(), fetchArtists()]);
    setEvents(eventData);
    setArtists(artistData);
    setSelectedId((current) => eventData.some((event) => event.id === current) ? current : eventData[0]?.id ?? null);
    setSelectedTickets(new Set()); // Clear selection saat reload
    setSelectedEvents(new Set()); // Clear event selection saat reload
  }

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

    let cancelled = false;
    Promise.all([fetchEvents(), fetchArtists()])
      .then(([eventData, artistData]) => {
        if (cancelled) return;
        setEvents(eventData);
        setArtists(artistData);
        setSelectedId((current) => eventData.some((event) => event.id === current) ? current : eventData[0]?.id ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Data acara gagal dimuat.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [authLoading, router, user]);

  const selectedEvent = events.find((event) => event.id === selectedId) ?? null;
  const filteredEvents = events.filter((event) =>
    `${event.nama_event} ${event.lokasi} ${event.artis?.nama ?? ""}`.toLowerCase().includes(search.toLowerCase())
  );

  async function openNewEvent() {
    setError(null);
    setLoadingArtists(true);
    try {
      const artistData = await fetchArtists();
      setArtists(artistData);
      setEditingEvent(null);
      setEventDraft({ ...emptyEvent, artis_ids: [] });
      setPoster(null);
      setEventDialog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Daftar artis gagal dimuat.");
    } finally {
      setLoadingArtists(false);
    }
  }

  function openEditEvent(event: EventItem) {
    setEditingEvent(event);
    setEventDraft({
      nama_event: event.nama_event,
      deskripsi: event.deskripsi ?? "",
      tanggal: toDateTimeInput(event.tanggal),
      lokasi: event.lokasi,
      // event lama yang kolomnya masih kosong: isi dengan tebakan supaya admin tinggal mengecek
      kota: event.kota ?? kotaOf(event) ?? "",
      artis_ids: (event as any).artis_lineup?.map((a: Artis) => a.id) || (event.artis_id ? [event.artis_id] : []),
      venue_layout: event.venue_layout ?? "",
      kategori_event: event.kategori_event ?? "",
      status: event.status,
    });
    setPoster(null);
    setEventDialog(true);
    setError(null);
  }

  async function submitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const body = new FormData();
    Object.entries(eventDraft).forEach(([key, value]) => {
      if (key === "artis_ids") {
        body.append("artis_ids", JSON.stringify(value));
      } else {
        body.append(key, key === "tanggal" ? fromDateTimeInput(value as string) : String(value));
      }
    });
    if (poster) body.append("poster", poster);

    try {
      const saved = await saveAdminEvent(editingEvent?.id ?? null, body);
      await loadData();
      setSelectedId(saved.id);
      setEventDialog(false);
      setNotice(editingEvent ? "Perubahan acara tersimpan." : "Acara baru berhasil dibuat.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Acara gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function changeEventStatus(event: EventItem) {
    setError(null);
    const isActive = event.status === "aktif";
    try {
      // "tutup" / "buka" = nama aksi endpoint (PATCH /:id/tutup | /:id/buka), bukan nilai status di database
      await setAdminEventStatus(event.id, isActive ? "tutup" : "buka");
      await loadData();
      setNotice(isActive ? "Penjualan tiket ditutup." : "Penjualan tiket dibuka kembali.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status acara gagal diubah.");
    }
  }

  async function removeEvent(event: EventItem) {
    if (!window.confirm(`Hapus acara “${event.nama_event}”? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError(null);
    try {
      await deleteAdminEvent(event.id);
      await loadData();
      setNotice("Acara berhasil dihapus.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Acara gagal dihapus.");
    }
  }

  function toggleEventSelection(eventId: number) {
    setSelectedEvents((prev) => {
      const next = new Set(prev);
      if (next.has(eventId)) {
        next.delete(eventId);
      } else {
        next.add(eventId);
      }
      return next;
    });
  }

  function toggleSelectAllEvents() {
    const allEventIds = filteredEvents.map((e) => e.id);
    
    if (selectedEvents.size === allEventIds.length && allEventIds.length > 0) {
      // Deselect all
      setSelectedEvents(new Set());
    } else {
      // Select all (filtered events only)
      setSelectedEvents(new Set(allEventIds));
    }
  }

  async function deleteSelectedEvents() {
    if (selectedEvents.size === 0) return;

    const eventsToDelete = events.filter((e) => selectedEvents.has(e.id));
    const count = selectedEvents.size;
    const names = eventsToDelete.map((e) => e.nama_event).join(', ');
    
    if (!window.confirm(`Hapus ${count} acara?\n\n${names}\n\nTindakan ini tidak dapat dibatalkan dan akan menghapus semua tiket terkait.`)) return;

    setError(null);
    setNotice(null);
    setIsDeletingMultipleEvents(true);

    let successCount = 0;
    let upcomingEvents: string[] = []; // Event upcoming dengan pesanan
    let connectedEvents: string[] = []; // Event dengan FK constraint
    let otherErrors: Array<{ name: string; reason: string }> = [];

    for (const eventId of Array.from(selectedEvents)) {
      try {
        console.log('[DEBUG] Menghapus acara ID:', eventId);
        await deleteAdminEvent(eventId);
        successCount++;
      } catch (err) {
        const event = eventsToDelete.find((e) => e.id === eventId);
        const eventName = event?.nama_event ?? `ID ${eventId}`;
        const errorMessage = err instanceof Error ? err.message : String(err);
        
        console.error('[ERROR] Gagal menghapus acara ID', eventId, ':', err);
        
        // Categorize errors
        if (errorMessage.includes('belum selesai') || errorMessage.includes('dan belum')) {
          upcomingEvents.push(eventName);
        } else if (errorMessage.includes('terhubung dengan data lain') || errorMessage.includes('masih terhubung')) {
          connectedEvents.push(eventName);
        } else {
          otherErrors.push({ name: eventName, reason: errorMessage });
        }
      }
    }

    await loadData();
    setIsDeletingMultipleEvents(false);

    // Build friendly notification message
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
    
    // Collect event IDs that failed due to FK constraint (can be force deleted)
    const forceDeleteCandidates = eventsToDelete
      .filter(e => connectedEvents.includes(e.nama_event))
      .map(e => e.id);
    
    if (successCount === count) {
      // All success
      setNotice(finalMessage);
    } else if (successCount > 0) {
      // Partial success - show as warning (amber)
      setNotice(finalMessage);
    } else {
      // All failed
      setError(finalMessage);
    }

    // Show force delete button if there are FK constraint errors
    if (forceDeleteCandidates.length > 0) {
      setForceDeleteEventIds(forceDeleteCandidates);
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function forceDeleteEvents() {
    if (forceDeleteEventIds.length === 0) return;

    const eventsToDelete = events.filter((e) => forceDeleteEventIds.includes(e.id));
    const names = eventsToDelete.map((e) => e.nama_event).join(', ');

    setShowForceDeleteDialog(false);
    setError(null);
    setNotice(null);
    setIsDeletingMultipleEvents(true);

    let successCount = 0;
    let failedEvents: string[] = [];

    for (const eventId of forceDeleteEventIds) {
      try {
        console.log('[DEBUG] Force deleting event ID:', eventId);
        // Use deleteAdminEvent with force parameter
        await deleteAdminEvent(eventId, true); // Pass force=true
        successCount++;
      } catch (err) {
        console.error('[ERROR] Force delete failed:', err);
        const event = eventsToDelete.find((e) => e.id === eventId);
        failedEvents.push(event?.nama_event ?? `ID ${eventId}`);
      }
    }

    await loadData();
    setIsDeletingMultipleEvents(false);
    setForceDeleteEventIds([]);

    if (failedEvents.length === 0) {
      setNotice(`✅ ${successCount} acara berhasil dihapus (force delete).`);
    } else {
      setError(`${successCount} berhasil, ${failedEvents.length} gagal: ${failedEvents.join(', ')}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openForceDeleteDialog(eventIds: number[]) {
    setForceDeleteEventIds(eventIds);
    setShowForceDeleteDialog(true);
  }

  function openNewTicket() {
    setEditingTicket(null);
    setTicketDraft(emptyTicket);
    setTicketDialog(true);
    setError(null);
  }

  function openEditTicket(ticket: KategoriTiket) {
    setEditingTicket(ticket);
    setTicketDraft({ nama_kelas: ticket.nama_kelas, harga: String(ticket.harga), kuota: String(ticket.kuota), area: ticket.area ?? "" });
    setTicketDialog(true);
    setError(null);
  }

  async function submitTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedEvent) return;
    setSaving(true);
    setError(null);
    try {
      await saveTicketCategory(selectedEvent.id, editingTicket?.id ?? null, {
        nama_kelas: ticketDraft.nama_kelas,
        harga: Number(ticketDraft.harga),
        kuota: Number(ticketDraft.kuota),
        area: ticketDraft.area,
      });
      await loadData();
      setTicketDialog(false);
      setNotice(editingTicket ? "Kategori tiket diperbarui." : "Kategori tiket ditambahkan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kategori tiket gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function removeTicket(ticket: KategoriTiket) {
    // Cek apakah tiket sudah ada yang terjual
    if (ticket.terjual > 0) {
      setError(`Kategori tiket "${ticket.nama_kelas}" tidak bisa dihapus karena sudah ada ${ticket.terjual} tiket yang terjual.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!window.confirm(`Hapus kategori tiket ${ticket.nama_kelas}?\n\nTindakan ini tidak dapat dibatalkan.`)) return;
    
    setError(null);
    setNotice(null);
    setDeletingTicketId(ticket.id);
    
    try {
      console.log('[DEBUG] Menghapus kategori tiket ID:', ticket.id);
      await deleteTicketCategory(ticket.id);
      console.log('[DEBUG] Kategori tiket berhasil dihapus, reload data...');
      await loadData();
      setNotice(`Kategori tiket "${ticket.nama_kelas}" berhasil dihapus.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('[ERROR] Gagal menghapus kategori tiket:', err);
      const errorMessage = err instanceof Error ? err.message : "Kategori tiket gagal dihapus.";
      setError(errorMessage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setDeletingTicketId(null);
    }
  }

  function toggleTicketSelection(ticketId: number) {
    setSelectedTickets((prev) => {
      const next = new Set(prev);
      if (next.has(ticketId)) {
        next.delete(ticketId);
      } else {
        next.add(ticketId);
      }
      return next;
    });
  }

  function toggleSelectAll() {
    if (!selectedEvent?.kategori_tiket) return;
    
    const allTicketIds = selectedEvent.kategori_tiket.map((t) => t.id);
    
    if (selectedTickets.size === allTicketIds.length) {
      // Deselect all
      setSelectedTickets(new Set());
    } else {
      // Select all
      setSelectedTickets(new Set(allTicketIds));
    }
  }

  async function deleteSelectedTickets() {
    if (selectedTickets.size === 0) return;
    if (!selectedEvent?.kategori_tiket) return;

    // Validasi: cek apakah ada yang sudah terjual
    const ticketsToDelete = selectedEvent.kategori_tiket.filter((t) => selectedTickets.has(t.id));
    const soldTickets = ticketsToDelete.filter((t) => t.terjual > 0);

    if (soldTickets.length > 0) {
      setError(`Tidak bisa menghapus ${soldTickets.length} kategori tiket yang sudah terjual: ${soldTickets.map((t) => t.nama_kelas).join(', ')}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const count = selectedTickets.size;
    const names = ticketsToDelete.map((t) => t.nama_kelas).join(', ');
    
    if (!window.confirm(`Hapus ${count} kategori tiket?\n\n${names}\n\nTindakan ini tidak dapat dibatalkan.`)) return;

    setError(null);
    setNotice(null);
    setIsDeletingMultiple(true);

    let successCount = 0;
    let failedTickets: string[] = [];

    for (const ticketId of Array.from(selectedTickets)) {
      try {
        console.log('[DEBUG] Menghapus kategori tiket ID:', ticketId);
        await deleteTicketCategory(ticketId);
        successCount++;
      } catch (err) {
        console.error('[ERROR] Gagal menghapus tiket ID', ticketId, ':', err);
        const ticket = ticketsToDelete.find((t) => t.id === ticketId);
        failedTickets.push(ticket?.nama_kelas ?? `ID ${ticketId}`);
      }
    }

    await loadData();
    setIsDeletingMultiple(false);

    if (failedTickets.length === 0) {
      setNotice(`${successCount} kategori tiket berhasil dihapus.`);
    } else {
      setError(`${successCount} berhasil dihapus, ${failedTickets.length} gagal: ${failedTickets.join(', ')}`);
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Zona yang ada pada denah venue event terpilih; area yang sudah tersimpan tapi tidak ada di denah tetap ditampilkan

  if (authLoading || !user || user.role !== "admin") return <main className="min-h-screen bg-[#F7FAF8]" />;

  return (
    <AdminShell active="events" userName={user.nama} onLogout={logout}>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7791F]">KATALOG</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">Acara & tiket</h2>
          <p className="mt-2 text-sm text-[#6B7280]">Atur jadwal acara, penjualan, harga, dan kuota.</p>
        </div>
        <button type="button" disabled={loadingArtists} onClick={openNewEvent} className="flex w-fit items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-3 text-sm font-bold text-white hover:bg-[#0D625B] disabled:cursor-wait disabled:opacity-70">{loadingArtists ? "Memuat artis..." : <><Plus size={17} /> Buat acara</>}</button>
      </div>

      {notice && <div role="status" className="mb-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span className="whitespace-pre-line">{notice}</span><button type="button" aria-label="Tutup notifikasi" onClick={() => setNotice(null)}><X size={16} /></button></div>}
      {error && !eventDialog && !ticketDialog && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="whitespace-pre-line">{error}</span>
          {forceDeleteEventIds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowForceDeleteDialog(true)}
              className="mt-3 flex items-center gap-2 rounded-md bg-[#991B1B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#7F1D1D]"
            >
              <Trash2 size={14} />
              Force Delete {forceDeleteEventIds.length} Acara (Hapus Paksa + Data Terkait)
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.92fr)]">
        <section className="min-w-0">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 className="text-lg font-bold">Daftar acara</h3><p className="mt-1 text-sm text-[#6B7280]">{events.length} acara tersimpan</p></div>
            <label className="flex h-10 items-center gap-2 rounded-lg border border-[#D8DEDA] bg-white px-3 text-[#6B7280] focus-within:border-[#0F766E]">
              <Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari acara" className="w-full bg-transparent text-sm outline-none sm:w-48" />
            </label>
          </div>

          {/* Bulk Actions untuk Events */}
          {filteredEvents.length > 0 && (
            <div className="mb-3 flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white px-4 py-3">
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={selectedEvents.size === filteredEvents.length && filteredEvents.length > 0}
                    onChange={toggleSelectAllEvents}
                    className="h-4 w-4 rounded border-gray-300 text-[#0F766E] focus:ring-2 focus:ring-[#0F766E] focus:ring-offset-0"
                  />
                  <span className="text-[#374151]">
                    {selectedEvents.size > 0 ? `${selectedEvents.size} dipilih` : 'Pilih semua'}
                  </span>
                </label>
              </div>
              
              {selectedEvents.size > 0 && (
                <button
                  type="button"
                  onClick={deleteSelectedEvents}
                  disabled={isDeletingMultipleEvents}
                  className="flex items-center gap-2 rounded-md bg-[#B91C1C] px-3 py-2 text-sm font-semibold text-white hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isDeletingMultipleEvents ? (
                    <>
                      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Menghapus...
                    </>
                  ) : (
                    <>
                      <Trash2 size={15} />
                      Hapus {selectedEvents.size} acara
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {loading ? <div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-lg bg-white" />)}</div> : filteredEvents.length ? (
            <div className="space-y-3">
              {filteredEvents.map((event) => {
                const posterUrl = getImageUrl(event.poster);
                const isEventSelected = event.id === selectedEvent?.id;
                const isChecked = selectedEvents.has(event.id);
                const meta = statusMeta[event.status] ?? statusMeta.draft;
                const canToggleSales = event.status === "aktif" || event.status === "ditutup" || event.status === "draft";
                
                return (
                  <article key={event.id} className={`rounded-lg border bg-white p-4 transition-colors ${isChecked ? 'bg-[#F0FDF9]' : ''} ${isEventSelected ? "border-[#0F766E] shadow-[0_0_0_1px_#0F766E]" : "border-[#E5E7EB] hover:border-[#A7C7C0]"}`}>
                    <div className="flex gap-3">
                      <label className="flex shrink-0 cursor-pointer items-center pt-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleEventSelection(event.id)}
                          disabled={isDeletingMultipleEvents}
                          className="h-4 w-4 rounded border-gray-300 text-[#0F766E] focus:ring-2 focus:ring-[#0F766E] focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </label>
                      <button type="button" onClick={() => setSelectedId(event.id)} aria-label={`Pilih ${event.nama_event}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-[#E8F3EF]">
                        {posterUrl ? <Image src={posterUrl} alt="" fill unoptimized sizes="64px" className="object-cover" /> : <CalendarDays className="absolute inset-0 m-auto text-[#0F766E]" size={22} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <button type="button" onClick={() => setSelectedId(event.id)} className="block max-w-full truncate text-left font-bold hover:text-[#0F766E]">{event.nama_event}</button>
                        <p className="mt-1 flex items-center gap-1 truncate text-xs text-[#6B7280]"><CalendarDays size={13} />{formatTanggal(event.tanggal)} <span aria-hidden="true">·</span><MapPin size={13} />{event.lokasi}</p>
                        <p className="mt-1 truncate text-xs text-[#6B7280]">{event.artis?.nama ?? artists.find((artist) => artist.id === event.artis_id)?.nama ?? "Artis"} · {event.kategori_tiket?.length ?? 0} kategori tiket</p>
                      </div>
                      <span className={`h-fit shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.className}`}>{meta.label}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EEF0EF] pt-3">
                      <button type="button" onClick={() => setSelectedId(event.id)} className="mr-auto flex items-center gap-1 text-xs font-semibold text-[#0F766E]">Kelola tiket <ChevronDown size={14} /></button>
                      <button type="button" onClick={() => openEditEvent(event)} className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#475569] hover:bg-gray-100"><Edit3 size={14} /> Edit</button>
                      {canToggleSales && <button type="button" onClick={() => void changeEventStatus(event)} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#ECFDF5]">{event.status === "aktif" ? "Tutup penjualan" : "Buka penjualan"}</button>}
                      <button type="button" aria-label={`Hapus ${event.nama_event}`} onClick={() => void removeEvent(event)} className="rounded-md p-1.5 text-[#B91C1C] hover:bg-red-50"><Trash2 size={15} /></button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : <div className="rounded-lg border border-dashed border-[#C9D2CD] bg-white px-5 py-12 text-center"><CalendarDays className="mx-auto text-[#8CA59A]" size={24} /><p className="mt-3 font-semibold">{search ? "Acara tidak ditemukan" : "Belum ada acara"}</p><p className="mt-1 text-sm text-[#6B7280]">{search ? "Coba kata pencarian lain." : "Buat acara pertama untuk mulai menjual tiket."}</p></div>}
        </section>

        <section className="min-w-0">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#B7791F]">INVENTARIS</p>
              <h3 className="mt-1 text-lg font-bold">Kategori tiket</h3>
            </div>
            <button type="button" disabled={!selectedEvent} onClick={openNewTicket} className="flex items-center gap-1.5 rounded-lg border border-[#B7D3CB] bg-white px-3 py-2 text-sm font-bold text-[#0F766E] hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-50">
              <CirclePlus size={16} /> Tambah
            </button>
          </div>
          
          {selectedEvent ? (
            <>
              {/* Bulk Actions */}
              {selectedEvent.kategori_tiket && selectedEvent.kategori_tiket.length > 0 && (
                <div className="mb-3 flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white px-4 py-3">
                  <div className="flex items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                      <input
                        type="checkbox"
                        checked={selectedTickets.size === selectedEvent.kategori_tiket.length && selectedEvent.kategori_tiket.length > 0}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-gray-300 text-[#0F766E] focus:ring-2 focus:ring-[#0F766E] focus:ring-offset-0"
                      />
                      <span className="text-[#374151]">
                        {selectedTickets.size > 0 ? `${selectedTickets.size} dipilih` : 'Pilih semua'}
                      </span>
                    </label>
                  </div>
                  
                  {selectedTickets.size > 0 && (
                    <button
                      type="button"
                      onClick={deleteSelectedTickets}
                      disabled={isDeletingMultiple}
                      className="flex items-center gap-2 rounded-md bg-[#B91C1C] px-3 py-2 text-sm font-semibold text-white hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isDeletingMultiple ? (
                        <>
                          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Menghapus...
                        </>
                      ) : (
                        <>
                          <Trash2 size={15} />
                          Hapus {selectedTickets.size} tiket
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="border-b border-[#E5E7EB] bg-[#F4F8F6] px-4 py-3">
                  <p className="truncate text-sm font-bold">{selectedEvent.nama_event}</p>
                  <p className="mt-1 truncate text-xs text-[#6B7280]">{selectedEvent.lokasi}{kotaOf(selectedEvent) ? `, ${kotaOf(selectedEvent)}` : ""}</p>
                  <p className="mt-1 text-xs text-[#6B7280]">Pilih acara lain dari daftar untuk mengubah inventaris.</p>
                </div>
                {selectedEvent.kategori_tiket?.length ? (
                  <div className="divide-y divide-[#EEF0EF]">
                    {selectedEvent.kategori_tiket.map((ticket) => {
                      const remaining = ticket.kuota - ticket.terjual;
                      const isSelected = selectedTickets.has(ticket.id);
                      const isDisabled = deletingTicketId === ticket.id || isDeletingMultiple;
                      
                      return (
                        <div key={ticket.id} className={`flex items-center gap-3 px-4 py-4 transition-colors ${isSelected ? 'bg-[#F0FDF9]' : ''}`}>
                          <label className="flex shrink-0 cursor-pointer items-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleTicketSelection(ticket.id)}
                              disabled={isDisabled}
                              className="h-4 w-4 rounded border-gray-300 text-[#0F766E] focus:ring-2 focus:ring-[#0F766E] focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          </label>
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EAF4F0] text-[#0F766E]">
                            <Ticket size={17} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold">{ticket.nama_kelas}</p>
                            <p className="mt-1 text-xs text-[#6B7280]">{formatRupiah(ticket.harga)} · {ticket.terjual} terjual · {areaLabel(ticket.area) ?? "Otomatis"}</p>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E7ECE9]">
                              <div className="h-full rounded-full bg-[#0F766E]" style={{ width: `${ticket.kuota ? Math.min(100, (ticket.terjual / ticket.kuota) * 100) : 0}%` }} />
                            </div>
                            <p className="mt-1 text-[11px] text-[#6B7280]">Sisa {remaining.toLocaleString("id-ID")} dari {ticket.kuota.toLocaleString("id-ID")}</p>
                          </div>
                          <div className="flex shrink-0">
                            <button
                              type="button"
                              aria-label={`Edit ${ticket.nama_kelas}`}
                              onClick={() => openEditTicket(ticket)}
                              disabled={isDisabled}
                              className="rounded-md p-2 text-[#475569] hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${ticket.nama_kelas}`}
                              onClick={() => void removeTicket(ticket)}
                              disabled={isDisabled}
                              className="rounded-md p-2 text-[#B91C1C] hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingTicketId === ticket.id ? (
                                <span className="inline-block h-[15px] w-[15px] animate-spin rounded-full border-2 border-[#B91C1C] border-t-transparent" />
                              ) : (
                                <Trash2 size={15} />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-4 py-12 text-center">
                    <Ticket className="mx-auto text-[#8CA59A]" size={24} />
                    <p className="mt-3 text-sm font-semibold">Belum ada kategori tiket</p>
                    <p className="mt-1 text-xs text-[#6B7280]">Tambahkan kelas dan kuota untuk acara ini.</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-[#C9D2CD] bg-white px-5 py-12 text-center text-sm text-[#6B7280]">
              Pilih atau buat acara untuk mengelola tiket.
            </div>
          )}
          {selectedEvent && <EventPetugasPanel key={selectedEvent.id} eventId={selectedEvent.id} eventName={selectedEvent.nama_event} />}
        </section>
      </div>

      {eventDialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12231F]/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEventDialog(false); }}>
        <form onSubmit={submitEvent} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E7EB] bg-white px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#B7791F]">ACARA</p><h3 className="mt-1 text-lg font-bold">{editingEvent ? "Edit acara" : "Buat acara"}</h3></div><button type="button" aria-label="Tutup" onClick={() => setEventDialog(false)} className="rounded-md p-2 hover:bg-gray-100"><X size={18} /></button></div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <label className="sm:col-span-2 text-sm font-semibold">Nama acara<input required value={eventDraft.nama_event} onChange={(event) => setEventDraft({ ...eventDraft, nama_event: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" /></label>
            <label className="text-sm font-semibold">Tanggal dan waktu (WIB)<input required type="datetime-local" value={eventDraft.tanggal} onChange={(event) => setEventDraft({ ...eventDraft, tanggal: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" /></label>
            <div className="text-sm font-semibold">
              <label>Artis (opsional)</label>
              <div className="mt-1.5 min-h-[42px] flex flex-wrap gap-2 rounded-md border border-[#D8DEDA] bg-white px-3 py-2 focus-within:border-[#0F766E]">
                {eventDraft.artis_ids.map(id => {
                  const artist = artists.find(a => a.id === id);
                  return artist ? (
                    <span key={id} className="inline-flex items-center gap-1 rounded-full bg-[#EAF4F0] px-2.5 py-1 text-xs font-semibold text-[#0F766E]">
                      {artist.nama}
                      <button
                        type="button"
                        onClick={() => setEventDraft({ ...eventDraft, artis_ids: eventDraft.artis_ids.filter(aid => aid !== id) })}
                        className="rounded-full hover:bg-[#D1E7DD]"
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ) : null;
                })}
                <select
                  value=""
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    if (id && !eventDraft.artis_ids.includes(id)) {
                      setEventDraft({ ...eventDraft, artis_ids: [...eventDraft.artis_ids, id] });
                    }
                    e.target.value = "";
                  }}
                  className="flex-1 min-w-[120px] border-0 bg-transparent py-0 text-sm outline-none"
                >
                  <option value="">+ Tambah artis</option>
                  {artists
                    .filter(a => !eventDraft.artis_ids.includes(a.id))
                    .map((artist) => (
                      <option key={artist.id} value={artist.id}>{artist.nama}</option>
                    ))}
                </select>
              </div>
              <span className="mt-1 block text-xs font-normal text-[#6B7280]">
                {eventDraft.kategori_event === "Festival" || eventDraft.kategori_event === "Workshop" || eventDraft.kategori_event === "Seminar"
                  ? "Artis tidak wajib untuk kategori ini. Kosongkan jika lineup belum pasti."
                  : "Pilih satu atau lebih artis yang akan tampil."}
              </span>
              {artists.length === 0 && (
                <span className="mt-1 block text-xs font-normal text-amber-700">Tambahkan data artis terlebih dahulu.</span>
              )}
            </div>
            <label className="text-sm font-semibold">Lokasi<input required placeholder="Nama venue" value={eventDraft.lokasi} onChange={(event) => setEventDraft({ ...eventDraft, lokasi: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" /></label>
            <label className="text-sm font-semibold">Kota<input required list="daftar-kota" placeholder="Contoh: Jakarta" maxLength={80} value={eventDraft.kota} onChange={(event) => setEventDraft({ ...eventDraft, kota: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" /><datalist id="daftar-kota">{kotaOptions(events).map((option) => <option key={option.slug} value={option.label} />)}</datalist><span className="mt-1 block text-xs font-normal text-[#6B7280]">Dipakai filter lokasi di navbar. Pilih dari daftar supaya penulisannya seragam.</span></label>
            <label className="text-sm font-semibold">Kategori acara<select value={eventDraft.kategori_event} onChange={(event) => setEventDraft({ ...eventDraft, kategori_event: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] bg-white px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]"><option value="">Belum dikategorikan</option>{KATEGORI.map((item) => <option key={item.slug} value={item.label}>{item.label}</option>)}</select><span className="mt-1 block text-xs font-normal text-[#6B7280]">Menentukan halaman kategori tempat acara tampil.</span></label>
            <label className="text-sm font-semibold">Status penjualan<select value={eventDraft.status} onChange={(event) => setEventDraft({ ...eventDraft, status: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] bg-white px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]">{STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><span className="mt-1 block text-xs font-normal text-[#6B7280]">Hanya status Dijual yang bisa dibeli, online maupun offline.</span></label>
            <label className="sm:col-span-2 text-sm font-semibold">Denah venue<select value={eventDraft.venue_layout} onChange={(event) => setEventDraft({ ...eventDraft, venue_layout: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] bg-white px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]"><option value="">Otomatis (dibentuk dari kategori tiket)</option>{LAYOUT_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><span className="mt-1 block text-xs font-normal text-[#6B7280]">Denah mengikuti kategori tiket. Kategori termahal otomatis ditempatkan paling dekat panggung.</span></label>
            <label className="sm:col-span-2 text-sm font-semibold">Deskripsi<textarea rows={4} value={eventDraft.deskripsi} onChange={(event) => setEventDraft({ ...eventDraft, deskripsi: event.target.value })} className="mt-1.5 w-full resize-y rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" /></label>
            <label className="sm:col-span-2 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#B7C8BF] p-3 text-sm text-[#475569]"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#EAF4F0] text-[#0F766E]"><ImagePlus size={18} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Poster acara</span><span className="block truncate text-xs text-[#6B7280]">{poster?.name ?? "PNG, JPG, WEBP hingga 5 MB"}</span></span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => setPoster(event.target.files?.[0] ?? null)} className="sr-only" /></label>
            {error && <p role="alert" className="sm:col-span-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </div>
          <div className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4"><button type="button" onClick={() => setEventDialog(false)} className="rounded-md px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-gray-100">Batal</button><button type="submit" disabled={saving} className="flex items-center gap-2 rounded-md bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-60">{saving ? "Menyimpan..." : <><Check size={16} /> Simpan acara</>}</button></div>
        </form>
      </div>}

      {ticketDialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12231F]/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setTicketDialog(false); }}>
        <form onSubmit={submitTicket} className="w-full max-w-md rounded-xl bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#B7791F]">{selectedEvent?.nama_event}</p><h3 className="mt-1 text-lg font-bold">{editingTicket ? "Edit kategori tiket" : "Kategori tiket baru"}</h3></div><button type="button" aria-label="Tutup" onClick={() => setTicketDialog(false)} className="rounded-md p-2 hover:bg-gray-100"><X size={18} /></button></div>
          <div className="space-y-4 p-5">
            <label className="block text-sm font-semibold">Nama kelas<input required value={ticketDraft.nama_kelas} onChange={(event) => setTicketDraft({ ...ticketDraft, nama_kelas: event.target.value })} placeholder="Contoh: Festival" className="mt-1.5 w-full rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" /></label>
            <label className="block text-sm font-semibold">Harga<input required type="number" min="0" step="1000" value={ticketDraft.harga} onChange={(event) => setTicketDraft({ ...ticketDraft, harga: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" /></label>
            <label className="block text-sm font-semibold">Kuota<input required type="number" min={editingTicket?.terjual ?? 1} step="1" value={ticketDraft.kuota} onChange={(event) => setTicketDraft({ ...ticketDraft, kuota: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]" />{editingTicket && <span className="mt-1 block text-xs font-normal text-[#6B7280]">Minimal kuota {editingTicket.terjual}, sesuai jumlah tiket terjual.</span>}</label>
            <label className="block text-sm font-semibold">Posisi di denah<select value={ticketDraft.area} onChange={(event) => setTicketDraft({ ...ticketDraft, area: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#D8DEDA] bg-white px-3 py-2.5 font-normal outline-none focus:border-[#0F766E]"><option value="">Otomatis (harga termahal paling dekat panggung)</option>{AREA_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><span className="mt-1 block text-xs font-normal text-[#6B7280]">Biarkan otomatis agar urutan mengikuti harga. Pilih zona hanya bila ingin menempatkannya manual; satu zona untuk satu kategori per acara.</span></label>
            {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </div>
          <div className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4"><button type="button" onClick={() => setTicketDialog(false)} className="rounded-md px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-gray-100">Batal</button><button type="submit" disabled={saving} className="rounded-md bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0D625B] disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan tiket"}</button></div>
        </form>
      </div>}

      {/* Force Delete Dialog */}
      {showForceDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12231F]/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForceDeleteDialog(false); }}>
          <div className="w-full max-w-md rounded-xl bg-white shadow-2xl">
            <div className="border-b border-[#E5E7EB] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                  <Trash2 className="text-[#B91C1C]" size={20} />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-[#B91C1C]">Force Delete (Hapus Paksa)</h3>
                  <p className="text-xs text-[#6B7280]">{forceDeleteEventIds.length} acara akan dihapus</p>
                </div>
              </div>
            </div>
            
            <div className="p-5">
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-semibold">⚠️ Peringatan:</p>
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>Semua <strong>pesanan</strong> akan dihapus (pending, lunas, ditolak)</li>
                  <li>Semua <strong>tiket QR code</strong> akan dihapus</li>
                  <li>Semua <strong>kategori tiket</strong> akan dihapus</li>
                  <li>Penugasan <strong>petugas</strong> akan dihapus</li>
                  <li><strong>Tidak dapat dibatalkan!</strong></li>
                </ul>
              </div>

              <p className="mt-4 text-sm text-[#374151]">
                Acara yang akan dihapus:
              </p>
              <ul className="mt-2 max-h-32 overflow-y-auto rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm">
                {events.filter(e => forceDeleteEventIds.includes(e.id)).map(event => (
                  <li key={event.id} className="flex items-start gap-2 py-1">
                    <span className="text-[#B91C1C]">•</span>
                    <span className="flex-1">{event.nama_event}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-md bg-red-50 p-3 text-xs text-red-800">
                <strong>Konfirmasi:</strong> Ketik <code className="rounded bg-red-200 px-1 py-0.5 font-mono">HAPUS PAKSA</code> untuk melanjutkan
              </div>

              <input
                type="text"
                placeholder="Ketik: HAPUS PAKSA"
                className="mt-3 w-full rounded-md border border-[#D8DEDA] px-3 py-2 text-sm outline-none focus:border-[#B91C1C]"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.currentTarget.value === 'HAPUS PAKSA') {
                    forceDeleteEvents();
                  }
                }}
              />
            </div>

            <div className="flex gap-2 border-t border-[#E5E7EB] px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  setShowForceDeleteDialog(false);
                  setForceDeleteEventIds([]);
                }}
                className="flex-1 rounded-md border border-[#D8DEDA] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={(e) => {
                  const input = e.currentTarget.parentElement?.previousElementSibling?.querySelector('input');
                  if (input && (input as HTMLInputElement).value === 'HAPUS PAKSA') {
                    forceDeleteEvents();
                  } else {
                    alert('Ketik "HAPUS PAKSA" untuk konfirmasi');
                  }
                }}
                disabled={isDeletingMultipleEvents}
                className="flex-1 rounded-md bg-[#B91C1C] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeletingMultipleEvents ? 'Menghapus...' : 'Hapus Paksa'}
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminShell>
  );
}
