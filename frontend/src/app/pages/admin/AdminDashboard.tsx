import { useEffect, useState } from "react";
import {
  MagnifyingGlass as Search,
  X,
  ArrowsClockwise as RefreshCw,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  adminGetServices,
  adminCreateService,
  adminUpdateService,
  adminDeleteService,
  adminGetTherapists,
  adminCreateTherapist,
  adminUpdateTherapist,
  adminDeleteTherapist,
} from "@/services/service.service";
import {
  adminGetReservations,
  adminVerifyReservation,
  adminGetStats,
  adminRescheduleReservation,
} from "@/services/reservation.service";
import type { Reservation, Service, ServiceCategory, Therapist } from "@/types/api.types";
import { getServiceClassification } from "@/lib/serviceFormat";
import { exportReservationsToExcel } from "@/lib/exportExcel";
import {
  DEFAULT_SERVICE_FORM,
  formatLocalYMD,
  getReservationClassification,
  getReservationDateStr,
  getWaLinkFromPhone,
  isPaidReservation,
  type ServiceFormState,
} from "./adminHelpers";
import AdminStatsGrid from "./components/AdminStatsGrid";
import ReservationsTab from "./components/ReservationsTab";
import ServicesTab from "./components/ServicesTab";
import TherapistsTab from "./components/TherapistsTab";
import ReportsTab, { type FluctuationChartPoint, type RankedServiceItem } from "./components/ReportsTab";
import ReportPrintTemplate from "./components/ReportPrintTemplate";
import ProofVerificationModal from "./components/ProofVerificationModal";
import ServiceFormModal from "./components/ServiceFormModal";
import TherapistFormModal from "./components/TherapistFormModal";
import AdminRescheduleModal from "./components/AdminRescheduleModal";

