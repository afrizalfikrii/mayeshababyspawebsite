import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router";
import { generateQrMatrix } from "@/utils/qrGenerator";
import {
  ArrowLeft,
  CalendarBlank as Calendar,
  Clock,
  MapPin,
  User,
  CreditCard,
  CircleNotch as Loader2,
  Image as FileImage,
  FileText,
  Trash as Trash2,
  ArrowSquareOut as ExternalLink,
  UploadSimple as Upload,
  CheckCircle,
  XCircle,
  Printer,
  Star,
  Sparkle as Sparkles,
  ArrowsClockwise as RefreshCw,
  X,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  getMyReservations,
  uploadPaymentProof,
  submitReview,
  customerRescheduleReservation,
  getSlotAvailability,
} from "@/services/reservation.service";
import type { Reservation, SlotAvailability } from "@/types/api.types";
import { getStorageUrl } from "@/lib/axios";
import { extractLaravelErrors, type FieldErrorMap } from "@/lib/formErrors";
import { useFormAutoScroll } from "@/hooks/useFormAutoScroll";

export default function BookingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialReservation = (location.state as { reservation?: Reservation } | null)?.reservation;
  const matchedInitial = initialReservation && initialReservation.id === Number(id) ? initialReservation : null;

  const [booking, setBooking] = useState<Reservation | null>(matchedInitial);
  const [isLoading, setIsLoading] = useState(!matchedInitial);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [imageError, setImageError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadZoneRef = useRef<HTMLDivElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { scrollToFirstError } = useFormAutoScroll();

  const isSelectedPdf = Boolean(
    selectedFile && (selectedFile.type === "application/pdf" || /\.pdf$/i.test(selectedFile.name))
  );
  const isUploadedPdf = (url?: string | null) => Boolean(url && /\.pdf($|\?)/i.test(url));
  const formatFileSize = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  // State untuk form ulasan / rating
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewErrors, setReviewErrors] = useState<FieldErrorMap>({});
  const reviewFormRef = useRef<HTMLFormElement | null>(null);

  // State untuk Reschedule Customer
  const [rescheduleModal, setRescheduleModal] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [rescheduleNotes, setRescheduleNotes] = useState("");
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleErrors, setRescheduleErrors] = useState<FieldErrorMap>({});
  const modalBodyRef = useRef<HTMLDivElement | null>(null);
  const rescheduleFormRef = useRef<HTMLFormElement | null>(null);
  const [slotAvailability, setSlotAvailability] = useState<SlotAvailability | null>(null);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  const fetchDetail = async (showSpinner = !booking) => {
    if (showSpinner) setIsLoading(true);
    try {
      const all = await getMyReservations();
      const match = all.find((r) => r.id === Number(id));
      if (match) {
        setBooking(match);
      } else {
        toast.error("Reservasi tidak ditemukan.");
        navigate("/dashboard");
      }
    } catch {
      if (!booking) {
        toast.error("Gagal mengambil detail reservasi.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    if (rating < 1 || rating > 5) {
      const nextErrors = { rating: "Silakan pilih rating bintang terlebih dahulu." };
      setReviewErrors(nextErrors);
      toast.error(nextErrors.rating);
      scrollToFirstError({
        fieldErrors: nextErrors,
        fieldOrder: ["rating", "comment"],
        rootRef: reviewFormRef,
      });
      return;
    }
    setReviewErrors({});
    setIsSubmittingReview(true);
    try {
      await submitReview(booking.id, { rating, comment });
      toast.success("Terima kasih! Ulasan Anda berhasil disimpan.");
      setComment("");
      fetchDetail();
    } catch (err: unknown) {
      const extracted = extractLaravelErrors(err, {
        fallbackMessage: "Gagal mengirim ulasan.",
      });
      setReviewErrors(extracted.fieldErrors);
      toast.error(extracted.message);
      scrollToFirstError({
        fieldErrors: extracted.fieldErrors,
        fieldOrder: ["rating", "comment"],
        rootRef: reviewFormRef,
      });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Fetch slot availability when rescheduleDate changes in modal
  useEffect(() => {
    if (!rescheduleDate || !booking?.service_id || !rescheduleModal) return;

    const fetchSlots = async () => {
      setIsLoadingSlots(true);
      setSlotAvailability(null);
      try {
        const data = await getSlotAvailability(rescheduleDate, booking.service_id);
        setSlotAvailability(data);
        if (rescheduleTime && data.slots[rescheduleTime]?.is_full) {
          setRescheduleTime("");
        }
      } catch {
        // Silently catch
      } finally {
        setIsLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [rescheduleDate, booking?.service_id, rescheduleModal]);

  const handleCustomerReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    const clientErrors: FieldErrorMap = {};
    if (!rescheduleDate) {
      clientErrors.reservation_date = "Mohon pilih tanggal baru terlebih dahulu.";
    }
    if (!rescheduleTime) {
      clientErrors.start_time = "Mohon pilih jam sesi baru terlebih dahulu.";
    }

    if (Object.keys(clientErrors).length > 0) {
      setRescheduleErrors(clientErrors);
      toast.error(Object.values(clientErrors)[0]);
      scrollToFirstError({
        fieldErrors: clientErrors,
        fieldOrder: ["reservation_date", "start_time", "notes"],
        containerRef: modalBodyRef,
        rootRef: rescheduleFormRef,
      });
      return;
    }

    setRescheduleErrors({});
    setIsRescheduling(true);
    try {
      const updated = await customerRescheduleReservation(booking.id, {
        reservation_date: rescheduleDate,
        start_time: rescheduleTime,
        notes: rescheduleNotes || undefined,
      });
      toast.success("Jadwal reservasi berhasil diubah.");
      setBooking(updated);
      setRescheduleModal(false);
    } catch (err: unknown) {
      const extracted = extractLaravelErrors(err, {
        fallbackMessage: "Gagal mengubah jadwal reservasi.",
      });
      const nextErrors: FieldErrorMap = { ...extracted.fieldErrors };
      if (Object.keys(nextErrors).length === 0 && /slot|jam|jadwal|terapis/i.test(extracted.message)) {
        nextErrors.start_time = extracted.message;
      }
      setRescheduleErrors(nextErrors);
      toast.error(extracted.message);
      scrollToFirstError({
        fieldErrors: nextErrors,
        fieldOrder: ["reservation_date", "start_time", "notes"],
        containerRef: modalBodyRef,
        rootRef: rescheduleFormRef,
        scrollToTopOnGeneral: true,
      });
    } finally {
      setIsRescheduling(false);
    }
  };

  useEffect(() => {
    fetchDetail(!matchedInitial);
  }, [id]);

  // ── Countdown Timer for Pending Expiry ──────────────────────────────────────
  useEffect(() => {
    if (!booking || booking.status !== "pending" || !booking.expires_at) {
      setTimeLeft("");
      return;
    }

    const interval = setInterval(() => {
      const expiry = new Date(booking.expires_at!).getTime();
      const diff = expiry - new Date().getTime();

      if (diff <= 0) {
        clearInterval(interval);
        setTimeLeft("EXPIRED");
        setBooking((prev) => (prev ? { ...prev, status: "cancelled" } : null));
        toast.error("Waktu pembayaran telah habis. Reservasi dibatalkan secara otomatis.");
      } else {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [booking]);

  useEffect(() => {
    return () => {
      if (filePreview) {
        URL.revokeObjectURL(filePreview);
      }
    };
  }, [filePreview]);

  const clearSelectedFile = () => {
    if (filePreview) {
      URL.revokeObjectURL(filePreview);
    }
    setSelectedFile(null);
    setFilePreview(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
    const allowedExt = /\.(jpe?g|png|webp|pdf)$/i;
    const isMimeValid = file.type ? allowedMimes.includes(file.type.toLowerCase()) : true;
    const isExtValid = allowedExt.test(file.name);

    if (!isMimeValid || !isExtValid) {
      const msg = "Format file tidak didukung. Unggah gambar (JPG, JPEG, PNG, WEBP) atau dokumen PDF.";
      setUploadError(msg);
      toast.error(msg);
      e.target.value = "";
      scrollToFirstError({
        fieldErrors: { payment_proof: msg },
        fieldRefs: { payment_proof: uploadZoneRef.current },
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      const msg = "Ukuran file bukti pembayaran maksimal 2MB.";
      setUploadError(msg);
      toast.error(msg);
      e.target.value = "";
      scrollToFirstError({
        fieldErrors: { payment_proof: msg },
        fieldRefs: { payment_proof: uploadZoneRef.current },
      });
      return;
    }

    if (filePreview) {
      URL.revokeObjectURL(filePreview);
    }

    setUploadError(null);
    setSelectedFile(file);
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    setFilePreview(isPdf ? null : URL.createObjectURL(file));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    if (!selectedFile) {
      const msg = "Silakan pilih file bukti transfer terlebih dahulu.";
      setUploadError(msg);
      toast.error(msg);
      scrollToFirstError({
        fieldErrors: { payment_proof: msg },
        fieldRefs: { payment_proof: uploadZoneRef.current },
      });
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    try {
      await uploadPaymentProof(booking.id, selectedFile);
      toast.success("Bukti pembayaran berhasil diunggah. Mohon tunggu verifikasi admin.");
      clearSelectedFile();
      setImageError(false);
      fetchDetail();
    } catch (err: unknown) {
      const extracted = extractLaravelErrors(err, {
        fallbackMessage: "Gagal mengupload bukti pembayaran.",
      });
      const errMsg = extracted.fieldErrors.payment_proof || extracted.message;
      setUploadError(errMsg);
      toast.error(errMsg);
      scrollToFirstError({
        fieldErrors: { payment_proof: errMsg },
        fieldRefs: { payment_proof: uploadZoneRef.current },
      });
    } finally {
      setIsUploading(false);
    }
  };

  const getStatusDisplay = (status: string) => {
    const config: Record<string, { bg: string; text: string; label: string; desc: string }> = {
      pending: {
        bg: "bg-amber-50 text-amber-600 border-amber-100",
        text: "text-amber-600",
        label: "Belum Bayar",
        desc: "Selesaikan pembayaran QRIS di bawah ini sebelum batas waktu habis.",
      },
      waiting_verification: {
        bg: "bg-[#F9EBEF] text-[#9F285B] border-[#E8DFD8]",
        text: "text-[#9F285B]",
        label: "Menunggu Verifikasi",
        desc: "Bukti transfer telah kami terima. Admin sedang memverifikasi pembayaran Anda.",
      },
      confirmed: {
        bg: "bg-emerald-50 text-emerald-600 border-emerald-100",
        text: "text-emerald-600",
        label: "Dikonfirmasi",
        desc: "Pembayaran terverifikasi! Silakan datang sesuai jadwal yang telah ditentukan.",
      },
      cancelled: {
        bg: "bg-rose-50 text-rose-600 border-rose-100",
        text: "text-rose-600",
        label: "Dibatalkan / Expired",
        desc: "Reservasi dibatalkan. Batas waktu bayar telah habis atau bukti bayar tidak sesuai.",
      },
      completed: {
        bg: "bg-[#F7F3EE] text-[#6E5D58] border-[#E8DFD8]",
        text: "text-[#6E5D58]",
        label: "Selesai Sesi",
        desc: "Sesi spa telah selesai dilakukan. Terima kasih atas kunjungan Anda!",
      },
    };
    return config[status] || { bg: "bg-[#F4EFE8] text-[#6E5D58] border-[#E8DFD8]", text: "text-[#6E5D58]", label: status, desc: "" };
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 size={36} className="animate-spin text-[#BE346E]" />
        <p className="text-[#6E5D58] text-sm font-semibold">Mengambil data reservasi...</p>
      </div>
    );
  }

  if (!booking) return null;

  const status = getStatusDisplay(booking.status);

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-[#6E5D58] hover:text-[#BE346E] mb-6 transition-colors font-semibold text-sm print:hidden"
      >
        <ArrowLeft size={16} /> Kembali ke Ruang Bunda
      </Link>

      <div className="grid md:grid-cols-3 gap-8 items-start">
        {/* Detail Info (2 Columns) */}
        <div className="md:col-span-2 min-w-0 flex flex-col gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-6 sm:p-8 min-w-0 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8DFD8] pb-6 mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#3A2622] tracking-tight">Detail Reservasi</h1>
                <p className="text-[#6E5D58] text-xs font-mono mt-1">ID Booking: {booking.booking_code}</p>
              </div>
              <div className={`px-4 py-1.5 rounded-full text-xs font-bold border ${status.bg}`}>
                {status.label}
              </div>
            </div>

            <p className="text-[#6E5D58] text-sm mb-6 bg-[#F7F3EE] p-4 rounded-xl border border-[#E8DFD8] font-medium">
              {status.desc}
            </p>

            {booking.is_rescheduled && (
              <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <RefreshCw size={18} className="text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                  <p className="font-bold">Jadwal Sesi Telah Diubah (Reschedule)</p>
                  <p className="mt-0.5 text-amber-800">
                    Jadwal terbaru Anda adalah{" "}
                    <span className="font-bold">
                      {booking.reservation_date
                        ? new Date(booking.reservation_date).toLocaleDateString("id-ID", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                        : "-"}{" "}
                      pukul {booking.start_time ? booking.start_time.substring(0, 5) : "-"} WIB
                    </span>
                    . Mohon hadir sesuai jadwal terbaru ini.
                  </p>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-8">
              {/* Sesi Info */}
              <div className="flex flex-col gap-4 min-w-0">
                <h3 className="font-bold text-[#3A2622] flex items-center gap-2 text-sm uppercase tracking-wider text-[#6E5D58]">
                  <Calendar className="text-[#BE346E]" size={16} /> Info Sesi Spa
                </h3>
                <div className="bg-[#F7F3EE] p-5 rounded-2xl border border-[#E8DFD8] flex flex-col gap-3.5 text-sm shadow-xs min-w-0 overflow-hidden">
                  {/* Tanggal Sesi */}
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E8DFD8]">
                    <span className="text-[#6E5D58] font-medium text-xs shrink-0">Tanggal</span>
                    <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right whitespace-nowrap tabular-nums">
                      {booking.reservation_date
                        ? new Date(booking.reservation_date).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                        : "-"}
                    </span>
                  </div>

                  {/* Jam Kedatangan */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8DFD8]">
                    <span className="text-[#6E5D58] font-medium text-xs shrink-0">Jam</span>
                    <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right whitespace-nowrap tabular-nums">
                      {booking.start_time ? booking.start_time.substring(0, 5) : "-"} WIB
                    </span>
                  </div>

                  {/* Layanan */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E8DFD8]">
                    <span className="text-[#6E5D58] font-medium text-xs shrink-0">Layanan</span>
                    <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right leading-snug min-w-0 break-words [overflow-wrap:anywhere]">
                      {booking.service?.name ?? "-"}
                    </span>
                  </div>

                  {/* Durasi */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8DFD8]">
                    <span className="text-[#6E5D58] font-medium text-xs shrink-0">Durasi</span>
                    <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right whitespace-nowrap tabular-nums">
                      {booking.service?.duration_minutes ?? 0} Menit
                    </span>
                  </div>

                  {/* Terapis */}
                  <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E8DFD8]">
                    <span className="text-[#6E5D58] font-medium text-xs shrink-0">Terapis</span>
                    <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right leading-snug min-w-0 break-words [overflow-wrap:anywhere]">
                      {booking.therapist?.name || "Otomatis / Belum Ditentukan"}
                    </span>
                  </div>

                  {/* Lokasi */}
                  <div className="flex flex-col gap-2 pt-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-[#6E5D58] font-medium text-xs shrink-0">Lokasi</span>
                      <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right leading-snug min-w-0 break-words">
                        {booking.delivery_address ? "Home Care (Kunjungan Rumah)" : "Studio Mayesha Baby Spa"}
                      </span>
                    </div>

                    {booking.delivery_address && (
                      <div className="mt-2 p-3.5 bg-white rounded-xl border border-[#E8DFD8] text-xs text-[#6E5D58] leading-relaxed shadow-xs min-w-0 overflow-hidden break-words [overflow-wrap:anywhere]">
                        <span className="font-bold text-[#3A2622] flex items-center gap-1.5 mb-1.5">
                          <MapPin size={13} className="text-[#BE346E] shrink-0" />
                          Detail Alamat Kunjungan:
                        </span>
                        {booking.delivery_address.includes("https://maps.google.com") ? (
                          <div className="space-y-2 mt-1 min-w-0">
                            <p className="break-words [overflow-wrap:anywhere]">
                              {booking.delivery_address.replace(/\n?📍 Titik GPS: https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/g, "").trim() || "Titik GPS telah disematkan."}
                            </p>
                            {booking.delivery_address.match(/https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/g)?.map((link, idx) => (
                              <a
                                key={idx}
                                href={link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-bold text-[11px] transition-all shadow-sm active:scale-95"
                              >
                                Buka Rute di Google Maps →
                              </a>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-0.5 break-words [overflow-wrap:anywhere]">{booking.delivery_address}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bayi Info */}
              <div className="flex flex-col gap-4 min-w-0">
                <h3 className="font-bold text-[#3A2622] flex items-center gap-2 text-sm uppercase tracking-wider text-[#6E5D58]">
                  <User className="text-[#BE346E]" size={16} /> Profil Si Kecil
                </h3>
                <div className="bg-[#F7F3EE] p-5 rounded-2xl border border-[#E8DFD8] flex flex-col gap-3.5 text-sm h-full min-w-0 overflow-hidden">
                  <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E8DFD8]">
                    <span className="text-[#6E5D58] font-medium text-xs shrink-0">Nama Panggilan</span>
                    <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right min-w-0 break-words [overflow-wrap:anywhere]">
                      {booking.baby_name ?? "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E8DFD8]">
                    <span className="text-[#6E5D58] font-medium text-xs shrink-0">Usia Bayi</span>
                    <span className="font-bold text-[#3A2622] text-xs sm:text-sm text-right whitespace-nowrap tabular-nums">
                      {booking.baby_age != null ? `${booking.baby_age} Bulan` : "-"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 pt-1 min-w-0">
                    <span className="text-[#6E5D58] font-medium text-xs">Catatan / Pesan</span>
                    <p className="text-xs sm:text-sm text-[#3A2622] italic leading-relaxed break-words [overflow-wrap:anywhere]">
                      {booking.notes ? `"${booking.notes}"` : "Tidak ada catatan khusus."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar (Print & Reschedule) */}
            <div className="border-t border-[#E8DFD8] pt-6 mt-8 flex flex-col sm:flex-row gap-3 justify-start items-center print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 font-bold text-sm text-[#6E5D58] hover:text-[#BE346E] border border-[#E8DFD8] hover:border-[#BE346E] rounded-xl flex items-center gap-2 transition-all cursor-pointer w-full sm:w-auto justify-center bg-white"
              >
                <Printer size={16} /> Cetak Tiket
              </button>
              {booking.status !== "completed" && booking.status !== "cancelled" && (
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleDate(booking.reservation_date);
                    setRescheduleTime(booking.start_time.substring(0, 5));
                    setRescheduleNotes("");
                    setRescheduleModal(true);
                  }}
                  className="px-4 py-2.5 font-bold text-sm text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl flex items-center gap-2 transition-all cursor-pointer w-full sm:w-auto justify-center"
                >
                  <Calendar size={16} /> Ubah Jadwal
                </button>
              )}
            </div>
          </motion.div>

          {/* Kartu untuk berikan ulasan & rating */}
          {booking.status === "completed" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-8 border-[#E8DFD8] flex flex-col gap-6"
            >
              <div>
                <h3 className="text-lg font-extrabold text-[#3A2622] flex items-center gap-2">
                  <Sparkles className="text-[#BE346E]" size={18} /> Berikan Ulasan & Rating
                </h3>
                <p className="text-[#6E5D58] text-xs mt-1">Bagaimana pengalaman Bunda dan si Kecil selama sesi spa?</p>
              </div>

              {booking.review ? (
                // Already Reviewed
                <div className="bg-[#F7F3EE] p-5 rounded-2xl border border-[#E8DFD8] flex flex-col gap-3 min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#6E5D58] font-bold uppercase tracking-wider">Ulasan Anda</span>
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          size={16}
                          className={idx < booking.review!.rating ? "text-amber-400 fill-amber-400" : "text-[#D7C9BE]"}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-[#3A2622] text-sm font-semibold italic break-words [overflow-wrap:anywhere]">
                    &quot;{booking.review.comment || "Bunda tidak menulis komentar."}&quot;
                  </p>
                  <p className="text-[10px] text-[#6E5D58] font-medium">Ulasan Anda membantu kami untuk terus meningkatkan layanan spa.</p>
                </div>
              ) : (
                // Form to Submit Review
                <form ref={reviewFormRef} onSubmit={handleSendReview} noValidate className="flex flex-col gap-5">
                  <div
                    data-field="rating"
                    tabIndex={-1}
                    aria-invalid={Boolean(reviewErrors.rating)}
                    className={`flex flex-col items-center gap-2 bg-[#FAF7F2] py-4 rounded-2xl border scroll-mt-24 scroll-mb-28 outline-none ${
                      reviewErrors.rating ? "border-rose-400" : "border-[#E8DFD8]"
                    }`}
                  >
                    <span className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Pilih Rating Bintang</span>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => {
                            setRating(star);
                            setReviewErrors((prev) => {
                              if (!prev.rating) return prev;
                              const next = { ...prev };
                              delete next.rating;
                              return next;
                            });
                          }}
                          className="p-1 hover:scale-110 transition-transform cursor-pointer"
                        >
                          <Star
                            size={28}
                            className={
                              star <= rating
                                ? "text-amber-400 fill-amber-400 drop-shadow-sm"
                                : "text-[#D7C9BE] hover:text-amber-300"
                            }
                          />
                        </button>
                      ))}
                    </div>
                    {reviewErrors.rating && (
                      <p role="alert" className="text-xs text-rose-600 mt-1 font-medium">
                        {reviewErrors.rating}
                      </p>
                    )}
                  </div>

                  <div data-field="comment" className="scroll-mt-24 scroll-mb-28">
                    <div className="flex items-center justify-between mb-2">
                      <label htmlFor="review-comment" className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider block">
                        Komentar Bunda
                      </label>
                      <span className="text-[11px] text-[#6E5D58] tabular-nums">{comment.length}/500</span>
                    </div>
                    <textarea
                      id="review-comment"
                      name="comment"
                      rows={3}
                      maxLength={500}
                      placeholder="Bagikan ulasan jujur Bunda tentang pijatan terapis, kebersihan kolam, ramahnya staf, dll..."
                      className={`input-glass resize-none py-2.5 ${reviewErrors.comment ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                      value={comment}
                      onChange={(e) => {
                        setComment(e.target.value.slice(0, 500));
                        setReviewErrors((prev) => {
                          if (!prev.comment) return prev;
                          const next = { ...prev };
                          delete next.comment;
                          return next;
                        });
                      }}
                      aria-invalid={Boolean(reviewErrors.comment)}
                      aria-describedby={reviewErrors.comment ? "review-comment-error" : undefined}
                    />
                    {reviewErrors.comment && (
                      <p id="review-comment-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                        {reviewErrors.comment}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="btn-primary py-3 w-full text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm"
                  >
                    {isSubmittingReview ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Mengirim Ulasan...
                      </>
                    ) : (
                      "Kirim Ulasan Sekarang"
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          )}
        </div>

        {/* QRIS / Upload Proof Area (1 Column) */}
        <div className="md:col-span-1 min-w-0 print:hidden">
          {booking.status === "pending" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-panel p-6 border-[#E8DFD8] flex flex-col gap-6"
            >
              <div className="text-center">
                <h3 className="font-extrabold text-[#3A2622] text-lg">Metode Pembayaran QRIS</h3>
                <p className="text-[#6E5D58] text-xs mt-1">Scan kode QRIS resmi Mayesha</p>
              </div>

              {/* Countdown Alert */}
              {timeLeft && (
                <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2.5 rounded-xl text-center text-xs font-bold flex items-center justify-center gap-1.5">
                  <Clock size={14} className="animate-pulse" /> Selesaikan dalam: {timeLeft}
                </div>
              )}

              {/* Generated QRIS Barcode Card */}
              <div className="bg-white border border-[#E8DFD8] rounded-2xl p-5 flex flex-col items-center gap-3 text-center">
                <img
                  src="/qris-logo.png"
                  alt="QRIS"
                  className="h-7 w-auto object-contain"
                />
                {(() => {
                  const qrPayload = `MAYESHA-QRIS|${booking.booking_code}|${booking.total_price}`;
                  const qr = generateQrMatrix(qrPayload);
                  return (
                    <div className="p-3 bg-white border border-[#E8DFD8] rounded-xl">
                      <svg
                        viewBox={`0 0 ${qr.size} ${qr.size}`}
                        className="w-40 h-40 text-[#3A2622]"
                        shapeRendering="crispEdges"
                        role="img"
                        aria-label={`Kode QRIS untuk ${booking.booking_code}`}
                      >
                        <rect width={qr.size} height={qr.size} fill="#FFFFFF" />
                        {qr.modules.map((dark, idx) =>
                          dark ? (
                            <rect
                              key={idx}
                              x={idx % qr.size}
                              y={Math.floor(idx / qr.size)}
                              width={1}
                              height={1}
                              fill="currentColor"
                            />
                          ) : null
                        )}
                      </svg>
                    </div>
                  );
                })()}
                <div className="w-full pt-2 border-t border-[#E8DFD8]">
                  <span className="text-[11px] font-semibold text-[#3A2622] block">
                    Mayesha Baby Spa · Karanganyar
                  </span>
                  <span className="text-[11px] font-mono text-[#6E5D58] break-all">
                    {booking.booking_code}
                  </span>
                </div>
              </div>

              <div className="text-center text-sm font-semibold text-[#3A2622]">
                Total Tagihan:{" "}
                <span className="font-extrabold text-[#BE346E] block text-lg mt-0.5 tabular-nums">
                  Rp {booking.total_price.toLocaleString("id-ID")}
                </span>
                <span className="text-[11px] font-normal text-[#6E5D58] block mt-1">
                  Bisa lunas atau DP 50% (Rp {Math.ceil(booking.total_price * 0.5).toLocaleString("id-ID")})
                </span>
              </div>

              {/* Upload Form */}
              <form onSubmit={handleUpload} noValidate className="flex flex-col gap-4 border-t border-[#E8DFD8] pt-4">
                <div
                  ref={uploadZoneRef}
                  data-field="payment_proof"
                  tabIndex={-1}
                  aria-invalid={Boolean(uploadError)}
                  className="relative scroll-mt-24 scroll-mb-28 outline-none"
                >
                  <label className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider block mb-2">
                    Unggah Bukti Transfer
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleFileChange}
                    className="sr-only"
                  />

                  {selectedFile ? (
                    <div className="border border-[#E8DFD8] rounded-2xl p-3.5 bg-[#FAF7F2] flex flex-col gap-3">
                      {isSelectedPdf ? (
                        <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-[#E8DFD8] min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center shrink-0">
                            <FileText size={22} />
                          </div>
                          <div className="min-w-0 flex-1 text-left">
                            <p className="text-xs font-bold text-[#3A2622] truncate" title={selectedFile.name}>
                              {selectedFile.name}
                            </p>
                            <p className="text-[11px] text-[#6E5D58] mt-0.5">
                              Dokumen PDF · {formatFileSize(selectedFile.size)}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <div className="w-full aspect-video rounded-xl overflow-hidden border border-[#E8DFD8] bg-white">
                            {filePreview && (
                              <img
                                src={filePreview}
                                alt="Pratinjau Bukti Pembayaran"
                                className="w-full h-full object-contain"
                              />
                            )}
                          </div>
                          <p className="text-[11px] text-[#6E5D58] truncate text-center" title={selectedFile.name}>
                            {selectedFile.name} ({formatFileSize(selectedFile.size)})
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploading}
                          className="px-3 py-2 rounded-xl border border-[#E8DFD8] bg-white hover:border-[#BE346E] text-[#3A2622] hover:text-[#BE346E] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Upload size={14} /> Ganti File
                        </button>
                        <button
                          type="button"
                          onClick={clearSelectedFile}
                          disabled={isUploading}
                          className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 size={14} /> Hapus File
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full flex flex-col items-center justify-center border-2 border-dashed hover:border-[#BE346E] rounded-2xl p-5 transition-colors cursor-pointer group bg-[#FAF7F2] ${
                        uploadError ? "border-rose-400" : "border-[#E8DFD8]"
                      }`}
                    >
                      <div className="text-[#6E5D58] flex flex-col items-center gap-1.5 group-hover:text-[#BE346E] transition-colors">
                        <Upload size={24} />
                        <span className="text-xs font-bold">Pilih Gambar atau PDF</span>
                        <span className="text-[10px] text-[#6E5D58]">JPG, PNG, WEBP, atau PDF (Maks 2MB)</span>
                      </div>
                    </button>
                  )}
                  {uploadError && (
                    <p role="alert" className="text-xs text-rose-600 mt-2 font-medium">
                      {uploadError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isUploading || !selectedFile}
                  className="btn-primary py-2.5 w-full text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                >
                  {isUploading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Mengupload...
                    </>
                  ) : (
                    "Kirim Bukti Pembayaran"
                  )}
                </button>
              </form>
            </motion.div>
          )}

          {/* If already uploaded, show preview of proof */}
          {booking.status !== "pending" && booking.payment_proof_url && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-panel p-6 border-[#E8DFD8] flex flex-col gap-4 min-w-0 overflow-hidden"
            >
              <h3 className="font-bold text-[#3A2622] text-sm uppercase tracking-wider text-[#6E5D58] flex items-center gap-1.5">
                {isUploadedPdf(booking.payment_proof_url) ? (
                  <FileText size={16} className="text-[#BE346E]" />
                ) : (
                  <FileImage size={16} className="text-[#BE346E]" />
                )}{" "}
                Bukti Pembayaran Anda
              </h3>
              {isUploadedPdf(booking.payment_proof_url) ? (
                <div className="w-full bg-[#F7F3EE] border border-[#E8DFD8] rounded-2xl p-5 flex flex-col items-center gap-3 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center">
                    <FileText size={26} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#3A2622]">Dokumen Bukti Transfer (PDF)</p>
                    <p className="text-[11px] text-[#6E5D58] mt-0.5">
                      Klik tombol di bawah untuk melihat file bukti pembayaran.
                    </p>
                  </div>
                  <a
                    href={getStorageUrl(booking.payment_proof_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary !min-h-[38px] !px-4 text-xs inline-flex items-center gap-1.5"
                  >
                    <ExternalLink size={14} /> Buka Dokumen PDF
                  </a>
                </div>
              ) : (
                <div className="w-full aspect-[3/4] bg-[#F7F3EE] border border-[#E8DFD8] rounded-2xl overflow-hidden p-2 relative flex items-center justify-center">
                  {imageError ? (
                    <div className="text-center p-4 flex flex-col items-center gap-2 text-[#6E5D58]">
                      <FileImage size={36} className="text-[#D7C9BE]" />
                      <p className="text-xs font-medium text-[#6E5D58]">File bukti tidak dapat dimuat</p>
                      <p className="text-[11px] text-[#6E5D58]">
                        Foto pada server sementara mungkin telah terhapus saat redeploy.
                      </p>
                    </div>
                  ) : (
                    <img
                      src={getStorageUrl(booking.payment_proof_url)}
                      alt="Bukti Transfer QRIS"
                      className="w-full h-full object-cover rounded-xl"
                      onError={() => setImageError(true)}
                    />
                  )}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Customer Reschedule Modal ────────────────────────────────────── */}
      <AnimatePresence>
        {rescheduleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRescheduleModal(false)}
              className="absolute inset-0 bg-[#3A2622]/55 backdrop-blur-sm"
            />
            <motion.div
              ref={modalBodyRef}
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden p-6 relative z-10 border border-[#E8DFD8] shadow-xl flex flex-col gap-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-[#3A2622]">Ubah Jadwal Sesi Spa</h3>
                  <p className="text-xs text-[#6E5D58] mt-0.5">Pilih tanggal dan jam kedatangan yang baru</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleErrors({});
                    setRescheduleModal(false);
                  }}
                  className="p-1 text-[#6E5D58] hover:text-[#6E5D58] rounded-full hover:bg-[#F4EFE8] transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form ref={rescheduleFormRef} onSubmit={handleCustomerReschedule} noValidate className="flex flex-col gap-4">
                <div data-field="reservation_date" className="scroll-mt-4 scroll-mb-4">
                  <label htmlFor="customer-reschedule-date" className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">
                    Pilih Tanggal Baru
                  </label>
                  <input
                    id="customer-reschedule-date"
                    name="reservation_date"
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    className={`input-glass w-full ${
                      rescheduleErrors.reservation_date ? "!border-rose-400 focus:!border-rose-500" : ""
                    }`}
                    value={rescheduleDate}
                    onChange={(e) => {
                      setRescheduleDate(e.target.value);
                      setRescheduleErrors((prev) => {
                        if (!prev.reservation_date && !prev.start_time) return prev;
                        const next = { ...prev };
                        delete next.reservation_date;
                        delete next.start_time;
                        return next;
                      });
                    }}
                    aria-invalid={Boolean(rescheduleErrors.reservation_date)}
                    aria-describedby={rescheduleErrors.reservation_date ? "customer-reschedule-date-error" : undefined}
                    required
                  />
                  {rescheduleErrors.reservation_date && (
                    <p id="customer-reschedule-date-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {rescheduleErrors.reservation_date}
                    </p>
                  )}
                </div>

                <div
                  data-field="start_time"
                  tabIndex={-1}
                  aria-invalid={Boolean(rescheduleErrors.start_time)}
                  className={`scroll-mt-4 scroll-mb-4 outline-none rounded-xl ${
                    rescheduleErrors.start_time ? "p-2 border border-rose-300 bg-rose-50/40" : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-[#6E5D58] uppercase block">Pilih Jam Baru</label>
                    {isLoadingSlots && (
                      <span className="flex items-center gap-1 text-[10px] text-[#BE346E] font-medium">
                        <Loader2 size={11} className="animate-spin" /> Memeriksa slot...
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {["08:30", "09:30", "10:30", "11:30", "13:00", "14:00", "15:00", "16:00"].map((t) => {
                      const slotInfo = slotAvailability?.slots[t];
                      const isPast = slotInfo?.is_past ?? false;
                      const isFull = (slotInfo?.is_full ?? false) || isPast;
                      const isLimited = slotInfo?.available === 1;
                      const isSelected = rescheduleTime === t;

                      return (
                        <button
                          key={t}
                          type="button"
                          disabled={isFull}
                          onClick={() => {
                            if (!isFull) {
                              setRescheduleTime(t);
                              setRescheduleErrors((prev) => {
                                if (!prev.start_time) return prev;
                                const next = { ...prev };
                                delete next.start_time;
                                return next;
                              });
                            }
                          }}
                          className={`py-2 px-3 border rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center ${isFull
                            ? "bg-[#F4EFE8] border-[#E8DFD8] text-[#D7C9BE] cursor-not-allowed opacity-60"
                            : isSelected
                              ? "bg-[#BE346E] text-white border-[#BE346E] shadow-sm"
                              : isLimited
                                ? "bg-amber-50 border-amber-300 text-amber-700 hover:border-amber-400 cursor-pointer"
                                : "bg-white border-[#E8DFD8] text-[#3A2622] hover:border-[#D7C9BE] cursor-pointer"
                            }`}
                        >
                          <span>{t} WIB</span>
                          {isPast ? (
                            <span className="text-[8px] uppercase tracking-wider text-[#6E5D58] font-bold">Lewat</span>
                          ) : isFull ? (
                            <span className="text-[8px] uppercase tracking-wider text-[#6E5D58] font-bold">Penuh</span>
                          ) : isLimited && !isSelected ? (
                            <span className="text-[8px] uppercase tracking-wider text-amber-600 font-bold">Sisa 1</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                  {rescheduleErrors.start_time && (
                    <p role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {rescheduleErrors.start_time}
                    </p>
                  )}
                </div>

                <div data-field="notes" className="scroll-mt-4 scroll-mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="customer-reschedule-notes" className="text-xs font-bold text-[#6E5D58] uppercase block">
                      Alasan / Catatan (Opsional)
                    </label>
                    <span className="text-[11px] text-[#6E5D58] tabular-nums">{rescheduleNotes.length}/500</span>
                  </div>
                  <textarea
                    id="customer-reschedule-notes"
                    name="notes"
                    rows={2}
                    maxLength={500}
                    placeholder="Misal: Si kecil baru imunisasi, mohon diundur..."
                    className={`input-glass w-full resize-none py-2 ${
                      rescheduleErrors.notes ? "!border-rose-400 focus:!border-rose-500" : ""
                    }`}
                    value={rescheduleNotes}
                    onChange={(e) => {
                      setRescheduleNotes(e.target.value.slice(0, 500));
                      setRescheduleErrors((prev) => {
                        if (!prev.notes) return prev;
                        const next = { ...prev };
                        delete next.notes;
                        return next;
                      });
                    }}
                    aria-invalid={Boolean(rescheduleErrors.notes)}
                    aria-describedby={rescheduleErrors.notes ? "customer-reschedule-notes-error" : undefined}
                  />
                  {rescheduleErrors.notes && (
                    <p id="customer-reschedule-notes-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {rescheduleErrors.notes}
                    </p>
                  )}
                </div>

                <div className="flex gap-3 justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleErrors({});
                      setRescheduleModal(false);
                    }}
                    className="px-5 py-2.5 font-semibold text-sm text-[#6E5D58] hover:bg-[#F7F3EE] border border-[#E8DFD8] rounded-xl transition-all cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isRescheduling}
                    className="btn-primary px-5 py-2.5 font-semibold text-sm shadow-sm flex items-center gap-2 cursor-pointer"
                  >
                    {isRescheduling ? (
                      <><Loader2 size={15} className="animate-spin" /> Menyimpan...</>
                    ) : (
                      <><Calendar size={15} /> Simpan Jadwal Baru</>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}