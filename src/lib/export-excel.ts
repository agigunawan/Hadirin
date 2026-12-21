import ExcelJS from 'exceljs';
import {
  parseDataUriImage,
  sanitizeFormula,
  type LoadedExportData,
} from '@/lib/export-columns';

export async function generateSpjExcelBuffer(
  data: LoadedExportData
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Hadir In — BBKK Tanjung Priok';
  const sheet = workbook.addWorksheet('Daftar Hadir');

  const colCount = data.columns.length;
  const lastColLetter = sheet.getColumn(colCount).letter;

  sheet.mergeCells(`A1:${lastColLetter}1`);
  sheet.getCell('A1').value =
    'BALAI BESAR KEKARANTINAAN KESEHATAN TANJUNG PRIOK';
  sheet.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FF064E3B' } };
  sheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.mergeCells(`A2:${lastColLetter}2`);
  sheet.getCell('A2').value = 'REKAPITULASI DAFTAR HADIR KEGIATAN';
  sheet.getCell('A2').font = { bold: true, size: 11, color: { argb: 'FF1E293B' } };
  sheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.mergeCells(`A3:${lastColLetter}3`);
  sheet.getCell('A3').value = sanitizeFormula(data.event.title);
  sheet.getCell('A3').font = { bold: true, size: 10 };
  sheet.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.mergeCells(`A4:${lastColLetter}4`);
  sheet.getCell('A4').value = sanitizeFormula(
    `Ruang: ${data.event.roomName} | Tanggal: ${data.event.formattedDate} | Waktu: ${data.event.formattedTime} | Unit: ${data.event.workUnit}`
  );
  sheet.getCell('A4').font = { size: 9, color: { argb: 'FF475569' } };
  sheet.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };

  const headerRow = sheet.getRow(6);
  headerRow.height = 24;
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
    column.width = col.isImage ? 18 : Math.max(10, Math.round(col.weight * 2.2));
  });

  data.attendees.forEach((attendee, rowIdx) => {
    const excelRowNum = 7 + rowIdx;
    const row = sheet.getRow(excelRowNum);
    row.height = 46;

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
        const parsed = parseDataUriImage(col.getImage(attendee));
        if (parsed) {
          const imageId = workbook.addImage({
            base64: parsed.pdfDataUri,
            extension: parsed.extension,
          });
          sheet.addImage(imageId, {
            tl: { col: colIdx + 0.15, row: excelRowNum - 1 + 0.1 },
            ext: { width: col.id === 'swafoto' ? 54 : 84, height: 40 },
          });
        } else {
          cell.value = '-';
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }
      } else {
        const val = col.getText(attendee, rowIdx);
        cell.value = col.id === 'no' ? Number(val) : sanitizeFormula(val);
        cell.font = { size: 9 };
        cell.alignment = {
          horizontal: col.id === 'no' || col.id === 'waktu' ? 'center' : 'left',
          vertical: 'middle',
          wrapText: true,
        };
      }
    });
  });

  const sigCol = Math.max(1, colCount - 2);
  const sigStartRow = 9 + data.attendees.length;
  sheet.getCell(sigStartRow, sigCol).value = sanitizeFormula(data.pimpinan.dateText ?? '');
  sheet.getCell(sigStartRow, sigCol).font = { size: 9 };
  sheet.getCell(sigStartRow + 1, sigCol).value = sanitizeFormula(
    data.pimpinan.position || `Ketua ${data.event.workUnit}`
  );
  sheet.getCell(sigStartRow + 1, sigCol).font = { bold: true, size: 9 };

  const pimpinanImg = parseDataUriImage(data.pimpinan.signature);
  if (pimpinanImg) {
    sheet.getRow(sigStartRow + 2).height = 48;
    const imgId = workbook.addImage({
      base64: pimpinanImg.pdfDataUri,
      extension: pimpinanImg.extension,
    });
    sheet.addImage(imgId, {
      tl: { col: sigCol - 1 + 0.1, row: sigStartRow + 1.1 },
      ext: { width: 110, height: 44 },
    });
  }

  sheet.getCell(sigStartRow + 4, sigCol).value = sanitizeFormula(data.pimpinan.name);
  sheet.getCell(sigStartRow + 4, sigCol).font = {
    bold: true,
    underline: true,
    size: 9,
  };
  sheet.getCell(sigStartRow + 5, sigCol).value = `NIP. ${sanitizeFormula(data.pimpinan.nip)}`;
  sheet.getCell(sigStartRow + 5, sigCol).font = { size: 9 };

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
