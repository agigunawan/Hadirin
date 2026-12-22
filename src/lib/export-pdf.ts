import pdfmake from 'pdfmake';
import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import { parseDataUriImage, type LoadedExportData } from '@/lib/export-columns';

const HELVETICA_FONTS = {
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
};

const ALLOWED_STANDARD_FONTS = new Set(Object.values(HELVETICA_FONTS.Helvetica));

pdfmake.addFonts(HELVETICA_FONTS);
pdfmake.setUrlAccessPolicy(() => false);
// pdfmake 0.3 validates built-in standard font names through localAccessPolicy.
pdfmake.setLocalAccessPolicy((filePath) => ALLOWED_STANDARD_FONTS.has(filePath));

const CENTERED_TEXT_COLUMNS = new Set([
  'no',
  'nip_or_id',
  'gender',
  'phone',
  'bank_account_no',
  'coordinates',
  'waktu',
]);

function formatMultiLineText(colId: string, text: string): string {
  if (colId === 'waktu' && text.includes(' ')) {
    const [datePart, timePart] = text.split(' ', 2);
    return `${datePart}\n${timePart}`;
  }
  if (colId === 'coordinates' && text.includes(',')) {
    const [lat, lng] = text.split(',', 2);
    return `${lat.trim()},\n${(lng ?? '').trim()}`;
  }
  return text;
}

function fitProportions(
  srcW: number | null,
  srcH: number | null,
  maxW: number,
  maxH: number
): { width: number; height: number } {
  if (!srcW || !srcH || srcW <= 0 || srcH <= 0) {
    return { width: maxW, height: maxH };
  }
  const scale = Math.min(maxW / srcW, maxH / srcH);
  return {
    width: Math.max(1, srcW * scale),
    height: Math.max(1, srcH * scale),
  };
}

