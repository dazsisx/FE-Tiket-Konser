import { redirect } from "next/navigation";

// Pemindaian tiket dipegang petugas gate (/admin/gate). Admin tidak lagi memindai.
export default function AdminScanRoute() {
  redirect("/admin");
}
