import {
  Sparkle as Sparkles,
  Plus,
  PencilSimple as Edit2,
  Trash as Trash2,
  CircleNotch as Loader2,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { Service } from "@/types/api.types";
import { formatServiceAge, getServiceClassification } from "@/lib/serviceFormat";
import { renderClassificationBadge } from "../adminHelpers";

interface ServicesTabProps {
  services: Service[];
  filteredServices: Service[];
  isLoading: boolean;
  segmentFilter: "all" | "Bayi" | "Anak" | "Ibu";
  onSegmentChange: (segment: "all" | "Bayi" | "Anak" | "Ibu") => void;
  onOpenCreate: () => void;
  onOpenEdit: (service: Service) => void;
  onDelete: (id: number) => void;
}

export default function ServicesTab({
  services,
  filteredServices,
  isLoading,
  segmentFilter,
  onSegmentChange,
  onOpenCreate,
  onOpenEdit,
  onDelete,
}: ServicesTabProps) {
  return (
    <motion.div
      key="services"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="flex flex-col gap-6"
    >
      {/* Filter Klasifikasi Layanan (Bayi / Anak / Ibu) & Tombol Tambah */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex lg:inline-flex flex-nowrap items-center gap-1 p-1.5 rounded-2xl bg-[#F4EFE8] border border-[#E8DFD8] w-full lg:w-fit overflow-x-auto">
          {[
            { id: "all", label: "Semua Layanan", count: services.length },
            {
              id: "Bayi",
              label: "Bayi",
              count: services.filter((s) => getServiceClassification(s) === "Bayi").length,
            },
            {
              id: "Anak",
              label: "Anak",
              count: services.filter((s) => getServiceClassification(s) === "Anak").length,
            },
            {
              id: "Ibu",
              label: "Ibu",
              count: services.filter((s) => getServiceClassification(s) === "Ibu").length,
            },
          ].map((f) => {
            const isActive = segmentFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSegmentChange(f.id as "all" | "Bayi" | "Anak" | "Ibu")}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 shrink-0 whitespace-nowrap ${
                  isActive
                    ? "bg-white text-[#BE346E] shadow-sm ring-1 ring-[#E8DFD8]"
                    : "text-[#6E5D58] hover:text-[#3A2622] hover:bg-white/60"
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                    isActive
                      ? "bg-[#F9EBEF] text-[#BE346E]"
                      : "bg-[#E8DFD8] text-[#6E5D58]"
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onOpenCreate}
          className="btn-primary py-2.5 px-5 text-sm flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <Plus size={16} /> Tambah Layanan Baru
        </button>
      </div>

      {/* List / Table of Services */}
      <div className="glass-panel overflow-hidden border border-white/50 shadow-xl">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={32} className="animate-spin text-[#BE346E]" />
            <p className="text-[#6E5D58] text-sm">Mengambil data layanan...</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-20">
            <Sparkles className="mx-auto text-[#D7C9BE] mb-4" size={48} />
            <p className="text-[#6E5D58] font-semibold text-lg">Tidak ada layanan ditemukan</p>
            <p className="text-[#6E5D58] text-sm max-w-sm mx-auto mt-1">
              Coba pilih filter klasifikasi lain atau tambahkan layanan baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F3EE] border-b border-[#E8DFD8]">
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Nama Layanan</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Klasifikasi</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Deskripsi</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Durasi</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Harga</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Status</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DFD8]">
                {filteredServices.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAF7F2] transition-colors align-top">
                    <td className="py-4 px-6 font-semibold text-[#3A2622] text-sm max-w-[220px]">
                      <div className="max-w-[200px] break-words [overflow-wrap:anywhere]" title={s.name}>
                        {s.name}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-col items-start gap-1">
                        {renderClassificationBadge(getServiceClassification(s))}
                        <span className="text-[11px] font-medium text-[#6E5D58] whitespace-nowrap">
                          {formatServiceAge(s)}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-[#6E5D58] text-xs max-w-[280px]">
                      <div
                        className="max-w-[260px] line-clamp-2 break-words [overflow-wrap:anywhere] leading-relaxed"
                        title={s.description}
                      >
                        {s.description}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-[#3A2622] text-sm font-medium whitespace-nowrap tabular-nums">
                      {s.duration_minutes} Menit
                    </td>
                    <td className="py-4 px-6 font-bold text-[#3A2622] text-sm whitespace-nowrap tabular-nums">
                      Rp {s.price.toLocaleString("id-ID")}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${
                          s.is_active
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                            : "bg-[#F4EFE8] text-[#6E5D58] border-[#E8DFD8]"
                        }`}
                      >
                        {s.is_active ? "Aktif" : "Non-aktif"}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenEdit(s)}
                        className="p-1.5 text-[#6E5D58] hover:text-[#BE346E] transition-colors hover:bg-[#F4EFE8] rounded-lg cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(s.id)}
                        className="p-1.5 text-[#6E5D58] hover:text-red-500 transition-colors hover:bg-[#F4EFE8] rounded-lg cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
