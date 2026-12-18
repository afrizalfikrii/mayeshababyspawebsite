import { useEffect, useRef, useState } from "react";
import { CircleNotch as Loader2, X } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { updateProfile } from "@/services/auth.service";
import { extractLaravelErrors, type FieldErrorMap } from "@/lib/formErrors";
import { useFormAutoScroll } from "@/hooks/useFormAutoScroll";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function EditProfileModal({ isOpen, onClose }: EditProfileModalProps) {
  const { user, setUser } = useAuth();
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const { scrollToFirstError } = useFormAutoScroll();

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isOpen || !user) return;
    setName(user.name || "");
    setPhoneNumber(user.phone_number || "");
    setAddress(user.address || "");
    setErrorMessage(null);
    setFieldErrors({});
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !user) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setErrorMessage(null);
    setFieldErrors({});
    onClose();
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const triggerModalErrorScroll = (nextErrors: FieldErrorMap) => {
    scrollToFirstError({
      fieldErrors: nextErrors,
      fieldOrder: ["name", "phone_number", "address"],
      containerRef: scrollContainerRef,
      alertRef,
      scrollToTopOnGeneral: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedPhone = phoneNumber.trim();
    const trimmedAddress = address.trim();
    const clientErrors: FieldErrorMap = {};

    if (!trimmedName) {
      clientErrors.name = "Nama lengkap wajib diisi.";
    } else if (trimmedName.length > 80) {
      clientErrors.name = "Nama lengkap maksimal 80 karakter.";
    }

    if (!isAdmin && !trimmedPhone) {
      clientErrors.phone_number = "Nomor WhatsApp / HP wajib diisi.";
    } else if (trimmedPhone) {
      const digitsOnly = trimmedPhone.replace(/\D/g, "");
      if (!/^[0-9+\-\s]+$/.test(trimmedPhone) || digitsOnly.length < 9 || trimmedPhone.length > 20) {
        clientErrors.phone_number = "Masukkan nomor WhatsApp / HP yang valid (9–20 karakter angka).";
      }
    }

    if (!isAdmin && trimmedAddress.length > 500) {
      clientErrors.address = "Alamat rumah maksimal 500 karakter.";
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setErrorMessage(Object.values(clientErrors)[0]);
      triggerModalErrorScroll(clientErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const updatedUser = await updateProfile({
        name: trimmedName,
        phone_number: trimmedPhone || undefined,
        ...(isAdmin ? {} : { address: trimmedAddress }),
      });
      setUser(updatedUser);
      toast.success("Profil akun berhasil diperbarui.");
      onClose();
    } catch (err: unknown) {
      const extracted = extractLaravelErrors(err, {
        fallbackMessage: "Gagal memperbarui profil akun.",
      });
      setFieldErrors(extracted.fieldErrors);
      setErrorMessage(extracted.message);
      toast.error(extracted.message);
      triggerModalErrorScroll(extracted.status === 429 ? {} : extracted.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-edit-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={handleClose}
        className="absolute inset-0 bg-[#3A2622]/70 backdrop-blur-xs"
        aria-hidden="true"
      />
      <div className="bg-white border border-[#E8DFD8] rounded-3xl shadow-xl w-full max-w-[calc(100vw-32px)] sm:max-w-md max-h-[90dvh] relative z-10 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#E8DFD8] shrink-0">
          <h3
            id="modal-edit-profile-title"
            className="font-editorial text-xl font-semibold text-[#3A2622]"
          >
            Edit Profil Akun
          </h3>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#6E5D58] hover:text-[#3A2622] rounded-full hover:bg-[#FAF7F2] transition-colors duration-150 cursor-pointer -mr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE346E]"
            aria-label="Tutup modal"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
          <div ref={scrollContainerRef} className="overflow-y-auto px-5 sm:px-6 py-5 flex flex-col gap-4 text-left">
            {errorMessage && (
              <div
                ref={alertRef}
                tabIndex={-1}
                role="alert"
                className="rounded-xl border border-[#BE346E]/30 bg-[#F9EBEF] px-3.5 py-2.5 text-sm text-[#9F285B] outline-none"
              >
                {errorMessage}
              </div>
            )}

            <div>
              <label
                htmlFor="edit-profile-email"
                className="block text-xs font-semibold text-[#6E5D58] mb-1.5"
              >
                Email Terdaftar
              </label>
              <input
                id="edit-profile-email"
                type="email"
                value={user.email}
                disabled
                readOnly
                className="input-glass opacity-70 cursor-not-allowed bg-[#FAF7F2]"
              />
            </div>

            <div data-field="name" className="scroll-mt-4 scroll-mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="edit-profile-name"
                  className="block text-xs font-semibold text-[#3A2622]"
                >
                  Nama Lengkap <span className="text-[#BE346E]">*</span>
                </label>
                <span className="text-[11px] text-[#6E5D58] tabular-nums">{name.length}/80</span>
              </div>
              <input
                id="edit-profile-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={80}
                placeholder="Masukkan nama lengkap"
                className={`input-glass ${fieldErrors.name ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError("name");
                }}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "edit-profile-name-error" : undefined}
                required
              />
              {fieldErrors.name && (
                <p id="edit-profile-name-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div data-field="phone_number" className="scroll-mt-4 scroll-mb-4">
              <label
                htmlFor="edit-profile-phone"
                className="block text-xs font-semibold text-[#3A2622] mb-1.5"
              >
                Nomor WhatsApp / HP {!isAdmin && <span className="text-[#BE346E]">*</span>}
              </label>
              <input
                id="edit-profile-phone"
                name="phone_number"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={20}
                placeholder="Contoh: 081234567890"
                className={`input-glass ${fieldErrors.phone_number ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value.replace(/[^0-9+\-\s]/g, ""));
                  clearFieldError("phone_number");
                }}
                aria-invalid={Boolean(fieldErrors.phone_number)}
                aria-describedby={fieldErrors.phone_number ? "edit-profile-phone-error" : undefined}
                required={!isAdmin}
              />
              {fieldErrors.phone_number && (
                <p id="edit-profile-phone-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                  {fieldErrors.phone_number}
                </p>
              )}
              <p className="text-[11px] text-[#6E5D58] mt-1">
                Digunakan untuk konfirmasi reservasi dan pengingat jadwal perawatan.
              </p>
            </div>

            {!isAdmin && (
              <div data-field="address" className="scroll-mt-4 scroll-mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="edit-profile-address"
                    className="block text-xs font-semibold text-[#3A2622]"
                  >
                    Alamat Rumah Utama (Opsional)
                  </label>
                  <span className="text-[11px] text-[#6E5D58] tabular-nums">{address.length}/500</span>
                </div>
                <textarea
                  id="edit-profile-address"
                  name="address"
                  rows={3}
                  maxLength={500}
                  placeholder="Jalan, RT/RW, Kelurahan, Kecamatan, patokan rumah untuk Home Care..."
                  className={`input-glass resize-none ${fieldErrors.address ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    clearFieldError("address");
                  }}
                  aria-invalid={Boolean(fieldErrors.address)}
                  aria-describedby={fieldErrors.address ? "edit-profile-address-error" : undefined}
                />
                {fieldErrors.address && (
                  <p id="edit-profile-address-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                    {fieldErrors.address}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 justify-end px-5 sm:px-6 py-4 border-t border-[#E8DFD8] shrink-0 bg-[#FAF7F2]">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="btn-secondary flex-1 sm:flex-none !min-h-[42px] !px-4 text-sm cursor-pointer disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary flex-1 sm:flex-none !min-h-[42px] !px-5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
