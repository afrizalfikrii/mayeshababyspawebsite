import type { Service } from "@/types/api.types";

type ServiceLike = Pick<Service, "name" | "category" | "age_min_months" | "age_max_months">;

export function getServiceClassification(s?: ServiceLike | null): "Bayi" | "Anak" | "Ibu" {
  if (!s) return "Bayi";
  if (s.category === "mom_treatment" || (s.age_min_months !== null && s.age_min_months >= 216)) {
    return "Ibu";
  }
  if (s.age_min_months !== null && s.age_min_months >= 13) {
    return "Anak";
  }
  if (s.age_max_months !== null && s.age_max_months <= 12) {
    return "Bayi";
  }
  if (/kids|anak|1[-–]3\s*(th|tahun)|3[-–]4\s*(th|tahun)/i.test(s.name)) {
    return "Anak";
  }
  return "Bayi";
}

function formatMonthsEndpoint(months: number): string {
  if (months < 12) return `${months} Bulan`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem === 0 ? `${years} Tahun` : `${years} Tahun ${rem} Bulan`;
}

export function formatServiceAge(
  service: Pick<Service, "category" | "age_min_months" | "age_max_months">
): string {
  const min = service.age_min_months;
  const max = service.age_max_months;

  if (service.category === "mom_treatment" || (min !== null && min >= 216)) {
    return "Bunda";
  }
  if (min === null) return "Semua Usia";
  if (max === null) return "Dewasa";
  if (max <= 12) return `${min}–${max} Bulan`;

  const isCleanYearMin = min === 0 || min % 12 === 0 || min % 12 === 1;
  const isCleanYearMax = max % 12 === 0;
  if (isCleanYearMin && isCleanYearMax) {
    const minYears = min === 0 ? 0 : Math.floor(min / 12);
    const maxYears = max / 12;
    return `${minYears}–${maxYears} Tahun`;
  }

  return `${formatMonthsEndpoint(min)} – ${formatMonthsEndpoint(max)}`;
}
