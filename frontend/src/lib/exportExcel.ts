import type { Reservation } from "@/types/api.types";

const STATUS_LABELS: Record<string, string> = {
  pending: "Belum Bayar",
  waiting_verification: "Menunggu Verifikasi",
  confirmed: "Dikonfirmasi",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export interface ExportReservationsExcelOptions {
  reservations: Reservation[];
  periodLabel: string;
  segmentLabel: string;
  getDateStr: (r: Reservation) => string;
  getClassification: (r: Reservation) => "Bayi" | "Anak" | "Ibu";
  isPaid: (r: Reservation) => boolean;
}

export async function exportReservationsToExcel({
  reservations,
  periodLabel,
  segmentLabel,
  getDateStr,
  getClassification,
  isPaid,
}: ExportReservationsExcelOptions): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Mayesha Baby Spa";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Laporan Transaksi", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  const columns = [
    { header: "No", key: "no", width: 6 },
    { header: "Kode Booking", key: "booking_code", width: 22 },
    { header: "Tanggal", key: "date", width: 14 },
    { header: "Jam Sesi", key: "time", width: 18 },
    { header: "Pelanggan", key: "customer", width: 24 },
    { header: "Nama Anak", key: "baby_name", width: 18 },
    { header: "Usia", key: "baby_age", width: 12 },
    { header: "Segmen", key: "segment", width: 11 },
    { header: "Layanan", key: "service", width: 28 },
    { header: "Terapis", key: "therapist", width: 18 },
    { header: "No. WhatsApp", key: "phone", width: 17 },
    { header: "Alamat / Catatan", key: "notes", width: 32 },
    { header: "Status", key: "status", width: 20 },
    { header: "Nominal (Rp)", key: "price", width: 18 },
  ];

  // Configure column widths without auto-inserting header in row 1
  columns.forEach((col, idx) => {
    sheet.getColumn(idx + 1).width = col.width;
  });

  const lastColLetter = "N";
  const nowStr = new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Row 1: Title
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = sheet.getCell("A1");
  titleCell.value = "LAPORAN TRANSAKSI & KEUANGAN — MAYESHA BABY SPA";
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF3A2622" } };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(1).height = 26;

  // Row 2: Subtitle / Filter info
  sheet.mergeCells(`A2:${lastColLetter}2`);
  const subCell = sheet.getCell("A2");
  subCell.value = `Periode: ${periodLabel}  |  Segmen: ${segmentLabel}  |  Total Data: ${reservations.length}  |  Diekspor: ${nowStr} WIB`;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF6E5D58" } };
  subCell.alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(2).height = 18;

  // Row 3: Blank spacer
  sheet.getRow(3).height = 8;

  // Row 4: Table Headers
  const headerRow = sheet.getRow(4);
  headerRow.height = 26;
  const thinBorder = {
    top: { style: "thin" as const, color: { argb: "FFE8DFD8" } },
    left: { style: "thin" as const, color: { argb: "FFE8DFD8" } },
    bottom: { style: "thin" as const, color: { argb: "FFE8DFD8" } },
    right: { style: "thin" as const, color: { argb: "FFE8DFD8" } },
  };

  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFBE346E" } };
    cell.alignment = {
      vertical: "middle",
      horizontal: [0, 1, 2, 3, 6, 7, 12].includes(idx)
        ? "center"
        : idx === 13
          ? "right"
          : "left",
    };
    cell.border = thinBorder;
  });

  // Data rows
  reservations.forEach((r, idx) => {
    const rowNumber = 5 + idx;
    const row = sheet.getRow(rowNumber);
    const dateFormatted = new Date(getDateStr(r)).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    const timeSlot = `${(r.start_time ?? "").slice(0, 5)} - ${(r.end_time ?? "").slice(0, 5)} WIB`;
    const customerInfo = r.user?.name ?? "Pelanggan";
    const notesParts = [r.delivery_address, r.notes].filter(Boolean);
    const notesText = notesParts.length > 0 ? notesParts.join(" | ") : "-";
    const statusText = STATUS_LABELS[r.status] ?? r.status;
    const priceNum = Number(r.total_price) || 0;

    const values = [
      idx + 1,
      r.booking_code,
      dateFormatted,
      timeSlot,
      customerInfo,
      r.baby_name ?? "-",
      r.baby_age != null ? `${r.baby_age} Bln` : "-",
      getClassification(r),
      r.service?.name ?? "-",
      r.therapist?.name ?? "Otomatis",
      r.user?.phone_number ? String(r.user.phone_number) : "-",
      notesText,
      statusText,
      priceNum,
    ];

    const isEven = idx % 2 === 1;
    row.height = 22;

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF3A2622" } };
      cell.border = thinBorder;
      if (isEven) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFAF7F2" } };
      }

      if ([0, 1, 2, 3, 6, 7, 12].includes(colIdx)) {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      } else if (colIdx === 13) {
        cell.alignment = { vertical: "middle", horizontal: "right" };
        cell.numFmt = '"Rp "#,##0';
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF3A2622" } };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left", wrapText: colIdx === 11 };
      }

      // Preserve leading zero on phone number
      if (colIdx === 10) {
        cell.numFmt = "@";
      }

      // Semantic status color
      if (colIdx === 12) {
        const statusColor =
          r.status === "completed" || r.status === "confirmed"
            ? "FF047857"
            : r.status === "cancelled"
              ? "FFBE123C"
              : "FFB45309";
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: statusColor } };
      }
    });
  });

  // Footer summary row
  const totalPaid = reservations
    .filter(isPaid)
    .reduce((sum, r) => sum + (Number(r.total_price) || 0), 0);
  const footerRowNum = 5 + reservations.length;
  const footerRow = sheet.getRow(footerRowNum);
  footerRow.height = 26;

  sheet.mergeCells(`A${footerRowNum}:M${footerRowNum}`);
  const totalLabelCell = footerRow.getCell(1);
  totalLabelCell.value = "TOTAL PENDAPATAN SAH (DIKONFIRMASI & SELESAI)";
  totalLabelCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF9F285B" } };
  totalLabelCell.alignment = { vertical: "middle", horizontal: "right" };

  for (let c = 1; c <= 14; c++) {
    const cell = footerRow.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF9EBEF" } };
    cell.border = {
      top: { style: "medium" as const, color: { argb: "FFBE346E" } },
      bottom: { style: "medium" as const, color: { argb: "FFBE346E" } },
      left: thinBorder.left,
      right: thinBorder.right,
    };
  }

  const totalValueCell = footerRow.getCell(14);
  totalValueCell.value = totalPaid;
  totalValueCell.numFmt = '"Rp "#,##0';
  totalValueCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF9F285B" } };
  totalValueCell.alignment = { vertical: "middle", horizontal: "right" };

  // Enable Excel AutoFilter on header row
  sheet.autoFilter = `A4:${lastColLetter}4`;

  // Trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Laporan_Transaksi_Mayesha_Spa_${new Date().toISOString().split("T")[0]}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
