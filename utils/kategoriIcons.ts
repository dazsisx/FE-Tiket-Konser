import {
  Drama,
  Frame,
  Guitar,
  Laugh,
  Lightbulb,
  Mic2,
  Music2,
  PartyPopper,
  Presentation,
  Sparkles,
  Trophy,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { KategoriSlug } from "@/utils/kategori";

/** Ikon tiap kategori. Dipakai navbar, landing page, dan halaman /kategori. Record = TypeScript menolak kategori tanpa ikon. */
export const KATEGORI_ICONS: Record<KategoriSlug, LucideIcon> = {
  konser: Music2,
  festival: PartyPopper,
  "musik-live": Mic2,
  akustik: Guitar,
  "stand-up-comedy": Laugh,
  "fan-meeting": Sparkles,
  teater: Drama,
  olahraga: Trophy,
  workshop: Lightbulb,
  seminar: Presentation,
  pameran: Frame,
  kuliner: Utensils,
};
