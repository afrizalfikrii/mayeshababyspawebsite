import {
  Users,
  Plus,
  PencilSimple as Edit2,
  Trash as Trash2,
  CircleNotch as Loader2,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { Therapist } from "@/types/api.types";

interface TherapistsTabProps {
  therapists: Therapist[];
  filteredTherapists: Therapist[];
  isLoading: boolean;
  onOpenCreate: () => void;
  onOpenEdit: (therapist: Therapist) => void;
  onDelete: (id: number) => void;
}

export default function TherapistsTab({
  therapists,
  filteredTherapists,
  isLoading,
  onOpenCreate,
  onOpenEdit,
  onDelete,
}: TherapistsTabProps) {
  return (
    <motion.div
      key="therapists"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="flex flex-col gap-6"
    >
      {/* Create Therapist Trigger */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onOpenCreate}
          className="btn-primary py-2.5 px-5 text-sm flex items-center gap-2 cursor-pointer shadow-md shadow-none"
        >
          <Plus size={16} /> Tambah Staf Terapis
        </button>
      </div>

      {/* List / Table of Therapists */}
      <div className="glass-panel overflow-hidden border border-white/50 shadow-xl">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={32} className="animate-spin text-[#BE346E]" />
            <p className="text-[#6E5D58] text-sm font-semibold">Mengambil data terapis...</p>
          </div>
        ) : therapists.length === 0 ? (
          <div className="text-center py-20">
            <Users className="mx-auto text-[#D7C9BE] mb-4" size={48} />
            <p className="text-[#6E5D58] font-semibold text-lg">Belum ada terapis</p>
            <p className="text-[#6E5D58] text-sm max-w-sm mx-auto mt-1">
              Mulai dengan menambahkan staf terapis baru untuk menangani sesi spa bayi.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F3EE] border-b border-[#E8DFD8]">
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Nama Staf</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Peran</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Status</th>
                  <th className="py-4 px-6 text-xs font-bold text-[#6E5D58] uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DFD8]">
                {filteredTherapists.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF7F2] transition-colors">
                    <td className="py-4 px-6 font-semibold text-[#3A2622] text-sm max-w-[280px]">
                      <div className="flex items-center gap-3 max-w-[260px] min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {t.name.split(" ").slice(-1)[0].substring(0, 2)}
                        </div>
                        <span className="break-words [overflow-wrap:anywhere] min-w-0" title={t.name}>
                          {t.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-[#6E5D58] text-xs font-semibold uppercase tracking-wider">
                      Terapis Baby Spa
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                          t.is_active
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                            : "bg-[#F4EFE8] text-[#6E5D58] border-[#E8DFD8]"
                        }`}
                      >
                        {t.is_active ? "Aktif" : "Non-aktif (Cuti)"}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenEdit(t)}
                        className="p-1.5 text-[#6E5D58] hover:text-[#BE346E] transition-colors hover:bg-[#F4EFE8] rounded-lg cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(t.id)}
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
