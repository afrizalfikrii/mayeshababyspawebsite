import {
  CalendarBlank as Calendar,
  Clock,
  Sparkle as Sparkles,
  CircleNotch as Loader2,
  TrendUp as TrendingUp,
  Printer,
  FileText,
  ChartBar as BarChart2,
  DownloadSimple as Download,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  BarChart,
  Bar,
  Cell,
  Legend,
} from "recharts";
import type { Reservation, Service } from "@/types/api.types";
import { getServiceClassification } from "@/lib/serviceFormat";
import {
  type AdminSegment,
  getReservationClassification,
  getReservationDateStr,
  isPaidReservation,
  renderClassificationBadge,
  renderStatusBadge,
} from "../adminHelpers";

export interface RankedServiceItem {
  id: number;
  name: string;
  shortName: string;
  classification: AdminSegment;
  unitPrice: number;
  count: number;
  revenue: number;
  rank: number;
  "Jumlah Sesi": number;
}

export interface FluctuationChartPoint {
  label: string;
  Pendapatan: number;
  "Total Transaksi": number;
  Bayi: number;
  Anak: number;
  Ibu: number;
}

interface ReportsTabProps {
  services: Service[];
  reportPreset: "all" | "today" | "week" | "month" | "year" | "custom";
  reportStartDate: string;
  reportEndDate: string;
  reportSegment: "all" | "Bayi" | "Anak" | "Ibu";
  reportServiceId: string;
  reportStatusFilter: "valid" | "all" | "completed" | "confirmed" | "cancelled";
  chartTimeMode: "monthly" | "daily";
  chartYear: number;
  availableYears: number[];
  topServicesSort: "most" | "least";
  showAllTopServices: boolean;
  isExportingExcel: boolean;
  reportFilteredReservations: Reservation[];
  filteredPaidReservations: Reservation[];
  filteredTotalRevenue: number;
  filteredSegmentStats: {
    Bayi: { count: number; revenue: number };
    Anak: { count: number; revenue: number };
    Ibu: { count: number; revenue: number };
  };
  fluctuationChartData: FluctuationChartPoint[];
  rankedServicesData: RankedServiceItem[];
  onApplyPreset: (preset: "all" | "today" | "week" | "month" | "year") => void;
  onResetFilters: () => void;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onServiceIdChange: (val: string) => void;
  onStatusFilterChange: (val: "valid" | "all" | "completed" | "confirmed" | "cancelled") => void;
  onSegmentChange: (val: "all" | "Bayi" | "Anak" | "Ibu") => void;
  onChartTimeModeChange: (mode: "monthly" | "daily") => void;
  onChartYearChange: (year: number) => void;
  onTopServicesSortChange: (sort: "most" | "least") => void;
  onToggleShowAllTopServices: () => void;
  onExportExcel: () => void;
}

