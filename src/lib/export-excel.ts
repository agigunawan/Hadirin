import ExcelJS from 'exceljs';
import {
  parseDataUriImage,
  sanitizeFormula,
  type LoadedExportData,
} from '@/lib/export-columns';

const CENTERED_TEXT_COLUMNS = new Set([
  'no',
  'nip_or_id',
  'gender',
  'phone',
  'bank_account_no',
  'coordinates',
  'waktu',
]);

const TEXT_FORMAT_COLUMNS = new Set(['nip_or_id', 'phone', 'bank_account_no']);

function excelColWidthToPx(widthChars: number): number {
  return Math.round(widthChars * 7 + 5);
}

function pointsToPx(pt: number): number {
  return Math.round((pt * 96) / 72);
}

function computeFittedImageAnchor(params: {
  colIndex: number;
  rowIndexZeroBased: number;
  cellWidthPx: number;
  cellHeightPx: number;
  srcWidth: number | null;
  srcHeight: number | null;
  padX?: number;
  padY?: number;
}) {
  const {
    colIndex,
    rowIndexZeroBased,
    cellWidthPx,
    cellHeightPx,
    srcWidth,
    srcHeight,
    padX = 8,
    padY = 6,
  } = params;

  const maxW = Math.max(16, cellWidthPx - padX * 2);
  const maxH = Math.max(16, cellHeightPx - padY * 2);

  let drawW = maxW;
  let drawH = maxH;
  if (srcWidth && srcHeight && srcWidth > 0 && srcHeight > 0) {
    const scale = Math.min(maxW / srcWidth, maxH / srcHeight);
    drawW = Math.max(8, Math.round(srcWidth * scale));
    drawH = Math.max(8, Math.round(srcHeight * scale));
  }

  const offsetXFrac = Math.max(0.02, (cellWidthPx - drawW) / 2 / cellWidthPx);
  const offsetYFrac = Math.max(0.04, (cellHeightPx - drawH) / 2 / cellHeightPx);

  return {
    tl: {
      col: colIndex + offsetXFrac,
      row: rowIndexZeroBased + offsetYFrac,
    },
    ext: { width: drawW, height: drawH },
  };
}

