import { useEffect, useRef, useState } from "react";
import {
  Eye,
  EyeSlash as EyeOff,
  CircleNotch as Loader2,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { updatePassword } from "@/services/auth.service";
import { extractLaravelErrors, type FieldErrorMap } from "@/lib/formErrors";
import { useFormAutoScroll } from "@/hooks/useFormAutoScroll";

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const { scrollToFirstError } = useFormAutoScroll();

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setErrorMessage(null);
    setFieldErrors({});
  };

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
        resetForm();
        onClose();
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field] && !(field === "password" && prev.password_confirmation)) return prev;
      const next = { ...prev };
      delete next[field];
      if (field === "password") {
        delete next.password_confirmation;
      }
      return next;
    });
  };

  const triggerModalErrorScroll = (nextErrors: FieldErrorMap) => {
    scrollToFirstError({
      fieldErrors: nextErrors,
      fieldOrder: ["current_password", "password", "password_confirmation"],
      containerRef: scrollContainerRef,
      alertRef,
      scrollToTopOnGeneral: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const clientErrors: FieldErrorMap = {};
    if (!currentPassword) {
      clientErrors.current_password = "Kata sandi saat ini wajib diisi.";
    }
    if (!newPassword) {
      clientErrors.password = "Kata sandi baru wajib diisi.";
    } else if (newPassword.length < 8) {
      clientErrors.password = "Kata sandi baru minimal 8 karakter.";
    } else if (currentPassword && newPassword === currentPassword) {
      clientErrors.password = "Kata sandi baru harus berbeda dari kata sandi saat ini.";
    }
    if (!confirmPassword) {
      clientErrors.password_confirmation = "Konfirmasi kata sandi baru wajib diisi.";
    } else if (newPassword && newPassword !== confirmPassword) {
      clientErrors.password_confirmation = "Konfirmasi kata sandi baru tidak cocok.";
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
      const msg = await updatePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      toast.success(msg || "Kata sandi berhasil diperbarui.");
      resetForm();
      onClose();
    } catch (err: unknown) {
      const extracted = extractLaravelErrors(err, {
        fallbackMessage: "Gagal memperbarui kata sandi.",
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
      aria-labelledby="modal-change-password-title"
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
            id="modal-change-password-title"
            className="font-editorial text-xl font-semibold text-[#3A2622]"
          >
            Ubah Kata Sandi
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

            <div data-field="current_password" className="scroll-mt-4 scroll-mb-4">
              <label
                htmlFor="current-password"
                className="block text-xs font-semibold text-[#3A2622] mb-1.5"
              >
                Kata Sandi Saat Ini
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  name="current_password"
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi saat ini"
                  className={`input-glass pr-12 ${
                    fieldErrors.current_password ? "!border-rose-400 focus:!border-rose-500" : ""
                  }`}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    clearFieldError("current_password");
                  }}
                  aria-invalid={Boolean(fieldErrors.current_password)}
                  aria-describedby={fieldErrors.current_password ? "current-password-error" : undefined}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  aria-label={showCurrent ? "Sembunyikan kata sandi saat ini" : "Tampilkan kata sandi saat ini"}
                  className="absolute right-0 top-0 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#6E5D58] hover:text-[#BE346E] cursor-pointer rounded-r-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE346E]"
                >
                  {showCurrent ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.current_password && (
                <p id="current-password-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                  {fieldErrors.current_password}
                </p>
              )}
            </div>

            <div data-field="password" className="scroll-mt-4 scroll-mb-4">
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold text-[#3A2622] mb-1.5"
              >
                Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  name="password"
                  type={showNew ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  minLength={8}
                  className={`input-glass pr-12 ${fieldErrors.password ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "new-password-error" : undefined}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"}
                  className="absolute right-0 top-0 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#6E5D58] hover:text-[#BE346E] cursor-pointer rounded-r-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE346E]"
                >
                  {showNew ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="new-password-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div data-field="password_confirmation" className="scroll-mt-4 scroll-mb-4">
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-semibold text-[#3A2622] mb-1.5"
              >
                Konfirmasi Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  name="password_confirmation"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi baru"
                  minLength={8}
                  className={`input-glass pr-12 ${
                    fieldErrors.password_confirmation ? "!border-rose-400 focus:!border-rose-500" : ""
                  }`}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError("password_confirmation");
                  }}
                  aria-invalid={Boolean(fieldErrors.password_confirmation)}
                  aria-describedby={fieldErrors.password_confirmation ? "confirm-new-password-error" : undefined}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                  className="absolute right-0 top-0 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#6E5D58] hover:text-[#BE346E] cursor-pointer rounded-r-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE346E]"
                >
                  {showConfirm ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.password_confirmation && (
                <p id="confirm-new-password-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                  {fieldErrors.password_confirmation}
                </p>
              )}
            </div>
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
              {isSubmitting ? "Menyimpan..." : "Simpan Kata Sandi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