export default function ReportsTab({
  services,
  reportPreset,
  reportStartDate,
  reportEndDate,
  reportSegment,
  reportServiceId,
  reportStatusFilter,
  chartTimeMode,
  chartYear,
  availableYears,
  topServicesSort,
  showAllTopServices,
  isExportingExcel,
  reportFilteredReservations,
  filteredPaidReservations,
  filteredTotalRevenue,
  filteredSegmentStats,
  fluctuationChartData,
  rankedServicesData,
  onApplyPreset,
  onResetFilters,
  onStartDateChange,
  onEndDateChange,
  onServiceIdChange,
  onStatusFilterChange,
  onSegmentChange,
  onChartTimeModeChange,
  onChartYearChange,
  onTopServicesSortChange,
  onToggleShowAllTopServices,
  onExportExcel,
}: ReportsTabProps) {
  return (
    <motion.div
      key="reports"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="flex flex-col gap-6"
    >
      {/* ── PANEL 3 FILTER WAJIB LAPORAN TRANSAKSI & KEUANGAN ─────────────── */}
      <div className="glass-panel p-6 border border-white/50 shadow-lg flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E8DFD8] pb-4">
          <div>
            <h3 className="font-extrabold text-[#3A2622] text-base flex items-center gap-2">
              <FileText className="text-[#BE346E]" size={18} />
              Filter Laporan Transaksi, Keuangan &amp; Analitik
            </h3>
            <p className="text-xs text-[#6E5D58] mt-0.5">
              Saring laporan berdasarkan rentang tanggal (Start–End Date), preset periode, klasifikasi (Bayi, Anak, Ibu), maupun jenis layanan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3.5 py-2 text-xs font-bold text-[#6E5D58] bg-[#F4EFE8] hover:bg-[#E8DFD8] rounded-xl transition-colors cursor-pointer"
            >
              Reset Filter
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              disabled={isExportingExcel}
              className="px-4 py-2 font-bold text-xs bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-100 transition-all cursor-pointer"
            >
              {isExportingExcel ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {isExportingExcel ? "Menyiapkan..." : "Export Excel (.xlsx)"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 font-bold text-xs bg-[#3A2622] hover:bg-[#2A1B18] text-white rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Printer size={14} /> Cetak Laporan (PDF)
            </button>
          </div>
        </div>

        {/* Filter 1: Preset Waktu Cepat */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
            1. Preset Periode Waktu &amp; Rentang Tanggal (Start Date – End Date)
          </label>
          <div className="flex lg:inline-flex flex-nowrap items-center gap-1 p-1.5 rounded-2xl bg-[#F4EFE8] border border-[#E8DFD8] w-full lg:w-fit overflow-x-auto">
            {[
              { id: "all", label: "Semua Waktu" },
              { id: "today", label: "Harian" },
              { id: "week", label: "Mingguan" },
              { id: "month", label: "Bulanan" },
              { id: "year", label: "Tahunan" },
            ].map((p) => {
              const isActive = reportPreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onApplyPreset(p.id as "all" | "today" | "week" | "month" | "year")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                    isActive
                      ? "bg-white text-[#BE346E] shadow-sm ring-1 ring-[#E8DFD8]"
                      : "text-[#6E5D58] hover:text-[#3A2622] hover:bg-white/60"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Input Start Date & End Date + Filter Klasifikasi & Layanan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#6E5D58] mb-1">
                Dari Tanggal (Start Date)
              </label>
              <input
                type="date"
                value={reportStartDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="input-glass w-full py-2 px-3 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#6E5D58] mb-1">
                Sampai Tanggal (End Date)
              </label>
              <input
                type="date"
                value={reportEndDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                className="input-glass w-full py-2 px-3 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#6E5D58] mb-1">
                2. Jenis Layanan ({services.length} Layanan)
              </label>
              <select
                value={reportServiceId}
                onChange={(e) => onServiceIdChange(e.target.value)}
                className="input-glass w-full py-2 px-3 text-xs font-medium bg-white"
              >
                <option value="all">Semua Layanan ({services.length} Layanan)</option>
                {services.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    [{getServiceClassification(s)}] {s.name.length > 48 ? `${s.name.slice(0, 48)}...` : s.name} — Rp {Number(s.price).toLocaleString("id-ID")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#6E5D58] mb-1">
                Status Transaksi
              </label>
              <select
                value={reportStatusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value as "valid" | "all" | "completed" | "confirmed" | "cancelled")}
                className="input-glass w-full py-2 px-3 text-xs font-medium bg-white"
              >
                <option value="all">Semua Status Reservasi (Sinkron Kelola Reservasi)</option>
                <option value="valid">Transaksi Sah Saja (Dikonfirmasi &amp; Selesai)</option>
                <option value="completed">Selesai Saja</option>
                <option value="confirmed">Dikonfirmasi Saja</option>
                <option value="cancelled">Dibatalkan Saja</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter 2: Klasifikasi Segmen (Bayi / Anak / Ibu) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-[#E8DFD8]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider shrink-0">
              Klasifikasi Segmen:
            </span>
            <div className="flex lg:inline-flex flex-nowrap items-center gap-1 p-1.5 rounded-2xl bg-[#F4EFE8] border border-[#E8DFD8] w-full sm:w-fit overflow-x-auto">
              {[
                { id: "all", label: "Semua Segmen" },
                { id: "Bayi", label: "Bayi (0–1 Thn)" },
                { id: "Anak", label: "Anak (1–5 Thn)" },
                { id: "Ibu", label: "Ibu (Mom)" },
              ].map((seg) => {
                const isActive = reportSegment === seg.id;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => onSegmentChange(seg.id as "all" | "Bayi" | "Anak" | "Ibu")}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                      isActive
                        ? "bg-white text-[#BE346E] shadow-sm ring-1 ring-[#E8DFD8]"
                        : "text-[#6E5D58] hover:text-[#3A2622] hover:bg-white/60"
                    }`}
                  >
                    {seg.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-[#6E5D58] font-medium">
            Menampilkan <span className="font-bold text-[#BE346E]">{reportFilteredReservations.length}</span> data (
            <span className="font-bold text-emerald-600">{filteredPaidReservations.length}</span> transaksi sah/lunas)
            {reportStartDate || reportEndDate
              ? ` • ${reportStartDate || "Awal"} s/d ${reportEndDate || "Sekarang"}`
              : " • Semua Periode"}
          </p>
        </div>
      </div>

      {/* ── KARTU KUANTITATIF PERIODE TERFILTER (KEUANGAN & SEGMEN) ────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 border border-[#E8DFD8] bg-white shadow-sm">
          <p className="text-[11px] font-bold text-[#6E5D58] uppercase tracking-wider">
            Total Omset (Transaksi Sah)
          </p>
          <h4 className="text-xl font-extrabold text-[#3A2622] mt-1">
            Rp {filteredTotalRevenue.toLocaleString("id-ID")}
          </h4>
          <p className="text-xs text-[#6E5D58] mt-1 font-medium">
            Dari <span className="font-bold text-[#3A2622]">{filteredPaidReservations.length}</span> transaksi sah (total {reportFilteredReservations.length} baris)
          </p>
        </div>

        {(["Bayi", "Anak", "Ibu"] as const).map((seg) => (
          <div key={seg} className="glass-panel p-5 border border-[#E8DFD8] bg-white shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-[#6E5D58] uppercase tracking-wider">
                Segmen {seg}
              </p>
              <span className="text-[11px] font-bold text-[#6E5D58] bg-[#F4EFE8] px-2 py-0.5 rounded-md">
                {filteredPaidReservations.length > 0
                  ? Math.round((filteredSegmentStats[seg].count / filteredPaidReservations.length) * 100)
                  : 0}
                %
              </span>
            </div>
            <h4 className="text-xl font-extrabold text-[#3A2622] mt-1">
              {filteredSegmentStats[seg].count}{" "}
              <span className="text-xs font-semibold text-[#6E5D58]">Transaksi Sah</span>
            </h4>
            <p className="text-xs text-[#6E5D58] mt-1 font-medium">
              Omset: Rp {filteredSegmentStats[seg].revenue.toLocaleString("id-ID")}
            </p>
          </div>
        ))}
      </div>

      {/* ── KONTROL MODE GRAFIK FLUKTUASI (BULANAN JAN–DES / HARIAN) ──────── */}
      <div className="glass-panel px-6 py-4 border border-white/50 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-[#3A2622] text-sm uppercase tracking-wider">
            Infografis Fluktuasi Keuangan &amp; Komparasi Segmen (Bayi vs Anak vs Ibu)
          </h3>
          <p className="text-xs text-[#6E5D58]">
            Pilih tampilan grafik fluktuasi bulanan (Januari–Desember) atau harian.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#F4EFE8] p-1">
            <button
              type="button"
              onClick={() => onChartTimeModeChange("monthly")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                chartTimeMode === "monthly" ? "bg-white text-[#BE346E] shadow-xs" : "text-[#6E5D58]"
              }`}
            >
              Bulanan (Jan–Des)
            </button>
            <button
              type="button"
              onClick={() => onChartTimeModeChange("daily")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                chartTimeMode === "daily" ? "bg-white text-[#BE346E] shadow-xs" : "text-[#6E5D58]"
              }`}
            >
              Harian
            </button>
          </div>

          {chartTimeMode === "monthly" && (
            <select
              value={chartYear}
              onChange={(e) => onChartYearChange(Number(e.target.value))}
              className="input-glass py-1.5 px-3 text-xs font-bold bg-white"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* ── GRID INFOGRAFIS 1 & 2 ─────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 border border-white/50 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center">
                <TrendingUp size={16} />
              </div>
              <div>
                <h3 className="font-bold text-[#3A2622] text-sm uppercase tracking-wider">
                  {chartTimeMode === "monthly"
                    ? `Fluktuasi Pendapatan Bulanan (${chartYear})`
                    : "Fluktuasi Pendapatan Harian"}
                </h3>
                <p className="text-[11px] text-[#6E5D58]">
                  Tren naik-turunnya omset keuangan berdasarkan periode
                </p>
              </div>
            </div>
          </div>
          <div className="w-full h-80 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fluctuationChartData}>
                <defs>
                  <linearGradient id="incomeColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#BE346E" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#BE346E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" stroke="#6E5D58" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#6E5D58"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `Rp ${val / 1000}k`}
                />
                <ChartTooltip
                  formatter={(val: any, name: any) =>
                    name === "Pendapatan"
                      ? [`Rp ${Number(val).toLocaleString("id-ID")}`, "Pendapatan"]
                      : [`${val} Sesi`, name]
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="Pendapatan"
                  stroke="#BE346E"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#incomeColor)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-6 border border-white/50 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center">
                <BarChart2 size={16} />
              </div>
              <div>
                <h3 className="font-bold text-[#3A2622] text-sm uppercase tracking-wider">
                  {chartTimeMode === "monthly"
                    ? `Komparasi & Fluktuasi Bayi, Anak, Ibu (${chartYear})`
                    : "Komparasi Harian: Bayi vs Anak vs Ibu"}
                </h3>
                <p className="text-[11px] text-[#6E5D58]">
                  Perbandingan jumlah sesi transaksi per klasifikasi konsumen
                </p>
              </div>
            </div>
          </div>
          <div className="w-full h-80 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fluctuationChartData}>
                <XAxis dataKey="label" stroke="#6E5D58" fontSize={11} tickLine={false} />
                <YAxis allowDecimals={false} stroke="#6E5D58" fontSize={11} tickLine={false} axisLine={false} />
                <ChartTooltip formatter={(val: any, name: any) => [`${val} Transaksi`, `Segmen ${name}`]} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Bayi" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Anak" fill="#A8998A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Ibu" fill="#BE346E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── INFOGRAFIS 3 & REKAP LAYANAN PALING LARIS ──────────────────────── */}
      <div className="glass-panel p-6 border border-white/50 shadow-lg flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8DFD8] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-[#3A2622] text-sm uppercase tracking-wider">
                3. Peringkat &amp; Rekapitulasi Layanan Paling Laris (Top Services)
              </h3>
              <p className="text-xs text-[#6E5D58]">
                Urutan layanan berdasarkan jumlah pemesanan dan kontribusi pendapatan dari total {services.length} layanan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#F4EFE8] p-1">
              <button
                type="button"
                onClick={() => onTopServicesSortChange("most")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  topServicesSort === "most" ? "bg-white text-[#BE346E] shadow-xs" : "text-[#6E5D58]"
                }`}
              >
                Paling Laris
              </button>
              <button
                type="button"
                onClick={() => onTopServicesSortChange("least")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  topServicesSort === "least" ? "bg-white text-[#BE346E] shadow-xs" : "text-[#6E5D58]"
                }`}
              >
                Paling Jarang
              </button>
            </div>
            <button
              type="button"
              onClick={onToggleShowAllTopServices}
              className="px-3.5 py-1.5 rounded-xl border border-[#E8DFD8] bg-white hover:bg-[#F7F3EE] text-xs font-bold text-[#3A2622] cursor-pointer"
            >
              {showAllTopServices ? "Tampilkan Top 10 Saja" : `Tampilkan Semua (${rankedServicesData.length})`}
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#F7F3EE]/60 rounded-2xl p-4 border border-[#E8DFD8]">
            <p className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider mb-3">
              Visualisasi 8 Layanan ({topServicesSort === "most" ? "Terlaris" : "Terjarang"})
            </p>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rankedServicesData.slice(0, 8)} layout="vertical">
                  <XAxis type="number" allowDecimals={false} stroke="#6E5D58" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis dataKey="shortName" type="category" stroke="#6E5D58" fontSize={10} tickLine={false} axisLine={false} width={110} />
                  <ChartTooltip
                    formatter={(val: any, _name: any, props: any) => [
                      `${val} Sesi (Rp ${Number(props?.payload?.revenue ?? 0).toLocaleString("id-ID")})`,
                      props?.payload?.name ?? "Jumlah Sesi",
                    ]}
                  />
                  <Bar dataKey="Jumlah Sesi" radius={[0, 4, 4, 0]} barSize={16}>
                    {rankedServicesData.slice(0, 8).map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.classification === "Bayi"
                            ? "#64748B"
                            : entry.classification === "Anak"
                              ? "#A8998A"
                              : "#BE346E"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto border border-[#E8DFD8] rounded-2xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F3EE] border-b border-[#E8DFD8]">
                  <th className="py-3 px-4 font-bold text-[#6E5D58] uppercase">Rank</th>
                  <th className="py-3 px-4 font-bold text-[#6E5D58] uppercase">Nama Layanan</th>
                  <th className="py-3 px-4 font-bold text-[#6E5D58] uppercase">Klasifikasi</th>
                  <th className="py-3 px-4 font-bold text-[#6E5D58] uppercase text-right">Harga Satuan</th>
                  <th className="py-3 px-4 font-bold text-[#6E5D58] uppercase text-center">Terjual</th>
                  <th className="py-3 px-4 font-bold text-[#6E5D58] uppercase text-right">Total Omset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DFD8]">
                {(showAllTopServices ? rankedServicesData : rankedServicesData.slice(0, 10)).map((item) => (
                  <tr key={item.name} className="hover:bg-[#F7F3EE]">
                    <td className="py-2.5 px-4 font-extrabold text-[#3A2622] whitespace-nowrap">#{item.rank}</td>
                    <td className="py-2.5 px-4 font-semibold text-[#3A2622] max-w-[220px]">
                      <div className="max-w-[210px] break-words [overflow-wrap:anywhere]" title={item.name}>
                        {item.name}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">{renderClassificationBadge(item.classification)}</td>
                    <td className="py-2.5 px-4 text-right text-[#6E5D58] whitespace-nowrap tabular-nums">
                      Rp {item.unitPrice.toLocaleString("id-ID")}
                    </td>
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-full font-extrabold bg-[#F9EBEF] text-[#BE346E] border border-[#E8DFD8]">
                        {item.count} Sesi
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-[#3A2622] whitespace-nowrap tabular-nums">
                      Rp {item.revenue.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── TABEL DETAIL LAPORAN TRANSAKSI & KEUANGAN (DI LAYAR) ──────────── */}
      <div className="glass-panel overflow-hidden border border-white/50 shadow-xl">
        <div className="p-6 border-b border-[#E8DFD8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-extrabold text-[#3A2622] text-base flex items-center gap-2">
              <FileText className="text-[#BE346E]" size={18} />
              Tabel Detail Laporan Transaksi &amp; Keuangan
            </h3>
            <p className="text-xs text-[#6E5D58] mt-0.5">
              Menampilkan rincian ID &amp; Nama Pelanggan, Tanggal &amp; Jam Transaksi, Nama Layanan, Klasifikasi (Bayi/Anak/Ibu), serta Nominal Pembayaran.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold text-[#6E5D58] uppercase">Total Pendapatan Terfilter</p>
            <p className="text-lg font-extrabold text-[#BE346E]">
              Rp {filteredTotalRevenue.toLocaleString("id-ID")}
            </p>
          </div>
        </div>

        {reportFilteredReservations.length === 0 ? (
          <div className="text-center py-16">
            <Calendar className="mx-auto text-[#D7C9BE] mb-3" size={42} />
            <p className="text-[#6E5D58] font-semibold text-base">
              Tidak ada data transaksi pada filter ini
            </p>
            <p className="text-[#6E5D58] text-xs mt-1">
              Silakan ubah rentang tanggal (Start–End Date) atau pilih klasifikasi layanan lainnya.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F3EE] border-b border-[#E8DFD8]">
                  <th className="py-3.5 px-4 text-xs font-bold text-[#6E5D58] uppercase tracking-wider text-center">
                    No
                  </th>
                  <th className="py-3.5 px-4 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
                    ID &amp; Nama Pelanggan
                  </th>
                  <th className="py-3.5 px-4 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
                    Tanggal &amp; Jam Transaksi
                  </th>
                  <th className="py-3.5 px-4 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
                    Nama Layanan
                  </th>
                  <th className="py-3.5 px-4 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
                    Klasifikasi
                  </th>
                  <th className="py-3.5 px-4 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
                    Terapis &amp; Status
                  </th>
                  <th className="py-3.5 px-4 text-xs font-bold text-[#6E5D58] uppercase tracking-wider text-right">
                    Nominal Dibayar
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DFD8] text-sm">
                {reportFilteredReservations.map((r, idx) => {
                  const cls = getReservationClassification(r);
                  return (
                    <tr key={r.id} className="hover:bg-[#F7F3EE]/60 transition-colors">
                      <td className="py-3.5 px-4 text-center font-bold text-[#6E5D58] text-xs">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <div className="max-w-[225px] min-w-0">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <span className="font-mono text-[11px] font-bold bg-[#F4EFE8] text-[#3A2622] px-1.5 py-0.5 rounded shrink-0">
                              #{r.user?.id ?? "-"}
                            </span>
                            <span className="font-bold text-[#3A2622] break-words [overflow-wrap:anywhere] min-w-0">
                              {r.user?.name ?? "Pelanggan"}
                            </span>
                          </div>
                          <p className="text-xs text-[#BE346E] font-medium mt-0.5 break-words [overflow-wrap:anywhere]">
                            Kode: <span className="font-mono font-bold">{r.booking_code}</span> • Anak:{" "}
                            <span className="font-semibold">{r.baby_name}</span> ({r.baby_age} Bln)
                          </p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#3A2622] text-xs">
                          {new Date(getReservationDateStr(r)).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                        <p className="text-[11px] text-[#6E5D58] flex items-center gap-1 mt-0.5">
                          <Clock size={11} className="text-[#BE346E]" />
                          {(r.start_time ?? "").slice(0, 5)} – {(r.end_time ?? "").slice(0, 5)} WIB
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#3A2622] text-xs max-w-[180px]">
                        <div className="max-w-[170px] break-words [overflow-wrap:anywhere]">
                          {r.service?.name ?? "-"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{renderClassificationBadge(cls)}</td>
                      <td className="py-3.5 px-4 max-w-[160px]">
                        <div className="max-w-[145px] min-w-0">
                          <p className="text-xs font-medium text-[#3A2622] mb-1 break-words [overflow-wrap:anywhere]">
                            {r.therapist?.name ?? "Otomatis"}
                          </p>
                          {renderStatusBadge(r.status)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {isPaidReservation(r) ? (
                          <span className="font-extrabold text-[#3A2622]">
                            Rp {Number(r.total_price).toLocaleString("id-ID")}
                          </span>
                        ) : (
                          <div className="flex flex-col items-end">
                            <span className="font-semibold text-[#6E5D58] line-through text-xs">
                              Rp {Number(r.total_price).toLocaleString("id-ID")}
                            </span>
                            <span className="text-[10px] font-bold text-rose-500">
                              (Tidak masuk omset)
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#F9EBEF]/70 border-t-2 border-[#E8DFD8]">
                  <td colSpan={6} className="py-4 px-4 text-right font-extrabold text-[#3A2622] uppercase text-xs tracking-wider">
                    Total Pendapatan Sah ({filteredPaidReservations.length} dari {reportFilteredReservations.length} Transaksi):
                  </td>
                  <td className="py-4 px-4 text-right font-extrabold text-[#BE346E] text-base">
                    Rp {filteredTotalRevenue.toLocaleString("id-ID")}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
