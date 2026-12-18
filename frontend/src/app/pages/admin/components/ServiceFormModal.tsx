import type { RefObject } from "react";
import { X } from "@phosphor-icons/react";
import { motion, AnimatePresence } from "motion/react";
import type { ServiceCategory } from "@/types/api.types";
import { formatServiceAge, getServiceClassification } from "@/lib/serviceFormat";
import type { FieldErrorMap } from "@/lib/formErrors";
import { SERVICE_AGE_PRESETS, type ServiceFormState } from "../adminHelpers";

interface ServiceFormModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  data: ServiceFormState | null;
  errors?: FieldErrorMap;
  modalScrollRef?: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onUpdateForm: (patch: Partial<ServiceFormState>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function ServiceFormModal({
  isOpen,
  mode,
  data,
  errors = {},
  modalScrollRef,
  onClose,
  onUpdateForm,
  onSubmit,
}: ServiceFormModalProps) {
  return (
    <AnimatePresence>
      {isOpen && data && (() => {
        const form = data;
        const matchedPreset = SERVICE_AGE_PRESETS.find(
          (p) =>
            p.min === form.age_min_months.trim() &&
            p.max === form.age_max_months.trim() &&
            (p.isMom ? form.category === "mom_treatment" : form.category !== "mom_treatment")
        );
        const selectedAgePreset = matchedPreset ? matchedPreset.id : "custom";
        const previewService = {
          name: form.name,
          category: form.category,
          age_min_months: form.age_min_months.trim() === "" ? null : Number(form.age_min_months),
          age_max_months: form.age_max_months.trim() === "" ? null : Number(form.age_max_months),
        };

        return (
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
              className="glass-panel w-full max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden p-6 relative z-10 border border-[#E8DFD8] shadow-xl flex flex-col gap-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-[#3A2622]">
                  {mode === "create" ? "Tambah Layanan Baru" : "Edit Layanan"}
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1 text-[#6E5D58] hover:text-[#3A2622] rounded-full hover:bg-[#F4EFE8] transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                <div data-field="name" className="scroll-mt-4 scroll-mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="service-name" className="text-xs font-bold text-[#6E5D58] uppercase block">
                      Nama Layanan
                    </label>
                    <span className="text-[11px] text-[#6E5D58] tabular-nums">{form.name.length}/100</span>
                  </div>
                  <input
                    id="service-name"
                    name="name"
                    type="text"
                    maxLength={100}
                    placeholder="Contoh: Baby Massage Classic"
                    className={`input-glass w-full ${errors.name ? "!border-rose-400 focus:!border-rose-500" : ""}`}
                    value={form.name}
                    onChange={(e) => onUpdateForm({ name: e.target.value.slice(0, 100) })}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "service-name-error" : undefined}
                    required
                  />
                  {errors.name && (
                    <p id="service-name-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div data-field="description" className="scroll-mt-4 scroll-mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="service-description" className="text-xs font-bold text-[#6E5D58] uppercase block">
                      Deskripsi Layanan
                    </label>
                    <span className="text-[11px] text-[#6E5D58] tabular-nums">{form.description.length}/600</span>
                  </div>
                  <textarea
                    id="service-description"
                    name="description"
                    maxLength={600}
                    placeholder="Jelaskan detail treatment spa..."
                    className={`input-glass w-full h-22 resize-none py-2.5 ${
                      errors.description ? "!border-rose-400 focus:!border-rose-500" : ""
                    }`}
                    value={form.description}
                    onChange={(e) => onUpdateForm({ description: e.target.value.slice(0, 600) })}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? "service-description-error" : undefined}
                    required
                  />
                  {errors.description && (
                    <p id="service-description-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {errors.description}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div data-field="category" className="scroll-mt-4 scroll-mb-4">
                    <label htmlFor="service-category" className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">
                      Kategori Layanan
                    </label>
                    <select
                      id="service-category"
                      name="category"
                      className={`input-glass w-full cursor-pointer ${
                        errors.category ? "!border-rose-400 focus:!border-rose-500" : ""
                      }`}
                      value={form.category}
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={errors.category ? "service-category-error" : undefined}
                      onChange={(e) => {
                        const nextCategory = e.target.value as ServiceCategory;
                        if (nextCategory === "mom_treatment") {
                          onUpdateForm({
                            category: nextCategory,
                            age_min_months: "216",
                            age_max_months: "",
                          });
                        } else {
                          const curMin = Number(form.age_min_months || "0");
                          if (curMin >= 216 || form.age_max_months.trim() === "") {
                            onUpdateForm({
                              category: nextCategory,
                              age_min_months: "0",
                              age_max_months: "12",
                            });
                          } else {
                            onUpdateForm({ category: nextCategory });
                          }
                        }
                      }}
                    >
                      <option value="baby_and_kids">Baby &amp; Kids Spa</option>
                      <option value="baby_kids_treatment">Baby &amp; Kids Treatment</option>
                      <option value="mom_treatment">Mom Treatment (Ibu)</option>
                    </select>
                    {errors.category && (
                      <p id="service-category-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                        {errors.category}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">Target Usia (Preset)</label>
                    <select
                      className="input-glass w-full cursor-pointer"
                      value={selectedAgePreset}
                      onChange={(e) => {
                        const preset = SERVICE_AGE_PRESETS.find((p) => p.id === e.target.value);
                        if (preset) {
                          onUpdateForm({
                            age_min_months: preset.min,
                            age_max_months: preset.max,
                            category: preset.isMom
                              ? "mom_treatment"
                              : form.category === "mom_treatment"
                                ? "baby_and_kids"
                                : form.category,
                          });
                        }
                      }}
                    >
                      {SERVICE_AGE_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                      {selectedAgePreset === "custom" && <option value="custom">Kustom (Isi Manual)</option>}
                    </select>
                  </div>
                </div>

                <div className="bg-[#FAF7F2] border border-[#E8DFD8] rounded-xl p-3 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#6E5D58] uppercase">Rentang Usia (Bulan)</span>
                    <span className="text-xs font-semibold text-[#9F285B] bg-[#F9EBEF] px-2 py-0.5 rounded-md border border-[#E8DFD8]">
                      Tampil: {formatServiceAge(previewService)} · {getServiceClassification(previewService)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div data-field="age_min_months" className="scroll-mt-4 scroll-mb-4">
                      <label htmlFor="service-age-min" className="text-[11px] font-semibold text-[#6E5D58] block mb-1">
                        Usia Min (Bulan)
                      </label>
                      <input
                        id="service-age-min"
                        name="age_min_months"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="0"
                        className={`input-glass w-full ${
                          errors.age_min_months ? "!border-rose-400 focus:!border-rose-500" : ""
                        }`}
                        value={form.age_min_months}
                        onChange={(e) =>
                          onUpdateForm({ age_min_months: e.target.value.replace(/\D/g, "").slice(0, 4) })
                        }
                        aria-invalid={Boolean(errors.age_min_months)}
                        aria-describedby={errors.age_min_months ? "service-age-min-error" : undefined}
                        required
                      />
                      {errors.age_min_months && (
                        <p id="service-age-min-error" role="alert" className="text-[11px] text-rose-600 mt-1 font-medium">
                          {errors.age_min_months}
                        </p>
                      )}
                    </div>
                    <div data-field="age_max_months" className="scroll-mt-4 scroll-mb-4">
                      <label htmlFor="service-age-max" className="text-[11px] font-semibold text-[#6E5D58] block mb-1">
                        Usia Maks (Bulan)
                      </label>
                      <input
                        id="service-age-max"
                        name="age_max_months"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder={form.category === "mom_treatment" ? "Kosong = Dewasa" : "Maks. 60"}
                        className={`input-glass w-full ${
                          errors.age_max_months ? "!border-rose-400 focus:!border-rose-500" : ""
                        }`}
                        value={form.age_max_months}
                        onChange={(e) =>
                          onUpdateForm({ age_max_months: e.target.value.replace(/\D/g, "").slice(0, 4) })
                        }
                        aria-invalid={Boolean(errors.age_max_months)}
                        aria-describedby={errors.age_max_months ? "service-age-max-error" : undefined}
                      />
                      {errors.age_max_months && (
                        <p id="service-age-max-error" role="alert" className="text-[11px] text-rose-600 mt-1 font-medium">
                          {errors.age_max_months}
                        </p>
                      )}
                    </div>
                  </div>
                  {form.category !== "mom_treatment" && (
                    <p
                      className={`text-[11px] font-medium ${
                        form.is_active &&
                        (Number(form.age_min_months || "0") > 60 ||
                          (form.age_max_months.trim() !== "" && Number(form.age_max_months) > 60))
                          ? "text-rose-600 font-semibold"
                          : "text-[#6E5D58]"
                      }`}
                    >
                      Maksimal 60 bulan (5 tahun) untuk layanan bayi &amp; anak agar sinkron dengan rekomendasi.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div data-field="duration_minutes" className="scroll-mt-4 scroll-mb-4">
                    <label htmlFor="service-duration" className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">
                      Durasi (Menit)
                    </label>
                    <input
                      id="service-duration"
                      name="duration_minutes"
                      type="text"
                      inputMode="numeric"
                      maxLength={3}
                      placeholder="Contoh: 45"
                      className={`input-glass w-full ${
                        errors.duration_minutes ? "!border-rose-400 focus:!border-rose-500" : ""
                      }`}
                      value={form.duration_minutes}
                      onChange={(e) =>
                        onUpdateForm({ duration_minutes: e.target.value.replace(/\D/g, "").slice(0, 3) })
                      }
                      aria-invalid={Boolean(errors.duration_minutes)}
                      aria-describedby={errors.duration_minutes ? "service-duration-error" : undefined}
                      required
                    />
                    {errors.duration_minutes && (
                      <p id="service-duration-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                        {errors.duration_minutes}
                      </p>
                    )}
                  </div>
                  <div data-field="price" className="scroll-mt-4 scroll-mb-4">
                    <label htmlFor="service-price" className="text-xs font-bold text-[#6E5D58] uppercase block mb-1.5">
                      Harga (IDR)
                    </label>
                    <input
                      id="service-price"
                      name="price"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      placeholder="Contoh: 50000"
                      className={`input-glass w-full ${
                        errors.price ? "!border-rose-400 focus:!border-rose-500" : ""
                      }`}
                      value={form.price}
                      onChange={(e) =>
                        onUpdateForm({ price: e.target.value.replace(/\D/g, "").slice(0, 8) })
                      }
                      aria-invalid={Boolean(errors.price)}
                      aria-describedby={errors.price ? "service-price-error" : undefined}
                      required
                    />
                    {errors.price && (
                      <p id="service-price-error" role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                        {errors.price}
                      </p>
                    )}
                    {form.price !== "" && (
                      <p className="text-[11px] font-semibold text-[#6E5D58] mt-1 tabular-nums truncate">
                        Rp {Number(form.price).toLocaleString("id-ID")}
                      </p>
                    )}
                  </div>
                </div>

                {mode === "edit" && (
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="checkbox"
                      id="is_active"
                      className="w-4.5 h-4.5 rounded border-[#D7C9BE] text-[#BE346E] focus:ring-[#BE346E]"
                      checked={form.is_active}
                      onChange={(e) => onUpdateForm({ is_active: e.target.checked })}
                    />
                    <label htmlFor="is_active" className="text-sm font-semibold text-[#3A2622] select-none cursor-pointer">
                      Layanan ini aktif (Tampilkan di menu booking)
                    </label>
                  </div>
                )}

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
                    className="px-5 py-2.5 font-semibold text-sm bg-[#BE346E] hover:bg-[#9F285B] text-white rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        );
      })()}
    </AnimatePresence>
  );
}
