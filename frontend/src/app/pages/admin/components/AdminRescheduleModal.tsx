import type { RefObject } from "react";
import {
  CalendarBlank as Calendar,
  X,
  CircleNotch as Loader2,
  ChatCircle as MessageCircle,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "motion/react";
import type { Reservation } from "@/types/api.types";
import type { FieldErrorMap } from "@/lib/formErrors";
import { getWaLinkFromPhone } from "../adminHelpers";

interface AdminRescheduleModalProps {
  isOpen: boolean;
  reservation: Reservation | null;
  date: string;
  time: string;
  notes: string;
  isSubmitting: boolean;
  errors?: FieldErrorMap;
  modalScrollRef?: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onChangeDate: (date: string) => void;
  onChangeTime: (time: string) => void;
  onChangeNotes: (notes: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function AdminRescheduleModal({
  isOpen,
  reservation,
  date,
  time,
  notes,
  isSubmitting,
  errors = {},
  modalScrollRef,
  onClose,
  onChangeDate,
  onChangeTime,
  onChangeNotes,
  onSubmit,
}: AdminRescheduleModalProps) {
  return (
    <AnimatePresence>
      {isOpen && reservation && (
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
            className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden p-6 relative z-10 border border-[#E8DFD8] shadow-xl flex flex-col gap-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-[#3A2622]">Reschedule Sesi Spa</h3>
                <p className="text-xs text-[#6E5D58] mt-0.5">Ubah tanggal &amp; jam reservasi sesuai kesepakatan WhatsApp</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-[#6E5D58] hover:text-[#6E5D58] rounded-full hover:bg-[#F4EFE8] transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Summary target booking */}
            <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200/60 text-xs flex flex-col gap-1.5 min-w-0 overflow-hidden">
              <div className="flex justify-between gap-3">
                <span className="text-amber-800 font-bold shrink-0">Kode Booking:</span>
                <span className="font-mono font-bold text-amber-900">{reservation.booking_code}</span>
              </div>
              <div className="flex justify-between items-start gap-3">
                <span className="text-amber-800 font-bold shrink-0">Pelanggan:</span>
                <div className="flex flex-wrap items-center justify-end gap-2 min-w-0 text-right">
                  <span className="text-[#3A2622] font-semibold break-words [overflow-wrap:anywhere]">
                    {reservation.user?.name}
                  </span>
                  {reservation.user?.phone_number && (
                    <a
                      href={getWaLinkFromPhone(
                        reservation.user.phone_number,
                        `Halo Kak ${reservation.user.name || "Bunda"}, kami dari Admin Mayesha Baby Spa ingin mengonfirmasi terkait jadwal reservasi (${reservation.booking_code}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366]/25 border border-[#25D366]/30 transition-colors shrink-0"
                      title="Chat WhatsApp Pelanggan"
                    >
                      <MessageCircle size={10} className="text-[#25D366]" />
                      <span>Chat WA</span>
                    </a>
                  )}
                </div>
              </div>
              <div className="flex justify-between items-start gap-3">
                <span className="text-amber-800 font-bold shrink-0">Layanan:</span>
                <span className="text-[#3A2622] font-semibold text-right min-w-0 break-words [overflow-wrap:anywhere]">
                  {reservation.service?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-800 font-bold">Jadwal Lama:</span>
                <span className="text-[#3A2622]">
                  {reservation.reservation_date} | {reservation.start_time.substring(0, 5)} WIB
                </span>
              </div>
            </div>

            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
              <div data-field="reservation_date" className="scroll-mt-4 scroll-mb-4">
                <label htmlFor="admin-reschedule-date" className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">
                  Tanggal Baru <span className="text-[#BE346E]">*</span>
                </label>
                <input
                  id="admin-reschedule-date"
                  name="reservation_date"
                  type="date"
                  className={`input-glass w-full ${
                    errors.reservation_date ? "!border-rose-400 focus:!border-rose-500" : ""
                  }`}
                  value={date}
                  onChange={(e) => onChangeDate(e.target.value)}
                  aria-invalid={Boolean(errors.reservation_date)}
                  aria-describedby={errors.reservation_date ? "admin-reschedule-date-error" : undefined}
                  required
                />
                {errors.reservation_date && (
                  <p id="admin-reschedule-date-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                    {errors.reservation_date}
                  </p>
                )}
              </div>

              <div data-field="start_time" className="scroll-mt-4 scroll-mb-4">
                <label htmlFor="admin-reschedule-time" className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">
                  Jam Mulai Baru <span className="text-[#BE346E]">*</span>
                </label>
                <select
                  id="admin-reschedule-time"
                  name="start_time"
                  className={`input-glass w-full ${errors.start_time ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                  value={time}
                  onChange={(e) => onChangeTime(e.target.value)}
                  aria-invalid={Boolean(errors.start_time)}
                  aria-describedby={errors.start_time ? "admin-reschedule-time-error" : undefined}
                  required
                >
                  <option value="">-- Pilih Jam Baru --</option>
                  {["08:30", "09:30", "10:30", "11:30", "13:00", "14:00", "15:00", "16:00"].map((t) => {
                    let isPast = false;
                    if (date) {
                      const [year, month, day] = date.split("-").map(Number);
                      const [hours, minutes] = t.split(":").map(Number);
                      isPast = new Date(year, month - 1, day, hours, minutes).getTime() <= Date.now();
                    }
                    return (
                      <option key={t} value={t} disabled={isPast}>
                        {t} WIB {isPast ? "(Lewat)" : ""}
                      </option>
                    );
                  })}
                </select>
                {errors.start_time && (
                  <p id="admin-reschedule-time-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                    {errors.start_time}
                  </p>
                )}
              </div>

              <div data-field="notes" className="scroll-mt-4 scroll-mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="admin-reschedule-notes" className="text-xs font-bold text-[#6E5D58] uppercase block">
                    Alasan / Catatan Reschedule (Opsional)
                  </label>
                  <span className="text-[11px] text-[#6E5D58] tabular-nums">{notes.length}/500</span>
                </div>
                <textarea
                  id="admin-reschedule-notes"
                  name="notes"
                  rows={2}
                  maxLength={500}
                  placeholder="Misal: Permintaan pelanggan via WA karena bayi demam..."
                  className={`input-glass w-full resize-none py-2 ${
                    errors.notes ? "!border-rose-400 focus:!border-rose-500" : ""
                  }`}
                  value={notes}
                  onChange={(e) => onChangeNotes(e.target.value.slice(0, 500))}
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={errors.notes ? "admin-reschedule-notes-error" : undefined}
                />
                {errors.notes && (
                  <p id="admin-reschedule-notes-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                    {errors.notes}
                  </p>
                )}
              </div>

              <div className="flex gap-3 justify-end mt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 font-semibold text-sm text-[#6E5D58] hover:bg-[#F7F3EE] border border-[#E8DFD8] rounded-xl transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 font-semibold text-sm bg-[#BE346E] hover:bg-[#9F285B] text-white rounded-xl shadow-sm transition-colors cursor-pointer flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Memproses...
                    </>
                  ) : (
                    <>
                      <Calendar size={15} /> Simpan Jadwal Baru
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