export default function AdminDashboard() {
  const [activeMenu, setActiveMenu] = useState<"reservations" | "services" | "reports" | "therapists">("reservations");
  const [searchQuery, setSearchQuery] = useState("");

  // ── Reservations State ──────────────────────────────────────────────────────
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [resFilter, setResFilter] = useState<string>("all");
  const [isResLoading, setIsResLoading] = useState(false);
  const [selectedProof, setSelectedProof] = useState<Reservation | null>(null);
  const [proofImgError, setProofImgError] = useState(false);
  const [zoomedProofImage, setZoomedProofImage] = useState<string | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [reservationPage, setReservationPage] = useState(1);
  const RESERVATIONS_PER_PAGE = 10;

  // ── Services State ──────────────────────────────────────────────────────────
  const [services, setServices] = useState<Service[]>([]);
  const [serviceSegmentFilter, setServiceSegmentFilter] = useState<"all" | "Bayi" | "Anak" | "Ibu">("all");
  const [isServLoading, setIsServLoading] = useState(false);
  const [serviceModal, setServiceModal] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
    data: ServiceFormState | null;
  }>({ isOpen: false, mode: "create", data: null });

  // ── Reports & Analytics Filter State ────────────────────────────────────────
  const [reportPreset, setReportPreset] = useState<"all" | "today" | "week" | "month" | "year" | "custom">("all");
  const [reportStartDate, setReportStartDate] = useState<string>("");
  const [reportEndDate, setReportEndDate] = useState<string>("");
  const [reportSegment, setReportSegment] = useState<"all" | "Bayi" | "Anak" | "Ibu">("all");
  const [reportServiceId, setReportServiceId] = useState<string>("all");
  const [reportStatusFilter, setReportStatusFilter] = useState<"valid" | "all" | "completed" | "confirmed" | "cancelled">("all");
  const [chartTimeMode, setChartTimeMode] = useState<"monthly" | "daily">("monthly");
  const [chartYear, setChartYear] = useState<number>(new Date().getFullYear());
  const [topServicesSort, setTopServicesSort] = useState<"most" | "least">("most");
  const [showAllTopServices, setShowAllTopServices] = useState<boolean>(false);
  const [isExportingExcel, setIsExportingExcel] = useState<boolean>(false);

  // ── Reschedule Modal State ──────────────────────────────────────────────────
  const [rescheduleModal, setRescheduleModal] = useState<{
    isOpen: boolean;
    reservation: Reservation | null;
    date: string;
    time: string;
    notes: string;
  }>({ isOpen: false, reservation: null, date: "", time: "", notes: "" });
  const [isRescheduling, setIsRescheduling] = useState(false);

  // ── Therapists State ────────────────────────────────────────────────────────
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [isTherapistsLoading, setIsTherapistsLoading] = useState(false);
  const [therapistModal, setTherapistModal] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
    data: Partial<Therapist> | null;
  }>({ isOpen: false, mode: "create", data: null });

  // ── Stats State ─────────────────────────────────────────────────────────────
  const [stats, setStats] = useState({
    today_bookings: 0,
    total_customers: 0,
    completed_sessions: 0,
    total_revenue: 0,
  });

  // ── Fetch Data ──────────────────────────────────────────────────────────────
  const fetchStats = async () => {
    try {
      const data = await adminGetStats();
      setStats(data);
    } catch {
      // silent catch
    }
  };

  const fetchReservations = async () => {
    setIsResLoading(true);
    try {
      const data = await adminGetReservations();
      setReservations(data);
    } catch {
      toast.error("Gagal mengambil data reservasi.");
    } finally {
      setIsResLoading(false);
    }
  };

  const fetchServices = async () => {
    setIsServLoading(true);
    try {
      const data = await adminGetServices();
      setServices(data);
    } catch {
      toast.error("Gagal mengambil data layanan.");
    } finally {
      setIsServLoading(false);
    }
  };

  const fetchTherapists = async () => {
    setIsTherapistsLoading(true);
    try {
      const data = await adminGetTherapists();
      setTherapists(data);
    } catch {
      toast.error("Gagal mengambil data terapis.");
    } finally {
      setIsTherapistsLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
    fetchServices();
    fetchStats();
    fetchTherapists();
  }, []);

  // ── Report Helpers & Derived Metrics ────────────────────────────────────────
  const applyReportPreset = (preset: "all" | "today" | "week" | "month" | "year") => {
    setReportPreset(preset);
    const now = new Date();
    if (preset === "all") {
      setReportStartDate("");
      setReportEndDate("");
    } else if (preset === "today") {
      const todayStr = formatLocalYMD(now);
      setReportStartDate(todayStr);
      setReportEndDate(todayStr);
      setChartTimeMode("daily");
    } else if (preset === "week") {
      const endStr = formatLocalYMD(now);
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      setReportStartDate(formatLocalYMD(start));
      setReportEndDate(endStr);
      setChartTimeMode("daily");
    } else if (preset === "month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setReportStartDate(formatLocalYMD(firstDay));
      setReportEndDate(formatLocalYMD(lastDay));
      setChartTimeMode("daily");
    } else if (preset === "year") {
      setReportStartDate(`${now.getFullYear()}-01-01`);
      setReportEndDate(`${now.getFullYear()}-12-31`);
      setChartYear(now.getFullYear());
      setChartTimeMode("monthly");
    }
  };

  const resetReportFilters = () => {
    setReportPreset("all");
    setReportStartDate("");
    setReportEndDate("");
    setReportSegment("all");
    setReportServiceId("all");
    setReportStatusFilter("all");
    setSearchQuery("");
  };

  const reportFilteredReservations = reservations.filter((r) => {
    if (reportStatusFilter === "valid") {
      if (r.status !== "confirmed" && r.status !== "completed") return false;
    } else if (reportStatusFilter !== "all") {
      if (r.status !== reportStatusFilter) return false;
    }

    const rDate = getReservationDateStr(r);
    if (reportStartDate && rDate < reportStartDate) return false;
    if (reportEndDate && rDate > reportEndDate) return false;

    const cls = getReservationClassification(r);
    if (reportSegment !== "all" && cls !== reportSegment) return false;

    if (reportServiceId !== "all" && String(r.service?.id ?? "") !== reportServiceId) return false;

    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matches =
        r.booking_code.toLowerCase().includes(q) ||
        (r.user?.name ?? "").toLowerCase().includes(q) ||
        (r.baby_name ?? "").toLowerCase().includes(q) ||
        (r.service?.name ?? "").toLowerCase().includes(q) ||
        (r.therapist?.name ?? "").toLowerCase().includes(q) ||
        cls.toLowerCase().includes(q);
      if (!matches) return false;
    }

    return true;
  });

  const validReservations = reservations.filter(isPaidReservation);
  const nowDate = new Date();
  const currentYearNum = nowDate.getFullYear();
  const currentMonthNum = nowDate.getMonth();
  const currentYearMonthPrefix = `${currentYearNum}-${String(currentMonthNum + 1).padStart(2, "0")}`;

  const prevMonthDate = new Date(currentYearNum, currentMonthNum - 1, 1);
  const prevYearMonthPrefix = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}`;

  const thisMonthReservations = validReservations.filter((r) =>
    getReservationDateStr(r).startsWith(currentYearMonthPrefix)
  );
  const lastMonthReservations = validReservations.filter((r) =>
    getReservationDateStr(r).startsWith(prevYearMonthPrefix)
  );
  const thisYearReservations = validReservations.filter((r) =>
    getReservationDateStr(r).startsWith(`${currentYearNum}-`)
  );

  const thisMonthRevenue = thisMonthReservations.reduce((sum, r) => sum + Number(r.total_price), 0);
  const lastMonthRevenue = lastMonthReservations.reduce((sum, r) => sum + Number(r.total_price), 0);
  const thisYearRevenue = thisYearReservations.reduce((sum, r) => sum + Number(r.total_price), 0);
  const monthGrowthPct =
    lastMonthRevenue > 0
      ? Math.round(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100)
      : thisMonthRevenue > 0
        ? 100
        : 0;

  const overallSegmentStats = {
    Bayi: validReservations.filter((r) => getReservationClassification(r) === "Bayi").length,
    Anak: validReservations.filter((r) => getReservationClassification(r) === "Anak").length,
    Ibu: validReservations.filter((r) => getReservationClassification(r) === "Ibu").length,
  };

  const filteredPaidReservations = reportFilteredReservations.filter(isPaidReservation);
  const filteredTotalRevenue = filteredPaidReservations.reduce((sum, r) => sum + Number(r.total_price), 0);
  const filteredSegmentStats = {
    Bayi: {
      count: filteredPaidReservations.filter((r) => getReservationClassification(r) === "Bayi").length,
      revenue: filteredPaidReservations
        .filter((r) => getReservationClassification(r) === "Bayi")
        .reduce((sum, r) => sum + Number(r.total_price), 0),
    },
    Anak: {
      count: filteredPaidReservations.filter((r) => getReservationClassification(r) === "Anak").length,
      revenue: filteredPaidReservations
        .filter((r) => getReservationClassification(r) === "Anak")
        .reduce((sum, r) => sum + Number(r.total_price), 0),
    },
    Ibu: {
      count: filteredPaidReservations.filter((r) => getReservationClassification(r) === "Ibu").length,
      revenue: filteredPaidReservations
        .filter((r) => getReservationClassification(r) === "Ibu")
        .reduce((sum, r) => sum + Number(r.total_price), 0),
    },
  };

  const availableYears = Array.from(
    new Set([
      currentYearNum,
      currentYearNum - 1,
      ...reservations
        .map((r) => Number(getReservationDateStr(r).slice(0, 4)))
        .filter((y) => y > 2020),
    ])
  ).sort((a, b) => b - a);

  const getFluctuationChartData = (): FluctuationChartPoint[] => {
    const baseList = reservations.filter((r) => {
      if (reportStatusFilter === "all" || reportStatusFilter === "valid") {
        if (!isPaidReservation(r)) return false;
      } else if (r.status !== reportStatusFilter) {
        return false;
      }
      if (reportSegment !== "all" && getReservationClassification(r) !== reportSegment) return false;
      if (reportServiceId !== "all" && String(r.service?.id ?? "") !== reportServiceId) return false;
      return true;
    });

    if (chartTimeMode === "monthly") {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
      return monthNames.map((mName, idx) => {
        const prefix = `${chartYear}-${String(idx + 1).padStart(2, "0")}`;
        const monthItems = baseList.filter((r) => getReservationDateStr(r).startsWith(prefix));
        return {
          label: mName,
          Pendapatan: monthItems.reduce((sum, r) => sum + Number(r.total_price), 0),
          "Total Transaksi": monthItems.length,
          Bayi: monthItems.filter((r) => getReservationClassification(r) === "Bayi").length,
          Anak: monthItems.filter((r) => getReservationClassification(r) === "Anak").length,
          Ibu: monthItems.filter((r) => getReservationClassification(r) === "Ibu").length,
        };
      });
    }

    let startD = reportStartDate ? new Date(reportStartDate + "T00:00:00") : new Date();
    const endD = reportEndDate ? new Date(reportEndDate + "T00:00:00") : new Date();
    if (!reportStartDate) {
      startD = new Date(endD);
      startD.setDate(startD.getDate() - 13);
    }

    const dailyData: FluctuationChartPoint[] = [];
    const cur = new Date(startD);
    let safety = 0;
    while (cur <= endD && safety < 62) {
      const dStr = formatLocalYMD(cur);
      const dayItems = baseList.filter((r) => getReservationDateStr(r) === dStr);
      dailyData.push({
        label: cur.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        Pendapatan: dayItems.reduce((sum, r) => sum + Number(r.total_price), 0),
        "Total Transaksi": dayItems.length,
        Bayi: dayItems.filter((r) => getReservationClassification(r) === "Bayi").length,
        Anak: dayItems.filter((r) => getReservationClassification(r) === "Anak").length,
        Ibu: dayItems.filter((r) => getReservationClassification(r) === "Ibu").length,
      });
      cur.setDate(cur.getDate() + 1);
      safety++;
    }
    return dailyData;
  };

  const getRankedServicesData = (): RankedServiceItem[] => {
    const map: Record<
      string,
      Omit<RankedServiceItem, "rank" | "Jumlah Sesi">
    > = {};

    services.forEach((s) => {
      const cls = getServiceClassification(s);
      if (reportSegment !== "all" && cls !== reportSegment) return;
      if (reportServiceId !== "all" && String(s.id) !== reportServiceId) return;
      map[s.name] = {
        id: s.id,
        name: s.name,
        shortName: s.name.length > 18 ? s.name.substring(0, 15) + "..." : s.name,
        classification: cls,
        unitPrice: Number(s.price),
        count: 0,
        revenue: 0,
      };
    });

    filteredPaidReservations.forEach((r) => {
      const sName = r.service?.name || "Layanan Lain";
      const cls = getReservationClassification(r);
      if (!map[sName]) {
        map[sName] = {
          id: r.service?.id ?? 0,
          name: sName,
          shortName: sName.length > 18 ? sName.substring(0, 15) + "..." : sName,
          classification: cls,
          unitPrice: Number(r.service?.price ?? r.total_price),
          count: 0,
          revenue: 0,
        };
      }
      map[sName].count += 1;
      map[sName].revenue += Number(r.total_price);
    });

    const list = Object.values(map);
    list.sort((a, b) =>
      topServicesSort === "most"
        ? b.count - a.count || b.revenue - a.revenue
        : a.count - b.count || a.revenue - b.revenue
    );

    return list.map((item, idx) => ({
      ...item,
      rank: idx + 1,
      "Jumlah Sesi": item.count,
    }));
  };

  // ── Actions ─────────────────────────────────────────────────────────────────
  const handleExportExcel = async () => {
    const sourceData = activeMenu === "reports" ? reportFilteredReservations : filteredReservations;
    if (sourceData.length === 0) {
      toast.error("Tidak ada data transaksi untuk diekspor.");
      return;
    }

    const periodLabel =
      reportStartDate && reportEndDate
        ? `${reportStartDate} s/d ${reportEndDate}`
        : reportStartDate
          ? `Mulai ${reportStartDate}`
          : reportEndDate
            ? `Sampai ${reportEndDate}`
            : "Semua Periode";

    const segmentLabel =
      reportSegment === "all"
        ? "Semua Segmen"
        : reportSegment === "Bayi"
          ? "Bayi (0–1 Thn)"
          : reportSegment === "Anak"
            ? "Anak (1–5 Thn)"
            : "Ibu (Mom)";

    setIsExportingExcel(true);
    try {
      await exportReservationsToExcel({
        reservations: sourceData,
        periodLabel,
        segmentLabel,
        getDateStr: getReservationDateStr,
        getClassification: getReservationClassification,
        isPaid: isPaidReservation,
      });
      toast.success("Laporan transaksi (.xlsx) berhasil diunduh.");
    } catch (err) {
      console.error("Failed to export Excel:", err);
      toast.error("Gagal membuat file Excel. Silakan coba lagi.");
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleVerify = async (id: number, action: "confirmed" | "cancelled" | "completed") => {
    try {
      await adminVerifyReservation(id, action);
      toast.success(
        action === "confirmed"
          ? "Reservasi berhasil dikonfirmasi!"
          : action === "completed"
            ? "Sesi spa berhasil diselesaikan."
            : "Reservasi berhasil dibatalkan."
      );
      setSelectedProof(null);
      fetchReservations();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Gagal memverifikasi reservasi.");
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleModal.reservation || !rescheduleModal.date || !rescheduleModal.time) {
      toast.error("Mohon pilih tanggal dan jam baru.");
      return;
    }
    setIsRescheduling(true);
    try {
      const targetReservation = rescheduleModal.reservation;
      const newDate = rescheduleModal.date;
      const newTime = rescheduleModal.time;
      const newNotes = rescheduleModal.notes.trim();

      await adminRescheduleReservation(targetReservation.id, {
        reservation_date: newDate,
        start_time: newTime,
        notes: newNotes || undefined,
      });

      const formattedNewDate = new Date(newDate).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const waMessage = `Halo Kak ${targetReservation.user?.name || "Bunda"}, jadwal reservasi ${targetReservation.booking_code} (${targetReservation.service?.name || "Baby Spa"}) di Mayesha Baby Spa telah diperbarui menjadi ${formattedNewDate} pukul ${newTime} WIB.${newNotes ? ` Catatan: ${newNotes}.` : ""} Mohon konfirmasinya ya, terima kasih.`;
      const waLink = targetReservation.user?.phone_number
        ? getWaLinkFromPhone(targetReservation.user.phone_number, waMessage)
        : null;

      if (waLink && waLink !== "-") {
        toast.success("Jadwal reservasi berhasil diubah.", {
          description: "Klik tombol di samping untuk langsung mengabari pelanggan via WhatsApp.",
          duration: 10000,
          action: {
            label: "Kabari via WA",
            onClick: () => window.open(waLink, "_blank", "noopener,noreferrer"),
          },
        });
      } else {
        toast.success("Jadwal reservasi berhasil diubah.");
      }

      setRescheduleModal({ isOpen: false, reservation: null, date: "", time: "", notes: "" });
      fetchReservations();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Gagal mengubah jadwal reservasi.");
    } finally {
      setIsRescheduling(false);
    }
  };

  const openCreateServiceModal = () => {
    setServiceModal({ isOpen: true, mode: "create", data: { ...DEFAULT_SERVICE_FORM } });
  };

  const openEditServiceModal = (s: Service) => {
    const rawPrice = Number(s.price);
    const formattedPrice = Number.isNaN(rawPrice)
      ? ""
      : Number.isInteger(rawPrice)
        ? String(rawPrice)
        : String(Math.round(rawPrice));

    setServiceModal({
      isOpen: true,
      mode: "edit",
      data: {
        id: s.id,
        name: s.name ?? "",
        description: s.description ?? "",
        duration_minutes: s.duration_minutes ? String(s.duration_minutes) : "",
        price: formattedPrice,
        category: (s.category ?? "baby_and_kids") as ServiceCategory,
        age_min_months: s.age_min_months !== null && s.age_min_months !== undefined ? String(s.age_min_months) : "0",
        age_max_months: s.age_max_months !== null && s.age_max_months !== undefined ? String(s.age_max_months) : "",
        is_active: s.is_active ?? true,
      },
    });
  };

  const updateServiceForm = (patch: Partial<ServiceFormState>) => {
    setServiceModal((prev) => (prev.data ? { ...prev, data: { ...prev.data, ...patch } } : prev));
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = serviceModal.data;
    if (!form) return;

    const name = form.name.trim();
    const description = form.description.trim();
    const durationMinutes = Number(form.duration_minutes);
    const price = Number(form.price);
    const ageMinMonths = form.age_min_months.trim() === "" ? NaN : Number(form.age_min_months);
    const ageMaxMonths = form.age_max_months.trim() === "" ? null : Number(form.age_max_months);

    if (!name || !description || !form.duration_minutes.trim() || !form.price.trim()) {
      toast.error("Nama, deskripsi, durasi, dan harga layanan wajib diisi.");
      return;
    }
    if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 480) {
      toast.error("Durasi layanan harus antara 1 hingga 480 menit.");
      return;
    }
    if (Number.isNaN(price) || price < 0 || price > 99999999) {
      toast.error("Harga layanan harus antara Rp 0 hingga Rp 99.999.999.");
      return;
    }
    if (Number.isNaN(ageMinMonths) || !Number.isInteger(ageMinMonths) || ageMinMonths < 0) {
      toast.error("Usia minimal (bulan) wajib diisi minimal 0.");
      return;
    }
    if (form.category !== "mom_treatment" && ageMaxMonths === null) {
      toast.error("Layanan bayi/anak wajib memiliki batas usia maksimal (bulan).");
      return;
    }
    if (ageMaxMonths !== null && (!Number.isInteger(ageMaxMonths) || ageMaxMonths < ageMinMonths)) {
      toast.error("Usia maksimal harus lebih besar atau sama dengan usia minimal.");
      return;
    }
    if (
      form.category !== "mom_treatment" &&
      form.is_active &&
      (ageMinMonths > 60 || (ageMaxMonths !== null && ageMaxMonths > 60))
    ) {
      toast.error("Layanan bayi/anak aktif dibatasi maksimal 60 bulan (5 tahun).");
      return;
    }

    const payload = {
      name,
      description,
      duration_minutes: durationMinutes,
      price,
      is_active: form.is_active,
      category: form.category,
      age_min_months: ageMinMonths,
      age_max_months: ageMaxMonths,
    };

    try {
      if (serviceModal.mode === "create") {
        await adminCreateService(payload);
        toast.success("Layanan baru berhasil ditambahkan.");
      } else {
        await adminUpdateService(form.id!, payload);
        toast.success("Layanan berhasil diperbarui.");
      }
      setServiceModal({ isOpen: false, mode: "create", data: null });
      fetchServices();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Gagal menyimpan layanan.");
    }
  };

  const handleDeleteService = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus layanan ini?")) return;
    try {
      await adminDeleteService(id);
      toast.success("Layanan berhasil dihapus.");
      fetchServices();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Gagal menghapus layanan.");
    }
  };

  const handleSaveTherapist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!therapistModal.data?.name) {
      toast.error("Nama terapis wajib diisi.");
      return;
    }

    try {
      if (therapistModal.mode === "create") {
        await adminCreateTherapist({
          name: therapistModal.data.name,
          is_active: therapistModal.data.is_active ?? true,
        });
        toast.success("Terapis baru berhasil ditambahkan.");
      } else {
        await adminUpdateTherapist(therapistModal.data.id!, {
          name: therapistModal.data.name,
          is_active: therapistModal.data.is_active,
        });
        toast.success("Data terapis berhasil diperbarui.");
      }
      setTherapistModal({ isOpen: false, mode: "create", data: null });
      fetchTherapists();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Gagal menyimpan terapis.");
    }
  };

  const handleDeleteTherapist = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus staf terapis ini?")) return;
    try {
      await adminDeleteTherapist(id);
      toast.success("Terapis berhasil dihapus.");
      fetchTherapists();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Gagal menghapus terapis.");
    }
  };

  // ── Filters & Search ────────────────────────────────────────────────────────
  const filteredReservations = reservations.filter((r) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) {
      if (resFilter === "all") return true;
      if (resFilter === "rescheduled") return r.is_rescheduled;
      return r.status === resFilter;
    }

    const matchesSearch =
      r.booking_code.toLowerCase().includes(q) ||
      (r.user?.name ?? "").toLowerCase().includes(q) ||
      (r.baby_name ?? "").toLowerCase().includes(q) ||
      (r.service?.name ?? "").toLowerCase().includes(q) ||
      (r.therapist?.name ?? "").toLowerCase().includes(q) ||
      (r.user?.phone_number ?? "").toLowerCase().includes(q) ||
      (r.delivery_address ?? "").toLowerCase().includes(q) ||
      (r.notes ?? "").toLowerCase().includes(q);

    if (resFilter === "all") return matchesSearch;
    if (resFilter === "rescheduled") return r.is_rescheduled && matchesSearch;
    return r.status === resFilter && matchesSearch;
  });

  useEffect(() => {
    setReservationPage(1);
  }, [resFilter, searchQuery]);

  const totalReservationPages = Math.max(1, Math.ceil(filteredReservations.length / RESERVATIONS_PER_PAGE));
  const safeReservationPage = Math.min(reservationPage, totalReservationPages);
  const paginatedReservations = filteredReservations.slice(
    (safeReservationPage - 1) * RESERVATIONS_PER_PAGE,
    safeReservationPage * RESERVATIONS_PER_PAGE
  );

  const filteredServices = services.filter((s) => {
    const cls = getServiceClassification(s);
    if (serviceSegmentFilter !== "all" && cls !== serviceSegmentFilter) {
      return false;
    }
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.description ?? "").toLowerCase().includes(q) ||
      cls.toLowerCase().includes(q)
    );
  });

  const filteredTherapists = therapists.filter((t) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return t.name.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="max-w-7xl mx-auto px-6 py-10 print:hidden">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[#3A2622] tracking-tight flex items-center gap-2">
              Admin Area{" "}
              <span className="text-[#6E5D58] font-normal text-base sm:text-lg sm:ml-2">&middot; Mayesha Portal</span>
            </h1>
            <p className="text-[#6E5D58]">Pantau pesanan, verifikasi pembayaran QRIS, dan atur layanan spa.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (activeMenu === "reservations") fetchReservations();
                else if (activeMenu === "services") fetchServices();
                else if (activeMenu === "therapists") fetchTherapists();
                fetchStats();
              }}
              className="p-2.5 rounded-xl border border-[#E8DFD8] bg-white hover:bg-[#F7F3EE] transition-colors text-[#6E5D58] hover:text-[#3A2622] cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw size={18} />
            </button>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E5D58] z-10 pointer-events-none" size={18} />
              <input
                type="text"
                placeholder="Cari nama orang tua, anak, kode..."
                className="input-glass pl-10 pr-9 py-2.5 w-full md:w-80 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 text-[#6E5D58] hover:text-[#6E5D58] cursor-pointer"
                  title="Hapus pencarian"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stats Summary Grid */}
        <AdminStatsGrid
          thisMonthRevenue={thisMonthRevenue}
          thisMonthCount={thisMonthReservations.length}
          lastMonthRevenue={lastMonthRevenue}
          lastMonthCount={lastMonthReservations.length}
          monthGrowthPct={monthGrowthPct}
          currentYearNum={currentYearNum}
          thisYearRevenue={thisYearRevenue}
          thisYearCount={thisYearReservations.length}
          totalAccumulatedRevenue={stats.total_revenue}
          overallSegmentStats={overallSegmentStats}
          validReservationsCount={validReservations.length}
          completedSessions={stats.completed_sessions}
          todayBookings={stats.today_bookings}
          totalCustomers={stats.total_customers}
          activeServicesCount={services.filter((s) => s.is_active).length}
          totalServicesCount={services.length}
        />

        {/* Navigation Tabs */}
        <div className="flex gap-5 sm:gap-6 overflow-x-auto whitespace-nowrap border-b border-[#E8DFD8] pb-px mb-6 sm:mb-8 print:hidden">
          {[
            { id: "reservations", label: "Kelola Reservasi" },
            { id: "services", label: "Kelola Layanan" },
            { id: "therapists", label: "Kelola Terapis" },
            { id: "reports", label: "Analisis & Laporan" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveMenu(tab.id as "reservations" | "services" | "therapists" | "reports")}
              className={`pb-3 text-sm sm:text-lg font-semibold transition-all relative cursor-pointer shrink-0 ${
                activeMenu === tab.id ? "text-[#BE346E]" : "text-[#6E5D58] hover:text-[#3A2622]"
              }`}
            >
              {tab.label}
              {activeMenu === tab.id && (
                <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#BE346E]" />
              )}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeMenu === "reservations" ? (
            <ReservationsTab
              reservations={reservations}
              filteredReservations={filteredReservations}
              paginatedReservations={paginatedReservations}
              isLoading={isResLoading}
              resFilter={resFilter}
              onFilterChange={setResFilter}
              safePage={safeReservationPage}
              totalPages={totalReservationPages}
              perPage={RESERVATIONS_PER_PAGE}
              onPageChange={setReservationPage}
              onOpenProof={(r) => {
                setSelectedProof(r);
                setProofImgError(false);
              }}
              onCompleteSession={(id) => handleVerify(id, "completed")}
              onOpenReschedule={(r) =>
                setRescheduleModal({
                  isOpen: true,
                  reservation: r,
                  date: r.reservation_date,
                  time: r.start_time.substring(0, 5),
                  notes: "",
                })
              }
            />
          ) : activeMenu === "services" ? (
            <ServicesTab
              services={services}
              filteredServices={filteredServices}
              isLoading={isServLoading}
              segmentFilter={serviceSegmentFilter}
              onSegmentChange={setServiceSegmentFilter}
              onOpenCreate={openCreateServiceModal}
              onOpenEdit={openEditServiceModal}
              onDelete={handleDeleteService}
            />
          ) : activeMenu === "therapists" ? (
            <TherapistsTab
              therapists={therapists}
              filteredTherapists={filteredTherapists}
              isLoading={isTherapistsLoading}
              onOpenCreate={() => setTherapistModal({ isOpen: true, mode: "create", data: {} })}
              onOpenEdit={(t) => setTherapistModal({ isOpen: true, mode: "edit", data: t })}
              onDelete={handleDeleteTherapist}
            />
          ) : (
            <ReportsTab
              services={services}
              reportPreset={reportPreset}
              reportStartDate={reportStartDate}
              reportEndDate={reportEndDate}
              reportSegment={reportSegment}
              reportServiceId={reportServiceId}
              reportStatusFilter={reportStatusFilter}
              chartTimeMode={chartTimeMode}
              chartYear={chartYear}
              availableYears={availableYears}
              topServicesSort={topServicesSort}
              showAllTopServices={showAllTopServices}
              isExportingExcel={isExportingExcel}
              reportFilteredReservations={reportFilteredReservations}
              filteredPaidReservations={filteredPaidReservations}
              filteredTotalRevenue={filteredTotalRevenue}
              filteredSegmentStats={filteredSegmentStats}
              fluctuationChartData={getFluctuationChartData()}
              rankedServicesData={getRankedServicesData()}
              onApplyPreset={applyReportPreset}
              onResetFilters={resetReportFilters}
              onStartDateChange={(val) => {
                setReportStartDate(val);
                setReportPreset("custom");
              }}
              onEndDateChange={(val) => {
                setReportEndDate(val);
                setReportPreset("custom");
              }}
              onServiceIdChange={setReportServiceId}
              onStatusFilterChange={setReportStatusFilter}
              onSegmentChange={setReportSegment}
              onChartTimeModeChange={setChartTimeMode}
              onChartYearChange={setChartYear}
              onTopServicesSortChange={setTopServicesSort}
              onToggleShowAllTopServices={() => setShowAllTopServices((prev) => !prev)}
              onExportExcel={handleExportExcel}
            />
          )}
        </AnimatePresence>

        {/* Modals */}
        <ProofVerificationModal
          selectedProof={selectedProof}
          proofImgError={proofImgError}
          zoomedProofImage={zoomedProofImage}
          zoomScale={zoomScale}
          onClose={() => setSelectedProof(null)}
          onProofImgError={() => setProofImgError(true)}
          onOpenZoom={(url) => {
            setZoomedProofImage(url);
            setZoomScale(1);
          }}
          onCloseZoom={() => setZoomedProofImage(null)}
          onZoomChange={setZoomScale}
          onResetZoom={() => setZoomScale(1)}
          onVerify={(id, action) => handleVerify(id, action)}
        />

        <ServiceFormModal
          isOpen={serviceModal.isOpen}
          mode={serviceModal.mode}
          data={serviceModal.data}
          onClose={() => setServiceModal({ isOpen: false, mode: "create", data: null })}
          onUpdateForm={updateServiceForm}
          onSubmit={handleSaveService}
        />

        <TherapistFormModal
          isOpen={therapistModal.isOpen}
          mode={therapistModal.mode}
          data={therapistModal.data}
          onClose={() => setTherapistModal({ isOpen: false, mode: "create", data: null })}
          onChangeData={(patch) =>
            setTherapistModal((prev) => ({ ...prev, data: { ...prev.data, ...patch } }))
          }
          onSubmit={handleSaveTherapist}
        />

        <AdminRescheduleModal
          isOpen={rescheduleModal.isOpen}
          reservation={rescheduleModal.reservation}
          date={rescheduleModal.date}
          time={rescheduleModal.time}
          notes={rescheduleModal.notes}
          isSubmitting={isRescheduling}
          onClose={() =>
            setRescheduleModal({ isOpen: false, reservation: null, date: "", time: "", notes: "" })
          }
          onChangeDate={(date) => setRescheduleModal((prev) => ({ ...prev, date }))}
          onChangeTime={(time) => setRescheduleModal((prev) => ({ ...prev, time }))}
          onChangeNotes={(notes) => setRescheduleModal((prev) => ({ ...prev, notes }))}
          onSubmit={handleReschedule}
        />
      </div>

      {/* Print Template */}
      <ReportPrintTemplate
        reportStartDate={reportStartDate}
        reportEndDate={reportEndDate}
        reportSegment={reportSegment}
        reportFilteredReservations={reportFilteredReservations}
        filteredTotalRevenue={filteredTotalRevenue}
        filteredSegmentStats={filteredSegmentStats}
      />
    </>
  );
}
