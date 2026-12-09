import {
  CalendarBlank as Calendar,
  Clock,
  Eye,
  Check,
  CircleNotch as Loader2,
  ArrowsClockwise as RefreshCw,
  MapPin,
  ChatCircle as MessageCircle,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { Reservation } from "@/types/api.types";
import { getWaLinkFromPhone, renderStatusBadge } from "../adminHelpers";

interface ReservationsTabProps {
  reservations: Reservation[];
  filteredReservations: Reservation[];
  paginatedReservations: Reservation[];
  isLoading: boolean;
  resFilter: string;
  onFilterChange: (filter: string) => void;
  safePage: number;
  totalPages: number;
  perPage: number;
  onPageChange: (page: number) => void;
  onOpenProof: (reservation: Reservation) => void;
  onCompleteSession: (reservationId: number) => void;
  onOpenReschedule: (reservation: Reservation) => void;
}

export default function ReservationsTab({
  reservations,
  filteredReservations,
  paginatedReservations,
  isLoading,
  resFilter,
  onFilterChange,
  safePage,
  totalPages,
  perPage,
  onPageChange,
  onOpenProof,
  onCompleteSession,
  onOpenReschedule,
}: ReservationsTabProps) {
  return (
    <motion.div
      key="reservations"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="flex flex-col gap-6"
    >
      {/* Filter Segmented Control Bar */}
      <div className="flex lg:inline-flex flex-nowrap items-center gap-1 p-1.5 rounded-2xl bg-[#F4EFE8] border border-[#E8DFD8] w-full lg:w-fit overflow-x-auto">
        {[
          { id: "all", label: "Semua", count: reservations.length },
          {
            id: "waiting_verification",
            label: "Menunggu Verifikasi",
            count: reservations.filter((r) => r.status === "waiting_verification").length,
            highlight: true,
          },
          {
            id: "pending",
            label: "Belum Bayar",
            count: reservations.filter((r) => r.status === "pending").length,
          },
          {
            id: "confirmed",
            label: "Dikonfirmasi",
            count: reservations.filter((r) => r.status === "confirmed").length,
          },
          {
            id: "rescheduled",
            label: "Reschedule",
            count: reservations.filter((r) => r.is_rescheduled).length,
          },
          {
            id: "cancelled",
            label: "Dibatalkan",
            count: reservations.filter((r) => r.status === "cancelled").length,
          },
          {
            id: "completed",
            label: "Selesai",
            count: reservations.filter((r) => r.status === "completed").length,
          },
        ].map((f) => {
          const isActive = resFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 shrink-0 whitespace-nowrap ${
                isActive
                  ? "bg-white text-[#BE346E] shadow-sm ring-1 ring-[#E8DFD8]"
                  : "text-[#6E5D58] hover:text-[#3A2622] hover:bg-white/60"
              }`}
            >
              <span>{f.label}</span>
              {f.count > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                    f.highlight && !isActive
                      ? "bg-[#BE346E] text-white"
                      : isActive
                        ? "bg-[#F9EBEF] text-[#BE346E]"
                        : "bg-[#E8DFD8] text-[#6E5D58]"
                  }`}
                >
                  {f.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* List / Table */}
      <div className="glass-panel overflow-hidden border border-white/50 shadow-xl">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={32} className="animate-spin text-[#BE346E]" />
            <p className="text-[#6E5D58] text-sm">Mengambil data reservasi...</p>
          </div>
        ) : filteredReservations.length === 0 ? (
          <div className="text-center py-20">
            <Calendar className="mx-auto text-[#D7C9BE] mb-4" size={48} />
            <p className="text-[#6E5D58] font-semibold text-lg">Tidak ada reservasi ditemukan</p>
            <p className="text-[#6E5D58] text-sm max-w-sm mx-auto mt-1">
              Coba ubah filter atau lakukan pencarian dengan kata kunci lain.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7F3EE] border-b border-[#E8DFD8]">
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider whitespace-nowrap">
                      Kode Booking
                    </th>
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
                      Pelanggan
                    </th>
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider">
                      Layanan
                    </th>
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider whitespace-nowrap">
                      Terapis
                    </th>
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider whitespace-nowrap">
                      Jadwal
                    </th>
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider whitespace-nowrap">
                      Total
                    </th>
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider whitespace-nowrap">
                      Status
                    </th>
                    <th className="py-3.5 px-3 text-xs font-bold text-[#6E5D58] uppercase tracking-wider text-right whitespace-nowrap">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DFD8]">
                  {paginatedReservations.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAF7F2] transition-colors align-top">
                      <td className="py-4 px-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-[#3A2622] text-xs xl:text-sm whitespace-nowrap tabular-nums">
                          {r.booking_code}
                        </span>
                      </td>
                      <td className="py-4 px-3 min-w-[160px] max-w-[230px]">
                        <div className="max-w-[215px] min-w-0">
                          <p
                            className="font-semibold text-[#3A2622] text-sm break-words [overflow-wrap:anywhere]"
                            title={r.user?.name}
                          >
                            {r.user?.name}
                          </p>
                          {r.baby_name && (
                            <p
                              className="text-xs text-[#BE346E] font-medium mt-0.5 break-words [overflow-wrap:anywhere]"
                              title={r.baby_name}
                            >
                              Anak: <span className="font-semibold">{r.baby_name}</span> ({r.baby_age} Bln)
                            </p>
                          )}
                          {r.user?.phone_number ? (
                            <a
                              href={getWaLinkFromPhone(
                                r.user.phone_number,
                                r.is_rescheduled
                                  ? `Halo Kak ${r.user.name || "Bunda"}, jadwal reservasi ${r.booking_code} (${r.service?.name || "Baby Spa"}) di Mayesha Baby Spa telah diperbarui menjadi ${new Date(r.reservation_date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} pukul ${r.start_time.substring(0, 5)} WIB. Mohon konfirmasinya ya, terima kasih.`
                                  : `Halo Kak ${r.user.name || "Bunda"}, kami dari Admin Mayesha Baby Spa terkait reservasi (${r.booking_code}) untuk ${r.baby_name ? `anak ${r.baby_name}` : `layanan ${r.service?.name || "Baby Spa"}`}.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:text-emerald-800 px-2 py-0.5 rounded-lg border border-emerald-200 mt-1 transition-all group"
                              title="Klik untuk chat WhatsApp pelanggan"
                            >
                              <MessageCircle
                                size={12}
                                className="text-emerald-600 group-hover:scale-110 transition-transform"
                              />
                              <span className="font-mono">{r.user.phone_number}</span>
                            </a>
                          ) : (
                            <p className="text-xs text-[#6E5D58] font-mono mt-0.5">-</p>
                          )}
                          {r.delivery_address ? (
                            <div className="mt-2 bg-[#F9EBEF]/90 p-2 rounded-xl border border-[#E8DFD8] max-w-[215px] overflow-hidden">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#BE346E] uppercase tracking-wider">
                                <MapPin size={11} className="text-[#BE346E] shrink-0" /> Home Care
                              </span>
                              <p
                                className="text-xs text-[#3A2622] leading-snug mt-0.5 break-words [overflow-wrap:anywhere] line-clamp-2"
                                title={r.delivery_address}
                              >
                                {r.delivery_address
                                  .replace(/\n? Titik GPS: https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/g, "")
                                  .trim() || "Titik GPS Terlampir"}
                              </p>
                              {r.delivery_address.match(/https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/g)?.map((link, idx) => (
                                <a
                                  key={idx}
                                  href={link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#BE346E] hover:text-pink-800 underline mt-1"
                                >
                                  Buka Rute Google Maps →
                                </a>
                              ))}
                            </div>
                          ) : (
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-[#6E5D58] mt-1.5">
                              Studio Mayesha
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-3 min-w-[125px] max-w-[180px]">
                        <div className="max-w-[170px] min-w-0">
                          <p className="font-medium text-[#3A2622] text-sm leading-snug break-words [overflow-wrap:anywhere]">
                            {r.service?.name}
                          </p>
                          <p className="text-xs text-[#6E5D58] whitespace-nowrap">
                            {r.service?.duration_minutes} Menit
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-3 max-w-[150px]">
                        <div className="max-w-[140px] min-w-0">
                          <p className="font-semibold text-[#3A2622] text-sm break-words [overflow-wrap:anywhere]">
                            {r.therapist?.name ?? "Otomatis"}
                          </p>
                          <p className="text-[10px] text-[#6E5D58] font-bold uppercase tracking-wider mt-0.5 whitespace-nowrap">
                            Staff Mayesha
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-3 whitespace-nowrap">
                        <p className="font-medium text-[#3A2622] text-sm whitespace-nowrap">
                          {new Date(r.reservation_date).toLocaleDateString("id-ID", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                        <p className="text-xs text-[#6E5D58] flex items-center gap-1 mt-0.5">
                          <Clock size={12} /> {r.start_time.substring(0, 5)} - {r.end_time.substring(0, 5)}
                        </p>
                        {r.is_rescheduled && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold uppercase tracking-wider inline-flex items-center gap-1 mt-1">
                            <RefreshCw size={9} /> Rescheduled
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-3 whitespace-nowrap">
                        <span className="font-bold text-[#3A2622] text-sm whitespace-nowrap tabular-nums">
                          Rp {r.total_price.toLocaleString("id-ID")}
                        </span>
                      </td>
                      <td className="py-4 px-3 whitespace-nowrap">{renderStatusBadge(r.status)}</td>
                      <td className="py-4 px-3 text-right whitespace-nowrap">
                        <div className="flex flex-col items-end gap-1.5">
                          {r.status === "waiting_verification" ? (
                            <button
                              type="button"
                              onClick={() => onOpenProof(r)}
                              className="px-3 py-1.5 text-xs font-semibold bg-[#BE346E] hover:bg-[#9F285B] text-white rounded-lg shadow-sm hover:shadow transition-all inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye size={12} /> Verifikasi
                            </button>
                          ) : r.status === "confirmed" ? (
                            <button
                              type="button"
                              onClick={() => onCompleteSession(r.id)}
                              className="px-3 py-1.5 text-xs font-semibold bg-[#2F6B45] hover:bg-[#255737] text-white rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Check size={12} /> Selesaikan Sesi
                            </button>
                          ) : null}

                          {r.status !== "completed" && r.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => onOpenReschedule(r)}
                              className="px-2.5 py-1.5 text-xs font-semibold border border-[#D7C9BE] bg-[#FAF7F2] hover:bg-[#F4EFE8] text-[#3A2622] rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Reschedule Jadwal Sesi"
                            >
                              <Calendar size={12} /> Reschedule
                            </button>
                          )}

                          {(r.status === "completed" || r.status === "cancelled") && (
                            <span className="text-xs text-[#6E5D58] font-medium">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredReservations.length > 0 && (
              <div className="border-t border-[#E8DFD8] bg-[#FAF7F2] px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-[#6E5D58] tabular-nums">
                  Menampilkan {(safePage - 1) * perPage + 1}–
                  {Math.min(safePage * perPage, filteredReservations.length)} dari{" "}
                  <span className="font-semibold text-[#3A2622]">{filteredReservations.length}</span> reservasi
                </p>
                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPageChange(Math.max(1, safePage - 1))}
                      disabled={safePage === 1}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E8DFD8] bg-white text-[#3A2622] hover:bg-[#F4EFE8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      Sebelumnya
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(
                        (pageNum) =>
                          pageNum === 1 || pageNum === totalPages || Math.abs(pageNum - safePage) <= 1
                      )
                      .map((pageNum, idx, arr) => (
                        <span key={pageNum} className="inline-flex items-center gap-1">
                          {idx > 0 && arr[idx - 1] !== pageNum - 1 && (
                            <span className="px-1 text-xs text-[#6E5D58]">...</span>
                          )}
                          <button
                            type="button"
                            onClick={() => onPageChange(pageNum)}
                            className={`min-w-[30px] h-[30px] px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer tabular-nums ${
                              pageNum === safePage
                                ? "bg-[#BE346E] text-white border-[#BE346E]"
                                : "bg-white text-[#3A2622] border-[#E8DFD8] hover:bg-[#F4EFE8]"
                            }`}
                          >
                            {pageNum}
                          </button>
                        </span>
                      ))}
                    <button
                      type="button"
                      onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
                      disabled={safePage === totalPages}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E8DFD8] bg-white text-[#3A2622] hover:bg-[#F4EFE8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      Berikutnya
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}
