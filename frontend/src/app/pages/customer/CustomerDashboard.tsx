import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  User,
  CalendarBlank as Calendar,
  Clock,
  MapPin,
  Plus,
  CircleNotch as Loader2,
  Trash as Trash2,
  X,
  Baby as BabyIcon,
  PencilSimple as Pencil,
  Check,
  ArrowsClockwise as RefreshCw,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { getMyReservations } from "@/services/reservation.service";
import { getBabies, createBaby, updateBaby, deleteBaby } from "@/services/baby.service";
import { updateProfile } from "@/services/auth.service";
import type { Reservation, Baby } from "@/types/api.types";
import RecommendationSection from "@/components/RecommendationSection";
import EditProfileModal from "@/app/components/EditProfileModal";
import { extractLaravelErrors, type FieldErrorMap } from "@/lib/formErrors";
import { useFormAutoScroll } from "@/hooks/useFormAutoScroll";

export default function CustomerDashboard() {
  const { user, setUser } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [babies, setBabies] = useState<Baby[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // State untuk edit alamat
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [addressInput, setAddressInput] = useState("");
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const addressFormRef = useRef<HTMLFormElement | null>(null);

  // State untuk modal edit profil akun
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // State untuk modal tambah / edit data anak
  const [isBabyModalOpen, setIsBabyModalOpen] = useState(false);
  const [editingBabyId, setEditingBabyId] = useState<number | null>(null);
  const [babyForm, setBabyForm] = useState({ name: "", birthDate: "", notes: "" });
  const [isSavingBaby, setIsSavingBaby] = useState(false);
  const [babyErrors, setBabyErrors] = useState<FieldErrorMap>({});
  const babyModalBodyRef = useRef<HTMLDivElement | null>(null);
  const babyFormRef = useRef<HTMLFormElement | null>(null);
  const { scrollToFirstError } = useFormAutoScroll();

  const calculateAgeInMonths = (birthDateString: string) => {
    const birth = new Date(birthDateString);
    const today = new Date();
    const yearsDiff = today.getFullYear() - birth.getFullYear();
    const monthsDiff = today.getMonth() - birth.getMonth();
    const total = yearsDiff * 12 + monthsDiff;
    return Math.max(0, total);
  };

  const formatBabyAge = (birthDateString: string) => {
    const totalMonths = calculateAgeInMonths(birthDateString);
    if (totalMonths < 12) return `${totalMonths} Bulan`;
    const years = Math.floor(totalMonths / 12);
    const rem = totalMonths % 12;
    return rem === 0 ? `${years} Tahun` : `${years} Thn ${rem} Bln`;
  };

  const fetchMyData = async () => {
    try {
      const [resData, babiesData] = await Promise.all([
        getMyReservations(),
        getBabies(),
      ]);
      setReservations(resData);
      setBabies(babiesData);
    } catch {
      // Soft error handling
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyData();
  }, []);

  const openCreateBabyModal = () => {
    setEditingBabyId(null);
    setBabyForm({ name: "", birthDate: "", notes: "" });
    setBabyErrors({});
    setIsBabyModalOpen(true);
  };

  const openEditBabyModal = (baby: Baby) => {
    setEditingBabyId(baby.id);
    setBabyForm({
      name: baby.name ?? "",
      birthDate: baby.birth_date ? baby.birth_date.substring(0, 10) : "",
      notes: baby.notes ?? "",
    });
    setBabyErrors({});
    setIsBabyModalOpen(true);
  };

  const closeBabyModal = () => {
    if (isSavingBaby) return;
    setIsBabyModalOpen(false);
    setEditingBabyId(null);
    setBabyForm({ name: "", birthDate: "", notes: "" });
    setBabyErrors({});
  };

  const clearBabyError = (field: string) => {
    setBabyErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSaveBaby = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = babyForm.name.trim();
    const clientErrors: FieldErrorMap = {};

    if (!cleanName) {
      clientErrors.name = "Nama lengkap anak wajib diisi.";
    } else if (cleanName.length > 60) {
      clientErrors.name = "Nama anak maksimal 60 karakter.";
    } else if (!/^[a-zA-Z\s'.-]+$/.test(cleanName) || !/[a-zA-Z]/.test(cleanName)) {
      clientErrors.name = "Nama anak hanya boleh berisi huruf (tidak boleh angka).";
    }

    if (!babyForm.birthDate) {
      clientErrors.birth_date = "Tanggal lahir anak wajib diisi.";
    }

    if (babyForm.notes.trim().length > 500) {
      clientErrors.notes = "Catatan khusus maksimal 500 karakter.";
    }

    if (Object.keys(clientErrors).length > 0) {
      setBabyErrors(clientErrors);
      toast.error(Object.values(clientErrors)[0]);
      scrollToFirstError({
        fieldErrors: clientErrors,
        fieldOrder: ["name", "birth_date", "notes"],
        containerRef: babyModalBodyRef,
        rootRef: babyFormRef,
      });
      return;
    }

    setBabyErrors({});
    setIsSavingBaby(true);
    try {
      const payload = {
        name: cleanName,
        birth_date: babyForm.birthDate,
        notes: babyForm.notes.trim() || null,
      };

      if (editingBabyId !== null) {
        await updateBaby(editingBabyId, payload);
        toast.success("Profil anak berhasil diperbarui.");
      } else {
        await createBaby(payload);
        toast.success("Profil anak berhasil disimpan.");
      }

      setBabyForm({ name: "", birthDate: "", notes: "" });
      setEditingBabyId(null);
      setBabyErrors({});
      setIsBabyModalOpen(false);
      fetchMyData();
    } catch (err: unknown) {
      const extracted = extractLaravelErrors(err, {
        fallbackMessage: "Gagal menyimpan profil anak.",
      });
      setBabyErrors(extracted.fieldErrors);
      toast.error(extracted.message);
      scrollToFirstError({
        fieldErrors: extracted.fieldErrors,
        fieldOrder: ["name", "birth_date", "notes"],
        containerRef: babyModalBodyRef,
        rootRef: babyFormRef,
        scrollToTopOnGeneral: true,
      });
    } finally {
      setIsSavingBaby(false);
    }
  };

  const handleDeleteBaby = async (id: number) => {
    if (!confirm("Apakah Bunda yakin ingin menghapus profil anak ini?")) return;
    try {
      await deleteBaby(id);
      toast.success("Profil anak berhasil dihapus.");
      fetchMyData();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Gagal menghapus profil anak.");
    }
  };

  const handleStartEditAddress = () => {
    setAddressInput(user?.address ?? "");
    setAddressError(null);
    setIsEditingAddress(true);
  };

  const handleSaveAddress = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (addressInput.trim().length > 500) {
      const msg = "Alamat rumah maksimal 500 karakter.";
      setAddressError(msg);
      toast.error(msg);
      scrollToFirstError({
        fieldErrors: { address: msg },
        fieldOrder: ["address"],
        rootRef: addressFormRef,
      });
      return;
    }

    setAddressError(null);
    setIsSavingAddress(true);
    try {
      const updatedUser = await updateProfile({ address: addressInput.trim() || null });
      setUser(updatedUser);
      toast.success("Alamat berhasil disimpan.");
      setIsEditingAddress(false);
    } catch (err: unknown) {
      const extracted = extractLaravelErrors(err, {
        fallbackMessage: "Gagal menyimpan alamat.",
      });
      const errMsg = extracted.fieldErrors.address || extracted.message;
      setAddressError(errMsg);
      toast.error(errMsg);
      scrollToFirstError({
        fieldErrors: { address: errMsg },
        fieldOrder: ["address"],
        rootRef: addressFormRef,
      });
    } finally {
      setIsSavingAddress(false);
    }
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { bg: string; text: string; label: string }> = {
      pending: { bg: "bg-amber-50 border-amber-100 text-amber-600", text: "text-amber-600", label: "Belum Bayar" },
      waiting_verification: { bg: "bg-[#F9EBEF] border-[#E8DFD8] text-[#9F285B]", text: "text-[#9F285B]", label: "Menunggu Verifikasi" },
      confirmed: { bg: "bg-emerald-50 border-emerald-100 text-emerald-600", text: "text-emerald-600", label: "Dikonfirmasi" },
      cancelled: { bg: "bg-rose-50 border-rose-100 text-rose-600", text: "text-rose-600", label: "Dibatalkan" },
      completed: { bg: "bg-[#F7F3EE] border-[#E8DFD8] text-[#6E5D58]", text: "text-[#6E5D58]", label: "Selesai" },
    };
    return configs[status] || { bg: "bg-[#F4EFE8] border-[#E8DFD8] text-[#6E5D58]", text: "text-[#6E5D58]", label: status };
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 overflow-x-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#3A2622] tracking-tight">Ruang Bunda</h1>
          <p className="text-[#6E5D58] mt-1 break-words">
            Halo {user?.name ?? "Bunda"}, pantau jadwal sesi perawatan dan profil Si Kecil di sini.
          </p>
        </div>
        <Link to="/reservasi" className="btn-primary w-max shrink-0">
          <Plus size={18} /> Booking Sesi Baru
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {/* Profile Card Sidebar */}
        <div className="md:col-span-1 min-w-0 flex flex-col gap-6">
          <div className="glass-panel p-5 sm:p-6 min-w-0 w-full overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-[#E8DFD8] pb-4 mb-4 min-w-0">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="w-12 h-12 bg-[#F9EBEF] rounded-full flex items-center justify-center text-[#BE346E] shrink-0">
                  <User size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-[#3A2622] break-words [overflow-wrap:anywhere] leading-snug">
                    {user?.name}
                  </h3>
                  <p className="text-sm text-[#6E5D58] tabular-nums truncate">
                    {user?.phone_number || "Nomor WA belum diisi"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditProfileOpen(true)}
                className="text-[#BE346E] hover:bg-[#F9EBEF]/70 px-2.5 py-1.5 rounded-lg font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer uppercase tracking-wider shrink-0 transition-colors"
                title="Edit Nama & Nomor WhatsApp"
              >
                <Pencil size={11} /> Edit
              </button>
            </div>

            {/* Alamat Rumah */}
            <div className="pt-1 pb-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider flex items-center gap-1">
                  <MapPin size={11} /> Alamat Rumah
                </h4>
                {!isEditingAddress && (
                  <button
                    type="button"
                    onClick={handleStartEditAddress}
                    className="text-[#BE346E] hover:text-[#BE346E] font-bold text-[10px] flex items-center gap-0.5 cursor-pointer uppercase tracking-wider shrink-0"
                  >
                    <Pencil size={10} /> Edit
                  </button>
                )}
              </div>

              {isEditingAddress ? (
                <form ref={addressFormRef} onSubmit={handleSaveAddress} noValidate className="flex flex-col gap-2">
                  <div data-field="address" className="scroll-mt-24 scroll-mb-24">
                    <textarea
                      id="dashboard-address"
                      name="address"
                      rows={3}
                      maxLength={500}
                      className={`input-glass w-full resize-none py-2 text-xs ${
                        addressError ? "!border-rose-400 focus:!border-rose-500" : ""
                      }`}
                      placeholder="Contoh: Jl. Lawu No. 10, Tegalgede, Karanganyar"
                      value={addressInput}
                      onChange={(e) => {
                        setAddressInput(e.target.value);
                        setAddressError(null);
                      }}
                      aria-invalid={Boolean(addressError)}
                      aria-describedby={addressError ? "dashboard-address-error" : undefined}
                      autoFocus
                    />
                    {addressError && (
                      <p id="dashboard-address-error" role="alert" className="text-[11px] text-rose-600 mt-1 font-medium">
                        {addressError}
                      </p>
                    )}
                  </div>
                  <div className="flex justify-end -mt-1">
                    <span className="text-[10px] text-[#6E5D58] tabular-nums">{addressInput.length}/500</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={isSavingAddress}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-[#BE346E] hover:bg-[#BE346E] text-white text-[11px] font-bold rounded-lg transition-all cursor-pointer"
                    >
                      {isSavingAddress ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddressError(null);
                        setIsEditingAddress(false);
                      }}
                      className="flex-1 py-1.5 border border-[#E8DFD8] text-[#6E5D58] text-[11px] font-bold rounded-lg hover:bg-[#F7F3EE] transition-all cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-[11px] text-[#6E5D58] leading-relaxed break-words [overflow-wrap:anywhere]">
                  {user?.address || (
                    <span className="italic text-[#6E5D58]">Belum diisi. Diperlukan untuk layanan home visit.</span>
                  )}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3 min-w-0">
              <div className="flex items-center justify-between border-t border-[#E8DFD8] pt-4 gap-2">
                <h4 className="text-xs font-bold text-[#6E5D58] uppercase tracking-wider">Profil Si Kecil</h4>
                <button
                  type="button"
                  onClick={openCreateBabyModal}
                  className="text-[#BE346E] hover:text-[#BE346E] font-bold text-[10px] flex items-center gap-0.5 cursor-pointer uppercase tracking-wider shrink-0"
                >
                  <Plus size={10} /> Tambah Anak
                </button>
              </div>

              {babies.length === 0 ? (
                <p className="text-[11px] text-[#6E5D58] italic">Belum ada profil anak terdaftar.</p>
              ) : (
                <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto overflow-x-hidden pr-1">
                  {babies.map((b) => (
                    <div
                      key={b.id}
                      className="bg-[#F7F3EE] p-3 rounded-xl border border-[#E8DFD8] flex items-center justify-between gap-2 transition-colors min-w-0 overflow-hidden"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 bg-[#F9EBEF] text-[#BE346E] rounded-full flex items-center justify-center text-xs font-extrabold uppercase shrink-0">
                          {(b.name ?? "A").substring(0, 2)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[#3A2622] text-xs truncate" title={b.name ?? "-"}>
                            {b.name ?? "-"}
                          </p>
                          <p className="text-[10px] text-[#6E5D58] font-medium truncate">
                            {b.birth_date ? formatBabyAge(b.birth_date) : "-"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditBabyModal(b)}
                          className="text-[#6E5D58] hover:text-[#BE346E] min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg hover:bg-white transition-colors cursor-pointer"
                          title="Edit Profil Anak"
                          aria-label={`Edit profil ${b.name ?? "anak"}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBaby(b.id)}
                          className="text-[#6E5D58] hover:text-rose-600 min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg hover:bg-white transition-colors cursor-pointer"
                          title="Hapus Profil Anak"
                          aria-label={`Hapus profil ${b.name ?? "anak"}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bookings List */}
        <div className="md:col-span-2 min-w-0 flex flex-col gap-6">
          <div className="glass-panel p-5 sm:p-6 min-w-0 w-full">
            <h2 className="text-xl font-bold text-[#3A2622] mb-6">Daftar Riwayat Reservasi</h2>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Loader2 size={32} className="animate-spin text-[#BE346E]" />
                <p className="text-[#6E5D58] text-sm font-medium">Mengambil riwayat reservasi...</p>
              </div>
            ) : reservations.length === 0 ? (
              <div className="text-center py-16">
                <Calendar className="mx-auto text-[#D7C9BE] mb-4" size={48} />
                <p className="text-[#6E5D58] font-semibold text-lg">Belum ada jadwal sesi</p>
                <p className="text-[#6E5D58] text-sm max-w-sm mx-auto mt-1">
                  Jadwalkan sesi spa atau pijat lembut untuk buah hati Anda kapan saja.
                </p>
                <Link to="/reservasi" className="btn-primary mt-6 inline-flex items-center gap-2 py-2.5 px-6">
                  Buat Reservasi Pertama
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {reservations.map((booking) => {
                  const status = getStatusConfig(booking.status);
                  const isPending = booking.status === "pending";
                  const isCancelled = booking.status === "cancelled";
                  return (
                    <div
                      key={booking.id}
                      className={`border border-[#E8DFD8] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors min-w-0 overflow-hidden ${
                        isCancelled
                          ? "bg-[#FAF7F2]/75"
                          : "bg-white/60 shadow-sm hover:shadow-md"
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                            isCancelled
                              ? "bg-[#F4EFE8] text-[#6E5D58]"
                              : "bg-[#F9EBEF] text-[#BE346E]"
                          }`}
                        >
                          <Calendar size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="font-mono font-bold text-xs text-[#6E5D58]">{booking.booking_code}</span>
                            <span className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${status.bg}`}>
                              {status.label}
                            </span>
                            {booking.is_rescheduled && !isCancelled && (
                              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-amber-700 font-semibold">
                                <RefreshCw size={11} /> Dijadwalkan Ulang
                              </span>
                            )}
                          </div>
                          <h4
                            className={`font-bold text-base break-words [overflow-wrap:anywhere] ${
                              isCancelled ? "text-[#6E5D58]" : "text-[#3A2622]"
                            }`}
                          >
                            {booking.service?.name ?? "Layanan"}
                          </h4>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs font-medium text-[#6E5D58]">
                            <span className="flex items-center gap-1">
                              <Clock size={13} className="shrink-0" />
                              {booking.reservation_date
                                ? new Date(booking.reservation_date).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : "-"}
                              , {booking.start_time ? booking.start_time.substring(0, 5) : "-"} WIB
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin size={13} className="shrink-0" />
                              {booking.delivery_address ? "Home Care" : "Studio Mayesha"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                        <div className="flex flex-col sm:items-end">
                          <span
                            className={`text-sm sm:text-right tabular-nums ${
                              isCancelled
                                ? "font-semibold text-[#6E5D58]/75 line-through"
                                : "font-extrabold text-[#3A2622]"
                            }`}
                          >
                            Rp {Number(booking.total_price ?? 0).toLocaleString("id-ID")}
                          </span>
                          {isCancelled && (
                            <span className="text-[11px] font-medium text-rose-600 sm:text-right">
                              Transaksi dibatalkan
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/dashboard/reservasi/${booking.id}`}
                          state={{ reservation: booking }}
                          className={
                            isPending
                              ? "btn-primary !min-h-[36px] py-2 px-4 text-xs font-semibold text-center"
                              : "btn-secondary !min-h-[36px] py-2 px-4 text-xs font-semibold text-center border-[#E8DFD8] hover:border-[#BE346E] hover:text-[#BE346E]"
                          }
                        >
                          {isPending ? "Detail & Bayar" : "Lihat Detail"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rekomendasi Layanan (Content-Based Filtering) */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="mt-2"
      >
        <RecommendationSection />
      </motion.div>

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />

      <AnimatePresence>
        {isBabyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeBabyModal}
              className="absolute inset-0 bg-[#3A2622]/55 backdrop-blur-sm"
            />
            <motion.div
              ref={babyModalBodyRef}
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden p-6 relative z-10 border border-[#E8DFD8] shadow-xl flex flex-col gap-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-[#3A2622]">
                  {editingBabyId !== null ? "Edit Profil Anak" : "Tambah Profil Anak"}
                </h3>
                <button
                  type="button"
                  onClick={closeBabyModal}
                  className="p-1 text-[#6E5D58] hover:text-[#3A2622] rounded-full hover:bg-[#F4EFE8] transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form ref={babyFormRef} onSubmit={handleSaveBaby} noValidate className="flex flex-col gap-4 text-left">
                <div data-field="name" className="scroll-mt-4 scroll-mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="dashboard-baby-name" className="text-xs font-bold text-[#6E5D58] uppercase block">
                      Nama Lengkap Anak
                    </label>
                    <span className="text-[11px] text-[#6E5D58] tabular-nums">{babyForm.name.length}/60</span>
                  </div>
                  <input
                    id="dashboard-baby-name"
                    name="name"
                    type="text"
                    maxLength={60}
                    placeholder="Contoh: Kenzie"
                    className={`input-glass w-full ${babyErrors.name ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                    value={babyForm.name}
                    onChange={(e) => {
                      setBabyForm({ ...babyForm, name: e.target.value.replace(/[^a-zA-Z\s'.-]/g, "").slice(0, 60) });
                      clearBabyError("name");
                    }}
                    aria-invalid={Boolean(babyErrors.name)}
                    aria-describedby={babyErrors.name ? "dashboard-baby-name-error" : undefined}
                    required
                  />
                  {babyErrors.name && (
                    <p id="dashboard-baby-name-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {babyErrors.name}
                    </p>
                  )}
                </div>

                <div data-field="birth_date" className="scroll-mt-4 scroll-mb-4">
                  <label htmlFor="dashboard-baby-birth-date" className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">
                    Tanggal Lahir
                  </label>
                  <input
                    id="dashboard-baby-birth-date"
                    name="birth_date"
                    type="date"
                    className={`input-glass w-full ${babyErrors.birth_date ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                    value={babyForm.birthDate}
                    onChange={(e) => {
                      setBabyForm({ ...babyForm, birthDate: e.target.value });
                      clearBabyError("birth_date");
                    }}
                    max={new Date().toISOString().split("T")[0]}
                    aria-invalid={Boolean(babyErrors.birth_date)}
                    aria-describedby={babyErrors.birth_date ? "dashboard-baby-birth-date-error" : undefined}
                    required
                  />
                  {babyErrors.birth_date && (
                    <p id="dashboard-baby-birth-date-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {babyErrors.birth_date}
                    </p>
                  )}
                </div>

                <div data-field="notes" className="scroll-mt-4 scroll-mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="dashboard-baby-notes" className="text-xs font-bold text-[#6E5D58] uppercase block">
                      Catatan Khusus / Kesehatan (Opsional)
                    </label>
                    <span className="text-[11px] text-[#6E5D58] tabular-nums">{babyForm.notes.length}/500</span>
                  </div>
                  <textarea
                    id="dashboard-baby-notes"
                    name="notes"
                    rows={2}
                    maxLength={500}
                    placeholder="Contoh: Alergi lavender oil, kulit sensitif..."
                    className={`input-glass w-full resize-none py-2 ${
                      babyErrors.notes ? "!border-rose-400 focus:!border-rose-500" : ""
                    }`}
                    value={babyForm.notes}
                    onChange={(e) => {
                      setBabyForm({ ...babyForm, notes: e.target.value });
                      clearBabyError("notes");
                    }}
                    aria-invalid={Boolean(babyErrors.notes)}
                    aria-describedby={babyErrors.notes ? "dashboard-baby-notes-error" : undefined}
                  />
                  {babyErrors.notes && (
                    <p id="dashboard-baby-notes-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {babyErrors.notes}
                    </p>
                  )}
                </div>

                <div className="flex gap-3 justify-end mt-4">
                  <button
                    type="button"
                    onClick={closeBabyModal}
                    disabled={isSavingBaby}
                    className="px-5 py-2.5 font-semibold text-sm text-[#6E5D58] hover:bg-[#F7F3EE] border border-[#E8DFD8] rounded-xl transition-all cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingBaby}
                    className="px-5 py-2.5 font-semibold text-sm bg-[#BE346E] hover:bg-[#9F285B] text-white rounded-xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {isSavingBaby ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Menyimpan...
                      </>
                    ) : editingBabyId !== null ? (
                      "Simpan Perubahan"
                    ) : (
                      "Simpan"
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