export async function generateSpjPdfBuffer(
  data: LoadedExportData
): Promise<Buffer> {
  const colCount = data.columns.length;
  const isUltraDense = colCount >= 13;
  const isDense = colCount >= 9 && colCount < 13;

  const totalWeight = data.columns.reduce((sum, col) => sum + col.weight, 0) || 1;
  let usedPct = 0;
  const widths = data.columns.map((col, idx) => {
    if (idx === colCount - 1) {
      return `${Math.max(1, 100 - usedPct).toFixed(2)}%`;
    }
    const pct = Number(((col.weight / totalWeight) * 100).toFixed(2));
    usedPct += pct;
    return `${pct}%`;
  });

  const bodyFontSize = isUltraDense ? 6.0 : isDense ? 6.8 : 7.5;
  const headFontSize = isUltraDense ? 5.8 : isDense ? 6.4 : 7.2;
  const sigBoxW = isUltraDense ? 48 : isDense ? 64 : 82;
  const sigBoxH = isUltraDense ? 22 : 26;
  const fotoBoxW = isUltraDense ? 36 : 44;
  const fotoBoxH = isUltraDense ? 28 : 34;

  const headerCells: TableCell[] = data.columns.map((col) => ({
    text: col.heading,
    style: 'tableHeader',
    alignment: 'center',
    margin: [1, 4, 1, 4],
  }));

  const bodyRows: TableCell[][] = data.attendees.map((attendee, rowIdx) =>
    data.columns.map((col): TableCell => {
      if (col.isImage && col.getImage) {
        const isSig = col.id === 'signature';
        const parsed = parseDataUriImage(col.getImage(attendee), { trimPng: isSig });
        if (parsed) {
          const maxW = isSig ? sigBoxW : fotoBoxW;
          const maxH = isSig ? sigBoxH : fotoBoxH;
          const fitted = fitProportions(parsed.width, parsed.height, maxW, maxH);
          const vPad = Math.max(2, (maxH - fitted.height) / 2 + 2);
          return {
            image: parsed.pdfDataUri,
            fit: [maxW, maxH],
            alignment: 'center',
            margin: [1, vPad, 1, vPad],
          };
        }
        return { text: '-', color: '#94a3b8', alignment: 'center', margin: [1, 6, 1, 6] };
      }

      const formatted = formatMultiLineText(col.id, col.getText(attendee, rowIdx));
      return {
        text: formatted,
        alignment: CENTERED_TEXT_COLUMNS.has(col.id) ? 'center' : 'left',
        margin: [2, 4, 2, 4],
      };
    })
  );

  if (bodyRows.length === 0) {
    bodyRows.push([
      {
        text: 'Belum ada data peserta yang terdaftar pada kegiatan ini.',
        colSpan: colCount,
        italics: true,
        color: '#64748b',
        alignment: 'center',
        margin: [0, 14, 0, 14],
        fontSize: 8,
      },
      ...Array.from({ length: Math.max(0, colCount - 1) }, () => ({})),
    ]);
  }

  const pimpinanImg = parseDataUriImage(data.pimpinan.signature, { trimPng: true });
  const sigStack: Content[] = [
    {
      text: data.pimpinan.dateText ?? '',
      fontSize: 8.5,
      alignment: 'center',
      margin: [0, 0, 0, 2],
    },
    {
      text: data.pimpinan.position || `Ketua ${data.event.workUnit}`,
      bold: true,
      fontSize: 8.5,
      alignment: 'center',
      margin: [0, 0, 0, 4],
    },
  ];

  if (pimpinanImg) {
    const fitted = fitProportions(pimpinanImg.width, pimpinanImg.height, 150, 48);
    const vPad = Math.max(2, (52 - fitted.height) / 2);
    sigStack.push({
      image: pimpinanImg.pdfDataUri,
      fit: [150, 48],
      alignment: 'center',
      margin: [0, vPad, 0, vPad],
    });
  } else {
    sigStack.push({ text: '\n\n\n', fontSize: 8 });
  }

  sigStack.push(
    {
      text: data.pimpinan.name || '....................................',
      bold: true,
      decoration: 'underline',
      fontSize: 8.5,
      alignment: 'center',
      margin: [0, 4, 0, 1],
    },
    {
      text: `NIP. ${data.pimpinan.nip || '........................'}`,
      fontSize: 8,
      color: '#334155',
      alignment: 'center',
    }
  );

  // A4 landscape width (841.89pt) minus horizontal margins (20 + 20 = 40pt) = 801.89pt.
  const printableWidth = 801.89;

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [20, 22, 20, 32],
    defaultStyle: {
      font: 'Helvetica',
      fontSize: bodyFontSize,
      lineHeight: 1.2,
      color: '#0f172a',
    },
    styles: {
      tableHeader: {
        bold: true,
        color: '#ffffff',
        fillColor: '#047857',
        fontSize: headFontSize,
      },
    },
    footer: (currentPage, pageCount) => ({
      margin: [20, 6, 20, 0],
      columns: [
        {
          text: `Hadir In — BBKK Tanjung Priok (${data.event.workUnit})`,
          fontSize: 7,
          color: '#64748b',
          alignment: 'left',
        },
        {
          text: `Halaman ${currentPage} dari ${pageCount}`,
          fontSize: 7,
          color: '#64748b',
          alignment: 'right',
        },
      ],
    }),
    content: [
      {
        text: 'BALAI BESAR KEKARANTINAAN KESEHATAN TANJUNG PRIOK',
        bold: true,
        fontSize: 12,
        color: '#064e3b',
        alignment: 'center',
      },
      {
        text: 'REKAPITULASI DAFTAR HADIR PERTEMUAN',
        bold: true,
        fontSize: 10.5,
        color: '#1e293b',
        alignment: 'center',
        margin: [0, 2, 0, 5],
      },
      {
        text: [{ text: 'Kegiatan: ', bold: true, color: '#0f172a' }, data.event.title],
        fontSize: 8.5,
        color: '#334155',
        alignment: 'center',
      },
      {
        text: [
          { text: 'Tanggal: ', bold: true, color: '#0f172a' },
          data.event.formattedDate,
          '   |   ',
          { text: 'Waktu: ', bold: true, color: '#0f172a' },
          data.event.formattedTime,
          '   |   ',
          { text: 'Ruang: ', bold: true, color: '#0f172a' },
          data.event.roomName,
        ],
        fontSize: 8.5,
        color: '#334155',
        alignment: 'center',
        margin: [0, 2, 0, 7],
      },
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: printableWidth,
            y2: 0,
            lineWidth: 1.5,
            lineColor: '#047857',
          },
        ],
        margin: [0, 0, 0, 8],
      },
      {
        table: {
          headerRows: 1,
          widths,
          body: [headerCells, ...bodyRows],
        },
        layout: {
          hLineColor: () => '#94a3b8',
          vLineColor: () => '#94a3b8',
          hLineWidth: () => 0.5,
          vLineWidth: () => 0.5,
          fillColor: (rowIndex: number) =>
            rowIndex === 0 ? '#047857' : rowIndex % 2 === 0 ? '#f8fafc' : null,
          paddingLeft: () => (isUltraDense ? 2 : 3),
          paddingRight: () => (isUltraDense ? 2 : 3),
          paddingTop: () => 2,
          paddingBottom: () => 2,
        },
      },
      {
        unbreakable: true,
        margin: [0, 18, 0, 0],
        columns: [
          { width: '*', text: '' },
          { width: 230, stack: sigStack },
        ],
      },
    ],
  };

  const pdfDoc = pdfmake.createPdf(docDefinition);
  return pdfDoc.getBuffer();
}
