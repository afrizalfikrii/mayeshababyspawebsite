import type { Reservation, ServiceCategory } from "@/types/api.types";

export type AdminSegment = "Bayi" | "Anak" | "Ibu";

export type ServiceFormState = {
  id?: number;
  name: string;
  description: string;
  duration_minutes: string;
  price: string;
  category: ServiceCategory;
  age_min_months: string;
  age_max_months: string;
  is_active: boolean;
};

export const DEFAULT_SERVICE_FORM: ServiceFormState = {
  name: "",
  description: "",
  duration_minutes: "",
  price: "",
  category: "baby_and_kids",
  age_min_months: "0",
  age_max_months: "12",
  is_active: true,
};

export const SERVICE_AGE_PRESETS = [
  { id: "baby_0_12", label: "Bayi (0–12 Bulan)", min: "0", max: "12", isMom: false },
  { id: "kids_1_3", label: "Anak (1–3 Tahun / 13–36 Bln)", min: "13", max: "36", isMom: false },
  { id: "kids_3_5", label: "Anak (3–5 Tahun / 37–60 Bln)", min: "37", max: "60", isMom: false },
  { id: "all_0_5", label: "Bayi & Anak (0–5 Tahun / 0–60 Bln)", min: "0", max: "60", isMom: false },
  { id: "mom", label: "Ibu / Dewasa (≥ 18 Tahun)", min: "216", max: "", isMom: true },
] as const;

export const getReservationClassification = (r: Reservation): AdminSegment => {
  const s = r.service;
  if (
    s?.category === "mom_treatment" ||
    (s?.age_min_months !== null && s?.age_min_months !== undefined && s.age_min_months >= 216)
  ) {
    return "Ibu";
  }
  if (
    (s?.age_min_months !== null && s?.age_min_months !== undefined && s.age_min_months >= 13) ||
    /kids|anak|1[-–]3\s*(th|tahun)|3[-–]4\s*(th|tahun)/i.test(s?.name ?? "")
  ) {
    return "Anak";
  }
  if (s?.age_max_months !== null && s?.age_max_months !== undefined && s.age_max_months <= 12) {
    return "Bayi";
  }
  if (r.baby_age != null && r.baby_age > 12) {
    return "Anak";
  }
  return "Bayi";
};

export const renderClassificationBadge = (cls: AdminSegment) => (
  <span className="inline-flex items-center text-xs px-2.5 py-0.5 rounded-md border border-[#E8DFD8] bg-[#F4EFE8] text-[#3A2622] font-semibold whitespace-nowrap">
    {cls}
  </span>
);

export const renderStatusBadge = (status: string) => {
  const config: Record<string, { bg: string; label: string }> = {
    pending: { bg: "bg-amber-50 text-amber-600 border-amber-100", label: "Belum Bayar" },
    waiting_verification: { bg: "bg-[#F9EBEF] text-[#9F285B] border-[#E8DFD8]", label: "Menunggu Verifikasi" },
    confirmed: { bg: "bg-emerald-50 text-emerald-600 border-emerald-100", label: "Dikonfirmasi" },
    cancelled: { bg: "bg-rose-50 text-rose-600 border-rose-100", label: "Dibatalkan" },
    completed: { bg: "bg-[#F7F3EE] text-[#6E5D58] border-[#E8DFD8]", label: "Selesai" },
  };
  const c = config[status] || { bg: "bg-[#F4EFE8] text-[#6E5D58] border-[#E8DFD8]", label: status };
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium inline-block ${c.bg}`}>
      {c.label}
    </span>
  );
};

export const getReservationDateStr = (r: Reservation): string => {
  if (r.reservation_date) return r.reservation_date.slice(0, 10);
  if (r.created_at) return r.created_at.slice(0, 10);
  return "";
};

export const formatLocalYMD = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const isPaidReservation = (r: Reservation): boolean =>
  r.status === "confirmed" || r.status === "completed";

export const getWaLinkFromPhone = (phone: string | null | undefined, message?: string): string => {
  if (!phone) return "-";
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.substring(1);
  }
  if (!cleaned) return "-";
  const textParam = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${cleaned}${textParam}`;
};
