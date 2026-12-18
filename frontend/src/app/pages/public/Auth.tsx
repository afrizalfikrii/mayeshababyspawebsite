import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowLeft,
  EnvelopeSimple as Mail,
  Lock,
  User as UserIcon,
  Phone,
  CircleNotch as Loader2,
  Eye,
  EyeSlash as EyeOff,
  WarningCircle as AlertCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import TurnstileWidget from "@/components/TurnstileWidget";
import { useAuth } from "@/context/AuthContext";
import { extractLaravelErrors, type FieldErrorMap } from "@/lib/formErrors";
import { useFormAutoScroll } from "@/hooks/useFormAutoScroll";
import type { LoginPayload, RegisterPayload } from "@/types/api.types";

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "").trim();

function translateAuthError(text: string): string {
  if (/provided credentials are incorrect/i.test(text) || /invalid credentials/i.test(text)) {
    return "Email atau kata sandi yang Anda masukkan salah. Silakan periksa kembali.";
  }
  if (/email has already been taken/i.test(text)) {
    return "Alamat email ini sudah terdaftar. Silakan gunakan email lain atau langsung masuk.";
  }
  if (/phone number field is required/i.test(text) || /nomor whatsapp.*wajib diisi/i.test(text)) {
    return "Nomor WhatsApp / telepon wajib diisi.";
  }
  if (/password field must be at least/i.test(text)) {
    return "Kata sandi minimal terdiri dari 8 karakter.";
  }
  if (/password confirmation does not match/i.test(text)) {
    return "Konfirmasi kata sandi tidak cocok.";
  }
  if (/email field must be a valid email/i.test(text)) {
    return "Format alamat email tidak valid.";
  }
  if (/turnstile/i.test(text)) {
    return "Verifikasi keamanan gagal atau kedaluwarsa. Silakan centang ulang kotak verifikasi.";
  }
  return text;
}

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetCount, setTurnstileResetCount] = useState(0);
  const [rateLimitMessage, setRateLimitMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const formRef = useRef<HTMLFormElement | null>(null);
  const turnstileWrapperRef = useRef<HTMLDivElement | null>(null);
  const rateLimitAlertRef = useRef<HTMLDivElement | null>(null);
  const { scrollToFirstError } = useFormAutoScroll();
  const { login, register, user } = useAuth();
  const navigate = useNavigate();

  // Form state
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone_number: "",
    password: "",
    password_confirmation: "",
    website: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name] && !(name === "password" && prev.password_confirmation)) {
        return prev;
      }
      const next = { ...prev };
      delete next[name];
      if (name === "password") {
        delete next.password_confirmation;
      }
      return next;
    });
  };

  const focusAndScrollErrors = (errors: FieldErrorMap, scrollToAlert = false) => {
    scrollToFirstError({
      fieldErrors: errors,
      fieldOrder: isLogin
        ? ["email", "password"]
        : ["name", "email", "phone_number", "password", "password_confirmation", "cf_turnstile_response"],
      fieldRefs: {
        cf_turnstile_response: turnstileWrapperRef.current,
      },
      rootRef: formRef,
      alertRef: rateLimitAlertRef,
      scrollToTopOnGeneral: scrollToAlert,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setRateLimitMessage(null);

    const clientErrors: FieldErrorMap = {};
    if (!isLogin && !form.name.trim()) {
      clientErrors.name = "Nama lengkap wajib diisi.";
    }
    if (!form.email.trim()) {
      clientErrors.email = "Alamat email wajib diisi.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      clientErrors.email = "Format alamat email tidak valid.";
    }
    if (!isLogin && !form.phone_number.trim()) {
      clientErrors.phone_number = "Nomor WhatsApp / telepon wajib diisi.";
    }
    if (!form.password) {
      clientErrors.password = "Kata sandi wajib diisi.";
    } else if (!isLogin && form.password.length < 8) {
      clientErrors.password = "Kata sandi minimal terdiri dari 8 karakter.";
    }
    if (!isLogin) {
      if (!form.password_confirmation) {
        clientErrors.password_confirmation = "Konfirmasi kata sandi wajib diisi.";
      } else if (form.password !== form.password_confirmation) {
        clientErrors.password_confirmation = "Konfirmasi kata sandi tidak cocok.";
      }
      if (TURNSTILE_SITE_KEY && !turnstileToken) {
        clientErrors.cf_turnstile_response =
          "Silakan selesaikan verifikasi keamanan (Turnstile) terlebih dahulu.";
      }
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      toast.error(Object.values(clientErrors)[0]);
      focusAndScrollErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      if (isLogin) {
        const payload: LoginPayload = { email: form.email.trim(), password: form.password };
        const loggedUser = await login(payload);
        toast.success("Selamat datang kembali.");
        const destination = loggedUser?.role === "admin" ? "/admin" : "/dashboard";
        navigate(destination, { replace: true });
      } else {
        const payload: RegisterPayload = {
          name: form.name.trim(),
          email: form.email.trim(),
          phone_number: form.phone_number.trim(),
          password: form.password,
          password_confirmation: form.password_confirmation,
          website: form.website,
          ...(turnstileToken ? { cf_turnstile_response: turnstileToken } : {}),
        };
        const newUser = await register(payload);
        toast.success("Pendaftaran berhasil. Selamat datang di Mayesha Baby Spa.");
        const destination = newUser?.role === "admin" ? "/admin" : "/dashboard";
        navigate(destination, { replace: true });
      }
    } catch (error: unknown) {
      const extracted = extractLaravelErrors(error, {
        fallbackMessage: "Terjadi kesalahan, coba lagi.",
        translateMessage: translateAuthError,
      });

      if (!isLogin && TURNSTILE_SITE_KEY) {
        setTurnstileToken("");
        setTurnstileResetCount((prev) => prev + 1);
      }

      if (extracted.status === 429) {
        setRateLimitMessage(extracted.message);
        toast.error(extracted.message);
        focusAndScrollErrors({}, true);
        return;
      }

      setFieldErrors(extracted.fieldErrors);

      const errorMessages = Object.values(extracted.fieldErrors);
      if (errorMessages.length > 0) {
        errorMessages.forEach((msg) => toast.error(msg));
        focusAndScrollErrors(extracted.fieldErrors);
      } else {
        toast.error(extracted.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = (nextLogin?: boolean) => {
    setIsLogin((v) => (typeof nextLogin === "boolean" ? nextLogin : !v));
    setShowPassword(false);
    setShowPasswordConfirmation(false);
    setTurnstileToken("");
    setTurnstileResetCount((prev) => prev + 1);
    setRateLimitMessage(null);
    setFieldErrors({});
    setForm({ name: "", email: "", phone_number: "", password: "", password_confirmation: "", website: "" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-[#FAF7F2]">
      <div className="w-full max-w-5xl bg-white border border-[#E8DFD8] rounded-3xl shadow-sm overflow-hidden grid lg:grid-cols-12">
        {/* Left Editorial Brand Panel (Desktop, Photo-Free) */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#F4EFE8] border-r border-[#E8DFD8] p-8 xl:p-10 flex-col justify-between gap-8">
          <div className="space-y-7">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <img
                src="/logo.png"
                alt="Mayesha Mom, Kids & Baby Spa Logo"
                className="w-12 h-12 object-contain rounded-full shrink-0"
              />
              <div className="leading-tight">
                <span className="font-editorial italic font-semibold text-2xl text-[#BE346E] tracking-tight block">
                  Mayesha
                </span>
                <span className="text-xs font-semibold text-[#3A2622] tracking-wide block -mt-0.5">
                  Mom, Kids &amp; Baby Spa
                </span>
              </div>
            </Link>

            <div className="space-y-2">
              <p className="font-editorial text-2xl font-semibold text-[#3A2622] leading-snug">
                Perawatan lembut untuk <span className="italic text-[#BE346E]">Si Kecil &amp; Bunda</span>
              </p>
              <p className="text-sm text-[#6E5D58] leading-relaxed">
                Nikmati kemudahan mengatur reservasi dan memantau riwayat perawatan dari Ruang Bunda.
              </p>
            </div>

            <ol className="divide-y divide-[#E8DFD8] border-y border-[#E8DFD8]">
              {[
                {
                  num: "01",
                  title: "Kelola Jadwal & Pembayaran",
                  desc: "Pantau status reservasi, unggah bukti QRIS, atau ubah jadwal dari satu tempat.",
                },
                {
                  num: "02",
                  title: "Profil Si Kecil Tersimpan",
                  desc: "Data nama dan usia anak tersimpan otomatis untuk pemesanan berikutnya.",
                },
                {
                  num: "03",
                  title: "Rekomendasi Sesuai Usia",
                  desc: "Dapatkan pilihan perawatan yang tepat sesuai tahap tumbuh kembang anak.",
                },
              ].map((item) => (
                <li key={item.num} className="py-3.5 flex items-start gap-3.5">
                  <span className="font-editorial text-sm font-semibold text-[#BE346E] tabular-nums pt-0.5 shrink-0">
                    {item.num}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#3A2622]">{item.title}</p>
                    <p className="text-xs text-[#6E5D58] leading-relaxed mt-0.5">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="text-xs text-[#6E5D58] flex items-center justify-between gap-2 pt-2">
            <span className="font-medium text-[#3A2622]">Senin – Minggu · 08.30 – 16.30 WIB</span>
            <span>Tegalgede &amp; Home Care</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 mb-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#6E5D58] hover:text-[#BE346E] transition-colors py-1"
            >
              <ArrowLeft size={16} />
              Kembali ke Beranda
            </Link>

            <Link to="/" className="flex lg:hidden items-center gap-2">
              <img
                src="/logo.png"
                alt="Mayesha Logo"
                className="w-9 h-9 object-contain rounded-full"
              />
              <span className="font-editorial italic font-semibold text-base text-[#BE346E]">
                Mayesha
              </span>
            </Link>
          </div>

          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1.5 rounded-2xl bg-[#F4EFE8] border border-[#E8DFD8] mb-7">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                isLogin
                  ? "bg-white text-[#BE346E] shadow-sm ring-1 ring-[#E8DFD8]"
                  : "text-[#6E5D58] hover:text-[#3A2622]"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                !isLogin
                  ? "bg-white text-[#BE346E] shadow-sm ring-1 ring-[#E8DFD8]"
                  : "text-[#6E5D58] hover:text-[#3A2622]"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#3A2622]">
              {isLogin ? "Selamat Datang Kembali" : "Buat Akun Baru"}
            </h1>
            <p className="text-[#6E5D58] text-sm mt-1.5">
              {isLogin
                ? "Masuk untuk mengatur jadwal perawatan Si Kecil dan melihat riwayat reservasi."
                : "Lengkapi data berikut untuk membuat akun dan mulai memesan layanan."}
            </p>
          </div>

          {/* Form */}
          <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {!isLogin && (
              <div data-field="name" className="scroll-mt-8 scroll-mb-8">
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[#3A2622] mb-1.5">
                  Nama Lengkap Bunda / Ayah
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E5D58] z-10 pointer-events-none" size={17} />
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    maxLength={80}
                    placeholder="Contoh: Bunda Meisya"
                    className={`input-glass pl-11 ${fieldErrors.name ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                    value={form.name}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "auth-name-error" : undefined}
                    required
                  />
                </div>
                {fieldErrors.name && (
                  <p id="auth-name-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
            )}

            <div data-field="email" className="scroll-mt-8 scroll-mb-8">
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#3A2622] mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E5D58] z-10 pointer-events-none" size={17} />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  placeholder="nama@email.com"
                  className={`input-glass pl-11 ${fieldErrors.email ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
                  required
                />
              </div>
              {fieldErrors.email && (
                <p id="auth-email-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {!isLogin && (
              <div data-field="phone_number" className="scroll-mt-8 scroll-mb-8">
                <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#3A2622] mb-1.5">
                  Nomor WhatsApp / HP
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E5D58] z-10 pointer-events-none" size={17} />
                  <input
                    id="auth-phone"
                    name="phone_number"
                    type="tel"
                    inputMode="tel"
                    maxLength={20}
                    placeholder="0812xxxxxxxx"
                    className={`input-glass pl-11 tabular-nums ${fieldErrors.phone_number ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                    value={form.phone_number}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.phone_number)}
                    aria-describedby={fieldErrors.phone_number ? "auth-phone-error" : undefined}
                    required
                  />
                </div>
                {fieldErrors.phone_number && (
                  <p id="auth-phone-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                    {fieldErrors.phone_number}
                  </p>
                )}
              </div>
            )}

            <div data-field="password" className="scroll-mt-8 scroll-mb-8">
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#3A2622] mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E5D58] z-10 pointer-events-none" size={17} />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimal 8 karakter"
                  className={`input-glass pl-11 pr-11 ${fieldErrors.password ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 inline-flex items-center justify-center rounded-full text-[#6E5D58] hover:text-[#BE346E] transition-colors cursor-pointer"
                  title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="auth-password-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {!isLogin && (
              <>
                <div data-field="password_confirmation" className="scroll-mt-8 scroll-mb-8">
                  <label htmlFor="auth-password-confirmation" className="block text-xs font-semibold text-[#3A2622] mb-1.5">
                    Konfirmasi Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E5D58] z-10 pointer-events-none" size={17} />
                    <input
                      id="auth-password-confirmation"
                      name="password_confirmation"
                      type={showPasswordConfirmation ? "text" : "password"}
                      placeholder="Ulangi kata sandi"
                      className={`input-glass pl-11 pr-11 ${fieldErrors.password_confirmation ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                      value={form.password_confirmation}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.password_confirmation)}
                      aria-describedby={fieldErrors.password_confirmation ? "auth-password-confirmation-error" : undefined}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordConfirmation((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 inline-flex items-center justify-center rounded-full text-[#6E5D58] hover:text-[#BE346E] transition-colors cursor-pointer"
                      title={showPasswordConfirmation ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                      aria-label={showPasswordConfirmation ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                    >
                      {showPasswordConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {fieldErrors.password_confirmation && (
                    <p id="auth-password-confirmation-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {fieldErrors.password_confirmation}
                    </p>
                  )}
                </div>

                {/* Honeypot anti-spam (hidden visually & from keyboard/autofill, attracts automated bots) */}
                <div
                  aria-hidden="true"
                  data-honeypot="true"
                  className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden opacity-0 pointer-events-none"
                >
                  <label htmlFor="hp-website">Website</label>
                  <input
                    id="hp-website"
                    name="website"
                    type="text"
                    data-honeypot="true"
                    tabIndex={-1}
                    autoComplete="new-password"
                    value={form.website}
                    onChange={handleChange}
                  />
                </div>

                {TURNSTILE_SITE_KEY && (
                  <div
                    ref={turnstileWrapperRef}
                    data-field="cf_turnstile_response"
                    tabIndex={-1}
                    aria-invalid={Boolean(fieldErrors.cf_turnstile_response)}
                    className={`scroll-mt-8 scroll-mb-8 rounded-2xl transition-colors outline-none ${
                      fieldErrors.cf_turnstile_response
                        ? "p-2 border border-rose-300 bg-rose-50/50"
                        : ""
                    }`}
                  >
                    <TurnstileWidget
                      siteKey={TURNSTILE_SITE_KEY}
                      resetTrigger={turnstileResetCount}
                      onSuccess={(token) => {
                        setTurnstileToken(token);
                        setFieldErrors((prev) => {
                          if (!prev.cf_turnstile_response) return prev;
                          const next = { ...prev };
                          delete next.cf_turnstile_response;
                          return next;
                        });
                      }}
                      onExpire={() => setTurnstileToken("")}
                      onError={() => {
                        setTurnstileToken("");
                        toast.error("Widget verifikasi keamanan gagal dimuat. Silakan muat ulang halaman.");
                      }}
                    />
                    {fieldErrors.cf_turnstile_response && (
                      <p role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                        {fieldErrors.cf_turnstile_response}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            {rateLimitMessage && (
              <div
                ref={rateLimitAlertRef}
                tabIndex={-1}
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 scroll-mt-8 outline-none"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <span>{rateLimitMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full mt-2 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading && <Loader2 size={18} className="animate-spin" />}
              {isLogin ? "Masuk Sekarang" : "Daftar Akun"}
            </button>
          </form>

          {/* Switch mode */}
          <div className="mt-6 text-center text-sm text-[#6E5D58]">
            {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
            <button
              type="button"
              onClick={() => switchMode(!isLogin)}
              className="text-[#BE346E] font-semibold hover:underline cursor-pointer"
            >
              {isLogin ? "Daftar di sini" : "Masuk"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}