export async function generateSpjExcelBuffer(
  data: LoadedExportData
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Hadir In — BBKK Tanjung Priok';
  const sheet = workbook.addWorksheet('Daftar Hadir', {
    views: [{ state: 'frozen', ySplit: 6 }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.35,
        right: 0.35,
        top: 0.4,
        bottom: 0.4,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  const colCount = data.columns.length;
  const lastColLetter = sheet.getColumn(colCount).letter;

  sheet.getRow(1).height = 22;
  sheet.mergeCells(`A1:${lastColLetter}1`);
  sheet.getCell('A1').value =
    'BALAI BESAR KEKARANTINAAN KESEHATAN TANJUNG PRIOK';
  sheet.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FF064E3B' } };
  sheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.getRow(2).height = 18;
  sheet.mergeCells(`A2:${lastColLetter}2`);
  sheet.getCell('A2').value = 'REKAPITULASI DAFTAR HADIR PERTEMUAN';
  sheet.getCell('A2').font = { bold: true, size: 11, color: { argb: 'FF1E293B' } };
  sheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.getRow(3).height = 18;
  sheet.mergeCells(`A3:${lastColLetter}3`);
  sheet.getCell('A3').value = sanitizeFormula(`Kegiatan: ${data.event.title}`);
  sheet.getCell('A3').font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
  sheet.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.getRow(4).height = 18;
  sheet.mergeCells(`A4:${lastColLetter}4`);
  sheet.getCell('A4').value = sanitizeFormula(
    `Tanggal: ${data.event.formattedDate}  |  Waktu: ${data.event.formattedTime}  |  Ruang: ${data.event.roomName}`
  );
  sheet.getCell('A4').font = { size: 9, color: { argb: 'FF475569' } };
  sheet.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };
  for (let c = 1; c <= colCount; c++) {
    sheet.getRow(4).getCell(c).border = {
      bottom: { style: 'medium', color: { argb: 'FF047857' } },
    };
  }
  sheet.getRow(5).height = 8;

  const headerRow = sheet.getRow(6);
  headerRow.height = 28;
  data.columns.forEach((col, colIdx) => {
    const cell = headerRow.getCell(colIdx + 1);
    cell.value = col.heading;
    cell.font = { bold: true, size: 9, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF047857' },
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };

    const column = sheet.getColumn(colIdx + 1);
    column.width = col.excelWidth;
  });

  const hasImageColumn = data.columns.some((c) => c.isImage);
  const dataRowHeightPt = hasImageColumn ? 44 : 24;
  const dataRowHeightPx = pointsToPx(dataRowHeightPt);

  if (data.attendees.length === 0) {
    const emptyRow = sheet.getRow(7);
    emptyRow.height = 28;
    sheet.mergeCells(`A7:${lastColLetter}7`);
    const cell = emptyRow.getCell(1);
    cell.value = 'Belum ada data peserta yang terdaftar pada kegiatan ini.';
    cell.font = { italic: true, size: 9, color: { argb: 'FF64748B' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    for (let c = 1; c <= colCount; c++) {
      emptyRow.getCell(c).border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    }
  } else {
    data.attendees.forEach((attendee, rowIdx) => {
      const excelRowNum = 7 + rowIdx;
      const row = sheet.getRow(excelRowNum);
      row.height = dataRowHeightPt;

      data.columns.forEach((col, colIdx) => {
        const cell = row.getCell(colIdx + 1);
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        };

        if (rowIdx % 2 === 1) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8FAFC' },
          };
        }

        if (col.isImage && col.getImage) {
          const isSig = col.id === 'signature';
          const parsed = parseDataUriImage(col.getImage(attendee), { trimPng: isSig });
          if (parsed) {
            const imageId = workbook.addImage({
              base64: parsed.base64,
              extension: parsed.extension,
            });
            const colWidthPx = excelColWidthToPx(col.excelWidth);
            const anchor = computeFittedImageAnchor({
              colIndex: colIdx,
              rowIndexZeroBased: excelRowNum - 1,
              cellWidthPx: colWidthPx,
              cellHeightPx: dataRowHeightPx,
              srcWidth: parsed.width,
              srcHeight: parsed.height,
            });
            sheet.addImage(imageId, anchor);
          } else {
            cell.value = '-';
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          }
          return;
        }

        const val = col.getText(attendee, rowIdx);
        if (col.id === 'no') {
          cell.value = Number(val);
        } else {
          cell.value = sanitizeFormula(val);
          if (TEXT_FORMAT_COLUMNS.has(col.id)) {
            cell.numFmt = '@';
          }
        }
        cell.font = { size: 9, color: { argb: 'FF0F172A' } };
        cell.alignment = {
          horizontal: CENTERED_TEXT_COLUMNS.has(col.id) ? 'center' : 'left',
          vertical: 'middle',
          wrapText: true,
        };
      });
    });
  }

  // Span pengesahan across the rightmost columns totaling at least ~32 Excel width units.
  let sigStartCol = colCount;
  let spanChars = data.columns[colCount - 1]?.excelWidth ?? 15;
  while (sigStartCol > 1 && spanChars < 34) {
    sigStartCol--;
    spanChars += data.columns[sigStartCol - 1]?.excelWidth ?? 15;
  }
  const sigStartLetter = sheet.getColumn(sigStartCol).letter;
  const sigEndLetter = lastColLetter;
  const sigStartRow = 8 + Math.max(data.attendees.length, 1);

  const mergeCentered = (rowNum: number, text: string, font: Partial<ExcelJS.Font>, heightPt = 16) => {
    sheet.getRow(rowNum).height = heightPt;
    if (sigStartCol < colCount) {
      sheet.mergeCells(`${sigStartLetter}${rowNum}:${sigEndLetter}${rowNum}`);
    }
    const cell = sheet.getCell(`${sigStartLetter}${rowNum}`);
    cell.value = sanitizeFormula(text);
    cell.font = font;
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  };

  mergeCentered(sigStartRow, data.pimpinan.dateText ?? '', { size: 9, color: { argb: 'FF0F172A' } });
  mergeCentered(
    sigStartRow + 1,
    data.pimpinan.position || `Ketua ${data.event.workUnit}`,
    { bold: true, size: 9, color: { argb: 'FF0F172A' } },
    22
  );

  const sigImageRowNum = sigStartRow + 2;
  const sigImageRowPt = 52;
  sheet.getRow(sigImageRowNum).height = sigImageRowPt;
  if (sigStartCol < colCount) {
    sheet.mergeCells(`${sigStartLetter}${sigImageRowNum}:${sigEndLetter}${sigImageRowNum}`);
  }

  const pimpinanImg = parseDataUriImage(data.pimpinan.signature, { trimPng: true });
  if (pimpinanImg) {
    const imgId = workbook.addImage({
      base64: pimpinanImg.base64,
      extension: pimpinanImg.extension,
    });
    const spanWidthPx = excelColWidthToPx(spanChars);
    const sigRowPx = pointsToPx(sigImageRowPt);
    const fitted = computeFittedImageAnchor({
      colIndex: 0,
      rowIndexZeroBased: sigImageRowNum - 1,
      cellWidthPx: spanWidthPx,
      cellHeightPx: sigRowPx,
      srcWidth: pimpinanImg.width,
      srcHeight: pimpinanImg.height,
      padX: 14,
      padY: 4,
    });

    // Translate center X offset across the merged rightmost columns.
    const desiredCenterPx = spanWidthPx / 2;
    const drawStartPx = desiredCenterPx - fitted.ext.width / 2;
    let accumPx = 0;
    let anchorCol = sigStartCol - 1;
    let colFrac = 0.05;
    for (let c = sigStartCol; c <= colCount; c++) {
      const cPx = excelColWidthToPx(data.columns[c - 1]?.excelWidth ?? 15);
      if (accumPx + cPx > drawStartPx) {
        anchorCol = c - 1;
        colFrac = Math.max(0, (drawStartPx - accumPx) / cPx);
        break;
      }
      accumPx += cPx;
    }

    sheet.addImage(imgId, {
      tl: { col: anchorCol + colFrac, row: fitted.tl.row },
      ext: fitted.ext,
    });
  }

  mergeCentered(
    sigStartRow + 3,
    data.pimpinan.name || '....................................',
    { bold: true, underline: true, size: 9.5, color: { argb: 'FF0F172A' } },
    18
  );
  mergeCentered(
    sigStartRow + 4,
    `NIP. ${data.pimpinan.nip || '........................'}`,
    { size: 8.5, color: { argb: 'FF334155' } },
    16
  );

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
