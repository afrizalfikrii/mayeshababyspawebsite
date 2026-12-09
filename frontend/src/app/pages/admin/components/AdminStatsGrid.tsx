import {
  TrendUp as TrendingUp,
  ChartBar as BarChart2,
  Sparkle as Sparkles,
  Users,
} from "@phosphor-icons/react";
import { motion } from "motion/react";

interface AdminStatsGridProps {
  thisMonthRevenue: number;
  thisMonthCount: number;
  lastMonthRevenue: number;
  lastMonthCount: number;
  monthGrowthPct: number;
  currentYearNum: number;
  thisYearRevenue: number;
  thisYearCount: number;
  totalAccumulatedRevenue: number;
  overallSegmentStats: { Bayi: number; Anak: number; Ibu: number };
  validReservationsCount: number;
  completedSessions: number;
  todayBookings: number;
  totalCustomers: number;
  activeServicesCount: number;
  totalServicesCount: number;
}

export default function AdminStatsGrid({
  thisMonthRevenue,
  thisMonthCount,
  lastMonthRevenue,
  lastMonthCount,
  monthGrowthPct,
  currentYearNum,
  thisYearRevenue,
  thisYearCount,
  totalAccumulatedRevenue,
  overallSegmentStats,
  validReservationsCount,
  completedSessions,
  todayBookings,
  totalCustomers,
  activeServicesCount,
  totalServicesCount,
}: AdminStatsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* Card 1: Pendapatan & Transaksi Bulan Ini vs Bulan Lalu */}
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel p-5 border border-[#E8DFD8] shadow-sm flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Pendapatan Bulan Ini</p>
          <div className="w-9 h-9 rounded-xl bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center">
            <TrendingUp size={18} />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-xl font-extrabold text-[#3A2622]">
            Rp {thisMonthRevenue.toLocaleString("id-ID")}
          </h3>
          <div className="flex items-center justify-between mt-1.5 text-[11px]">
            <span className="font-semibold text-[#6E5D58]">{thisMonthCount} Transaksi</span>
            <span
              className={`font-bold px-2 py-0.5 rounded-full ${
                monthGrowthPct >= 0
                  ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                  : "bg-rose-50 text-rose-600 border border-rose-200"
              }`}
              title={`Bulan lalu: Rp ${lastMonthRevenue.toLocaleString("id-ID")} (${lastMonthCount} transaksi)`}
            >
              {monthGrowthPct >= 0 ? `▲ +${monthGrowthPct}%` : `▼ ${monthGrowthPct}%`} vs Bln Lalu
            </span>
          </div>
          <p className="text-[10px] text-[#6E5D58] mt-1">
            Bulan lalu: Rp {lastMonthRevenue.toLocaleString("id-ID")} ({lastMonthCount} sesi)
          </p>
        </div>
      </motion.div>

      {/* Card 2: Pendapatan & Transaksi Tahun Ini */}
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="glass-panel p-5 border border-[#E8DFD8] shadow-sm flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
            Pendapatan Tahun {currentYearNum}
          </p>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
            <BarChart2 size={18} />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-xl font-extrabold text-[#3A2622]">
            Rp {thisYearRevenue.toLocaleString("id-ID")}
          </h3>
          <div className="flex items-center justify-between mt-1.5 text-[11px]">
            <span className="font-semibold text-emerald-600">{thisYearCount} Transaksi Tahun Ini</span>
          </div>
          <p className="text-[10px] text-[#6E5D58] mt-1">
            Total Akumulasi: Rp {totalAccumulatedRevenue.toLocaleString("id-ID")}
          </p>
        </div>
      </motion.div>

      {/* Card 3: Rincian Kuantitatif Segmen (Bayi / Anak / Ibu) */}
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-panel p-5 border border-[#E8DFD8] shadow-sm flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Transaksi per Segmen</p>
          <div className="w-9 h-9 rounded-xl bg-[#F4EFE8] text-[#6E5D58] flex items-center justify-center">
            <Sparkles size={18} />
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#E8DFD8] bg-[#F7F3EE] border border-[#E8DFD8] rounded-xl py-2 mt-2">
          <div className="text-center px-1">
            <p className="text-[10px] font-semibold text-[#6E5D58] uppercase tracking-wide">Bayi</p>
            <p className="text-base font-extrabold text-[#3A2622] mt-0.5">{overallSegmentStats.Bayi}</p>
          </div>
          <div className="text-center px-1">
            <p className="text-[10px] font-semibold text-[#6E5D58] uppercase tracking-wide">Anak</p>
            <p className="text-base font-extrabold text-[#3A2622] mt-0.5">{overallSegmentStats.Anak}</p>
          </div>
          <div className="text-center px-1">
            <p className="text-[10px] font-semibold text-[#6E5D58] uppercase tracking-wide">Ibu</p>
            <p className="text-base font-extrabold text-[#3A2622] mt-0.5">{overallSegmentStats.Ibu}</p>
          </div>
        </div>
        <p className="text-[10px] text-[#6E5D58] mt-1.5">
          Total {validReservationsCount} transaksi terkonfirmasi &amp; selesai
        </p>
      </motion.div>

      {/* Card 4: Operasional Hari Ini & Pelanggan */}
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass-panel p-5 border border-[#E8DFD8] shadow-sm flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Operasional &amp; Pelanggan</p>
          <div className="w-9 h-9 rounded-xl bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center">
            <Users size={18} />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-xl font-extrabold text-[#3A2622]">
            {completedSessions} <span className="text-xs font-semibold text-[#6E5D58]">Sesi Selesai</span>
          </h3>
          <div className="flex items-center justify-between mt-1.5 text-[11px]">
            <span className="font-semibold text-[#3A2622]">Hari Ini: {todayBookings} Booking</span>
            <span className="font-semibold text-[#BE346E]">{totalCustomers} Pelanggan</span>
          </div>
          <p className="text-[10px] text-[#6E5D58] mt-1">
            Katalog Aktif: {activeServicesCount} dari {totalServicesCount} Layanan
          </p>
        </div>
      </motion.div>
    </div>
  );
}
