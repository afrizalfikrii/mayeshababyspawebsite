import type { RefObject } from "react";
import { X } from "@phosphor-icons/react";
import { motion, AnimatePresence } from "motion/react";
import type { Therapist } from "@/types/api.types";
import type { FieldErrorMap } from "@/lib/formErrors";

interface TherapistFormModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  data: Partial<Therapist> | null;
  errors?: FieldErrorMap;
  modalScrollRef?: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onChangeData: (patch: Partial<Therapist>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function TherapistFormModal({
  isOpen,
  mode,
  data,
  errors = {},
  modalScrollRef,
  onClose,
  onChangeData,
  onSubmit,
}: TherapistFormModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#3A2622]/55 backdrop-blur-sm"
          />
          <motion.div
            ref={modalScrollRef}
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden p-6 relative z-10 border border-[#E8DFD8] shadow-xl flex flex-col gap-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[#3A2622]">
                {mode === "create" ? "Tambah Staf Terapis Baru" : "Edit Staf Terapis"}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-[#6E5D58] hover:text-[#6E5D58] rounded-full hover:bg-[#F4EFE8] transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
              <div data-field="name" className="scroll-mt-4 scroll-mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="therapist-name" className="text-xs font-bold text-[#6E5D58] uppercase block">
                    Nama Lengkap Terapis
                  </label>
                  <span className="text-[11px] text-[#6E5D58] tabular-nums">{(data?.name ?? "").length}/80</span>
                </div>
                <input
                  id="therapist-name"
                  name="name"
                  type="text"
                  maxLength={80}
                  placeholder="Contoh: Terapis Susi"
                  className={`input-glass w-full ${errors.name ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                  value={data?.name ?? ""}
                  onChange={(e) => onChangeData({ name: e.target.value.slice(0, 80) })}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "therapist-name-error" : undefined}
                  required
                />
                {errors.name && (
                  <p id="therapist-name-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 mt-1">
                <input
                  type="checkbox"
                  id="therapist_is_active"
                  className="w-4.5 h-4.5 rounded border-[#D7C9BE] text-[#BE346E] focus:ring-[#BE346E]"
                  checked={data?.is_active ?? true}
                  onChange={(e) => onChangeData({ is_active: e.target.checked })}
                />
                <label htmlFor="therapist_is_active" className="text-sm font-semibold text-[#3A2622] select-none cursor-pointer">
                  Staf terapis ini aktif (Bisa menerima booking sesi)
                </label>
              </div>

              <div className="flex gap-3 justify-end mt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 font-semibold text-sm text-[#6E5D58] hover:bg-[#F7F3EE] border border-[#E8DFD8] rounded-xl transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 font-semibold text-sm bg-[#BE346E] hover:bg-[#BE346E] text-white rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
