import type { Reservation } from "@/types/api.types";
import { getReservationClassification, getReservationDateStr } from "../adminHelpers";

interface ReportPrintTemplateProps {
  reportStartDate: string;
  reportEndDate: string;
  reportSegment: "all" | "Bayi" | "Anak" | "Ibu";
  reportFilteredReservations: Reservation[];
  filteredTotalRevenue: number;
  filteredSegmentStats: {
    Bayi: { count: number; revenue: number };
    Anak: { count: number; revenue: number };
    Ibu: { count: number; revenue: number };
  };
}

export default function ReportPrintTemplate({
  reportStartDate,
  reportEndDate,
  reportSegment,
  reportFilteredReservations,
  filteredTotalRevenue,
  filteredSegmentStats,
}: ReportPrintTemplateProps) {
  return (
    <div className="hidden print:block text-[#3A2622] p-8">
      <div className="text-center border-b-2 border-[#3A2622] pb-4 mb-6">
        <h1 className="text-2xl font-bold uppercase tracking-wide">Mayesha Mom, Kids &amp; Baby Spa</h1>
        <p className="text-sm text-[#6E5D58]">Laporan Transaksi, Keuangan &amp; Analitik Layanan Spa</p>
        <p className="text-xs text-[#6E5D58] mt-1">
          Periode Filter:{" "}
          {reportStartDate || reportEndDate
            ? `${reportStartDate || "Awal"} s/d ${reportEndDate || "Sekarang"}`
            : "Semua Periode"}{" "}
          | Klasifikasi: {reportSegment === "all" ? "Semua (Bayi, Anak, Ibu)" : reportSegment} | Dicetak pada:{" "}
          {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      <h2 className="text-base font-bold mb-4 uppercase text-center">Ringkasan Kuantitatif Laporan</h2>

      <div className="grid grid-cols-4 gap-4 mb-8 border border-[#D7C9BE] p-4 rounded-xl text-center">
        <div>
          <p className="text-[10px] text-[#6E5D58] font-bold uppercase tracking-wider">Total Transaksi</p>
          <p className="text-base font-extrabold mt-0.5">{reportFilteredReservations.length} Sesi</p>
        </div>
        <div>
          <p className="text-[10px] text-[#6E5D58] font-bold uppercase tracking-wider">Segmen Bayi / Anak</p>
          <p className="text-base font-extrabold mt-0.5">
            {filteredSegmentStats.Bayi.count} Bayi / {filteredSegmentStats.Anak.count} Anak
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#6E5D58] font-bold uppercase tracking-wider">Segmen Ibu</p>
          <p className="text-base font-extrabold mt-0.5">{filteredSegmentStats.Ibu.count} Sesi</p>
        </div>
        <div>
          <p className="text-[10px] text-[#6E5D58] font-bold uppercase tracking-wider">Total Pendapatan</p>
          <p className="text-base font-extrabold mt-0.5 text-[#BE346E]">
            Rp {filteredTotalRevenue.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      <h2 className="text-xs font-bold mb-3 uppercase tracking-wider">
        Tabel Rekapitulasi Data Transaksi &amp; Keuangan
      </h2>
      <table className="w-full text-left border-collapse border border-[#D7C9BE] text-[9px]">
        <thead>
          <tr className="bg-[#F4EFE8] border-b border-[#D7C9BE]">
            <th className="p-1.5 border border-[#D7C9BE] font-bold text-center">1. NO</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">2. Tanggal &amp; Jam</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">3. ID &amp; Customer</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">4. Nama Anak &amp; Umur</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">5. Klasifikasi</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">6. Tindakan/Layanan</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">7. Terapis</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">8. No WA</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold">9. Catatan</th>
            <th className="p-1.5 border border-[#D7C9BE] font-bold text-right">10. Tarif</th>
          </tr>
        </thead>
        <tbody>
          {reportFilteredReservations.map((r, idx) => {
            const phone = r.user?.phone_number ?? "-";
            const cls = getReservationClassification(r);
            return (
              <tr key={r.id} className="border-b border-[#E8DFD8]">
                <td className="p-1.5 border border-[#D7C9BE] text-center font-bold">{idx + 1}</td>
                <td className="p-1.5 border border-[#D7C9BE]">
                  {new Date(getReservationDateStr(r)).toLocaleDateString("id-ID", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}{" "}
                  ({(r.start_time ?? "").slice(0, 5)})
                </td>
                <td className="p-1.5 border border-[#D7C9BE] font-semibold max-w-[120px] break-words [overflow-wrap:anywhere]">
                  #{r.user?.id ?? "-"} {r.user?.name ?? "-"} ({r.booking_code})
                </td>
                <td className="p-1.5 border border-[#D7C9BE] max-w-[110px] break-words [overflow-wrap:anywhere]">
                  {r.baby_name} ({r.baby_age} Bln)
                </td>
                <td className="p-1.5 border border-[#D7C9BE] font-bold">{cls}</td>
                <td className="p-1.5 border border-[#D7C9BE] font-semibold max-w-[110px] break-words [overflow-wrap:anywhere]">
                  {r.service?.name}
                </td>
                <td className="p-1.5 border border-[#D7C9BE] max-w-[90px] break-words [overflow-wrap:anywhere]">
                  {r.therapist?.name ?? "Otomatis"}
                </td>
                <td className="p-1.5 border border-[#D7C9BE] font-mono break-all">{phone}</td>
                <td className="p-1.5 border border-[#D7C9BE] max-w-[110px] break-words [overflow-wrap:anywhere]">
                  {r.notes ?? "-"}
                </td>
                <td className="p-1.5 border border-[#D7C9BE] font-bold text-right">
                  Rp {Number(r.total_price).toLocaleString("id-ID")}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-[#F4EFE8] font-bold">
            <td colSpan={9} className="p-2 border border-[#D7C9BE] text-right uppercase">
              Total Pendapatan ({reportFilteredReservations.length} Transaksi):
            </td>
            <td className="p-2 border border-[#D7C9BE] text-right font-extrabold">
              Rp {filteredTotalRevenue.toLocaleString("id-ID")}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Signature */}
      <div className="mt-12 flex justify-end">
        <div className="text-center w-48">
          <p className="text-[10px]">Mengetahui,</p>
          <p className="text-[10px] font-bold mt-1">Pemilik Mayesha Baby Spa</p>
          <div className="h-16"></div>
          <p className="text-[10px] border-t border-[#3A2622] pt-1 font-bold">( ____________________ )</p>
        </div>
      </div>
    </div>
  );
}
