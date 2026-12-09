import {
  CheckCircle,
  XCircle,
  X,
  Image as FileImage,
  FileText,
  ChatCircle as MessageCircle,
  MagnifyingGlassPlus as ZoomIn,
  MagnifyingGlassMinus as ZoomOut,
  ArrowSquareOut as ExternalLink,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "motion/react";
import type { Reservation } from "@/types/api.types";
import { getStorageUrl } from "@/lib/axios";
import { getWaLinkFromPhone } from "../adminHelpers";

interface ProofVerificationModalProps {
  selectedProof: Reservation | null;
  proofImgError: boolean;
  zoomedProofImage: string | null;
  zoomScale: number;
  onClose: () => void;
  onProofImgError: () => void;
  onOpenZoom: (imageUrl: string) => void;
  onCloseZoom: () => void;
  onZoomChange: (updater: (prev: number) => number) => void;
  onResetZoom: () => void;
  onVerify: (id: number, action: "confirmed" | "cancelled") => void;
}

export default function ProofVerificationModal({
  selectedProof,
  proofImgError,
  zoomedProofImage,
  zoomScale,
  onClose,
  onProofImgError,
  onOpenZoom,
  onCloseZoom,
  onZoomChange,
  onResetZoom,
  onVerify,
}: ProofVerificationModalProps) {
  return (
    <>
      <AnimatePresence>
        {selectedProof && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="absolute inset-0 bg-[#3A2622]/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="glass-panel w-full max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden p-6 relative z-10 border border-[#E8DFD8] shadow-xl flex flex-col gap-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-[#3A2622]">Bukti Pembayaran QRIS</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1 text-[#6E5D58] hover:text-[#6E5D58] rounded-full hover:bg-[#F4EFE8] transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Booking Info Summary */}
              <div className="grid grid-cols-2 gap-4 bg-[#F7F3EE] p-4 rounded-xl border border-[#E8DFD8] text-sm">
                <div>
                  <p className="text-xs text-[#6E5D58] uppercase font-bold tracking-wider">Kode Booking</p>
                  <p className="font-mono font-bold text-[#3A2622]">{selectedProof.booking_code}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E5D58] uppercase font-bold tracking-wider">Total Pembayaran</p>
                  <p className="font-bold text-[#BE346E]">Rp {selectedProof.total_price.toLocaleString("id-ID")}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6E5D58] uppercase font-bold tracking-wider">Pelanggan</p>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 min-w-0">
                    <p className="font-semibold text-[#3A2622] break-words [overflow-wrap:anywhere]">
                      {selectedProof.user?.name}
                    </p>
                    {selectedProof.user?.phone_number && (
                      <a
                        href={getWaLinkFromPhone(
                          selectedProof.user.phone_number,
                          `Halo Kak ${selectedProof.user.name || "Bunda"}, kami dari Admin Mayesha Baby Spa terkait konfirmasi bukti pembayaran reservasi (${selectedProof.booking_code}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366]/25 border border-[#25D366]/30 transition-colors shrink-0"
                        title="Chat WhatsApp Pelanggan"
                      >
                        <MessageCircle size={11} className="text-[#25D366]" />
                        <span>Chat WA</span>
                      </a>
                    )}
                  </div>
                  {selectedProof.user?.phone_number && (
                    <p className="text-xs text-[#6E5D58] font-mono mt-0.5">{selectedProof.user.phone_number}</p>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6E5D58] uppercase font-bold tracking-wider">Layanan</p>
                  <p className="font-medium text-[#3A2622] break-words [overflow-wrap:anywhere]">
                    {selectedProof.service?.name}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6E5D58] uppercase font-bold tracking-wider">Bayi Gemes</p>
                  <p className="font-semibold text-[#3A2622] break-words [overflow-wrap:anywhere]">
                    {selectedProof.baby_name} ({selectedProof.baby_age} Bulan)
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6E5D58] uppercase font-bold tracking-wider">Catatan Khusus</p>
                  <p className="font-medium text-[#3A2622] text-xs italic break-words [overflow-wrap:anywhere]">
                    {selectedProof.notes ?? "Tidak ada catatan."}
                  </p>
                </div>
                {selectedProof.delivery_address && (
                  <div className="col-span-2 min-w-0">
                    <p className="text-xs text-[#6E5D58] uppercase font-bold tracking-wider">
                      Alamat Kunjungan (Home Care)
                    </p>
                    <div className="text-xs text-[#3A2622] bg-white p-2.5 rounded-lg border border-[#E8DFD8] mt-1 space-y-1.5 min-w-0 overflow-hidden break-words [overflow-wrap:anywhere]">
                      <p className="break-words [overflow-wrap:anywhere]">
                        {selectedProof.delivery_address
                          .replace(/\n? Titik GPS: https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/g, "")
                          .trim() || "Titik GPS telah disematkan."}
                      </p>
                      {selectedProof.delivery_address.match(/https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/g)?.map((link, idx) => (
                        <a
                          key={idx}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#BE346E] hover:text-[#BE346E] font-bold underline text-[11px]"
                        >
                          Buka Rute Google Maps →
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Proof Image or PDF */}
              {selectedProof.payment_proof_url && /\.pdf($|\?)/i.test(selectedProof.payment_proof_url) ? (
                <div className="w-full bg-[#F4EFE8] rounded-xl border border-[#E8DFD8] p-6 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#F9EBEF] text-[#BE346E] flex items-center justify-center">
                    <FileText size={28} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#3A2622]">Dokumen Bukti Transfer (PDF)</p>
                    <p className="text-xs text-[#6E5D58] mt-0.5">
                      Pelanggan mengunggah bukti pembayaran dalam format PDF.
                    </p>
                  </div>
                  <a
                    href={getStorageUrl(selectedProof.payment_proof_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary !min-h-[38px] !px-4 text-xs inline-flex items-center gap-1.5"
                  >
                    <ExternalLink size={14} /> Buka Dokumen PDF
                  </a>
                </div>
              ) : (
                <div
                  onClick={() => {
                    if (selectedProof.payment_proof_url && !proofImgError) {
                      onOpenZoom(getStorageUrl(selectedProof.payment_proof_url));
                    }
                  }}
                  className={`w-full aspect-video bg-[#F4EFE8] rounded-xl overflow-hidden border border-[#E8DFD8] relative flex items-center justify-center ${
                    selectedProof.payment_proof_url && !proofImgError ? "cursor-zoom-in group" : ""
                  }`}
                  title={selectedProof.payment_proof_url && !proofImgError ? "Klik untuk melihat gambar ukuran penuh" : undefined}
                >
                  {selectedProof.payment_proof_url && !proofImgError ? (
                    <>
                      <img
                        src={getStorageUrl(selectedProof.payment_proof_url)}
                        alt="Bukti Transfer QRIS"
                        className="w-full h-full object-contain transition-transform group-hover:scale-[1.02]"
                        onError={onProofImgError}
                      />
                      <div className="absolute inset-0 bg-[#3A2622]/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-semibold text-xs backdrop-blur-[1px]">
                        <ZoomIn size={18} />
                        <span>Klik untuk perbesar layar penuh</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-[#6E5D58] flex flex-col items-center gap-2 p-4 text-center">
                      <FileImage size={40} className="text-[#D7C9BE]" />
                      <p className="text-xs font-semibold text-[#6E5D58]">Gambar bukti transfer tidak dapat dimuat</p>
                      <p className="text-[11px] text-[#6E5D58]">File pada server sementara mungkin telah terhapus saat redeploy.</p>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end mt-2">
                <button
                  type="button"
                  onClick={() => onVerify(selectedProof.id, "cancelled")}
                  className="px-5 py-2.5 font-semibold text-sm border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl flex items-center gap-2 transition-all cursor-pointer"
                >
                  <XCircle size={16} /> Tolak Pembayaran
                </button>
                <button
                  type="button"
                  onClick={() => onVerify(selectedProof.id, "confirmed")}
                  className="px-5 py-2.5 font-semibold text-sm bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-100 hover:shadow transition-all cursor-pointer"
                >
                  <CheckCircle size={16} /> Konfirmasi / Terima
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Image Lightbox Fullscreen Modal ────────────────────────────────── */}
      <AnimatePresence>
        {zoomedProofImage && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#3A2622]/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative max-w-4xl max-h-[92vh] w-full flex flex-col items-center"
            >
              <div className="w-full flex items-center justify-between pb-3 text-white">
                <span className="text-xs font-semibold bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm border border-white/20">
                  Perbesaran: {Math.round(zoomScale * 100)}%
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onZoomChange((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))))}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition-all text-white cursor-pointer"
                    title="Perkecil (-)"
                  >
                    <ZoomOut size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={onResetZoom}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition-all text-white cursor-pointer"
                    title="Reset Ukuran (100%)"
                  >
                    100%
                  </button>

                  <button
                    type="button"
                    onClick={() => onZoomChange((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))))}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition-all text-white cursor-pointer"
                    title="Perbesar (+)"
                  >
                    <ZoomIn size={18} />
                  </button>

                  <a
                    href={zoomedProofImage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition-all text-white cursor-pointer inline-flex items-center"
                    title="Buka Gambar di Tab Baru"
                  >
                    <ExternalLink size={18} />
                  </a>

                  <button
                    type="button"
                    onClick={onCloseZoom}
                    className="p-2 rounded-xl bg-rose-500/80 hover:bg-rose-600 border border-rose-400/40 transition-all text-white cursor-pointer ml-2"
                    title="Tutup (Esc)"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="w-full max-h-[82vh] overflow-auto rounded-2xl bg-[#3A2622]/50 border border-white/10 p-2 flex items-center justify-center shadow-2xl">
                <img
                  src={zoomedProofImage}
                  alt="Bukti Transfer Diperbesar"
                  style={{ transform: `scale(${zoomScale})`, transformOrigin: "center center" }}
                  className="max-h-[78vh] object-contain transition-transform duration-200 select-none shadow-lg rounded-lg"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
