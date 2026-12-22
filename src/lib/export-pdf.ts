import fs from 'node:fs';
import path from 'node:path';
import pdfmake from 'pdfmake';
import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import {
  formatWib,
  parseDataUriImage,
  type LoadedExportData,
} from '@/lib/export-columns';

type AlignedTableCell = TableCell & {
  verticalAlignment?: 'top' | 'middle' | 'bottom';
};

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

let cachedLogoDataUri: string | null | undefined;

function getLogoDataUri(): string | null {
  if (cachedLogoDataUri !== undefined) return cachedLogoDataUri;
  const candidates = [
    path.resolve(process.cwd(), 'public/logo-bbkk.png'),
    path.resolve(process.cwd(), 'dist/client/logo-bbkk.png'),
  ];
  for (const logoPath of candidates) {
    try {
      if (fs.existsSync(logoPath)) {
        const base64 = fs.readFileSync(logoPath).toString('base64');
        cachedLogoDataUri = `data:image/png;base64,${base64}`;
        return cachedLogoDataUri;
      }
    } catch {
      // Try next candidate
    }
  }
  cachedLogoDataUri = null;
  return null;
}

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

function isRenderableImage(parsed: ReturnType<typeof parseDataUriImage>): boolean {
  return Boolean(
    parsed &&
      parsed.buffer.length >= 24 &&
      parsed.width &&
      parsed.height &&
      parsed.width > 0 &&
      parsed.height > 0
  );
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
  const headFontSize = isUltraDense ? 5.6 : isDense ? 6.3 : 7.0;
  const sigBoxW = isUltraDense ? 46 : isDense ? 62 : 80;
  const sigBoxH = isUltraDense ? 22 : isDense ? 26 : 28;
  const fotoBoxW = isUltraDense ? 30 : isDense ? 36 : 42;
  const fotoBoxH = isUltraDense ? 30 : isDense ? 36 : 42;

  const headerCells: AlignedTableCell[] = data.columns.map((col) => ({
    text: col.heading,
    style: 'tableHeader',
    alignment: 'center',
    verticalAlignment: 'middle',
    margin: [1, 4, 1, 4],
  }));

  const bodyRows: AlignedTableCell[][] = data.attendees.map((attendee, rowIdx) =>
    data.columns.map((col): AlignedTableCell => {
      if (col.isImage && col.getImage) {
        const isSig = col.id === 'signature';
        const parsed = parseDataUriImage(col.getImage(attendee), { trimPng: isSig });
        if (parsed && isRenderableImage(parsed)) {
          return {
            image: parsed.pdfDataUri,
            fit: isSig ? [sigBoxW, sigBoxH] : [fotoBoxW, fotoBoxH],
            alignment: 'center',
            verticalAlignment: 'middle',
            margin: isSig ? [2, 3, 2, 3] : [2, 4, 2, 4],
          };
        }
        return {
          text: '-',
          color: '#94a3b8',
          alignment: 'center',
          verticalAlignment: 'middle',
          margin: [2, 4, 2, 4],
        };
      }

      const formatted = formatMultiLineText(col.id, col.getText(attendee, rowIdx));
      return {
        text: formatted,
        alignment:
          formatted === '-' || CENTERED_TEXT_COLUMNS.has(col.id) ? 'center' : 'left',
        color: formatted === '-' ? '#94a3b8' : '#0f172a',
        verticalAlignment: 'middle',
        margin: [2, 3, 2, 3],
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
        verticalAlignment: 'middle',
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
      fontSize: 8.2,
      color: '#334155',
      alignment: 'center',
      margin: [0, 0, 0, 2],
    },
    {
      text: data.pimpinan.position || `Ketua ${data.event.workUnit}`,
      bold: true,
      fontSize: 8.5,
      color: '#0f172a',
      alignment: 'center',
      margin: [0, 0, 0, 6],
    },
  ];

  if (pimpinanImg && isRenderableImage(pimpinanImg)) {
    sigStack.push({
      image: pimpinanImg.pdfDataUri,
      fit: [120, 42],
      alignment: 'center',
      margin: [0, 2, 0, 4],
    });
  } else {
    sigStack.push({
      text: ' ',
      fontSize: 8,
      margin: [0, 0, 0, 40],
    });
  }

  sigStack.push(
    {
      text: data.pimpinan.name || '....................................',
      bold: true,
      decoration: 'underline',
      fontSize: 8.5,
      color: '#0f172a',
      alignment: 'center',
      margin: [0, 2, 0, 1],
    },
    {
      text: `NIP. ${data.pimpinan.nip || '........................'}`,
      fontSize: 7.8,
      color: '#334155',
      alignment: 'center',
    }
  );

  // A4 landscape width (841.89pt) minus horizontal margins (22 + 22 = 44pt) = 797.89pt.
  const pageMarginX = 22;
  const printableWidth = 841.89 - pageMarginX * 2;
  const logoDataUri = getLogoDataUri();
  const printedAt = formatWib(new Date());

  const headerBlock: Content = {
    columns: [
      logoDataUri
        ? {
            image: logoDataUri,
            fit: [96, 36],
            width: 100,
            alignment: 'left',
            margin: [0, 3, 0, 0],
          }
        : { width: 100, text: '' },
      {
        width: '*',
        stack: [
          {
            text: 'KEMENTERIAN KESEHATAN REPUBLIK INDONESIA',
            fontSize: 7.5,
            bold: true,
            color: '#475569',
            alignment: 'center',
            characterSpacing: 0.6,
          },
          {
            text: 'BALAI BESAR KEKARANTINAAN KESEHATAN TANJUNG PRIOK',
            bold: true,
            fontSize: 12,
            color: '#064e3b',
            alignment: 'center',
            margin: [0, 1, 0, 2],
          },
          {
            text: 'REKAPITULASI DAFTAR HADIR PERTEMUAN',
            bold: true,
            fontSize: 9.5,
            color: '#1e293b',
            alignment: 'center',
          },
        ],
      },
      { width: 100, text: '' },
    ],
    margin: [0, 0, 0, 6],
  };

  const metadataCard: Content = {
    table: {
      widths: ['*', 'auto'],
      body: [
        [
          {
            text: [
              { text: 'Kegiatan: ', bold: true, color: '#064e3b' },
              { text: data.event.title, bold: true, color: '#0f172a' },
            ],
            fontSize: 8.5,
            margin: [8, 4, 8, 2],
          },
          {
            text: [
              { text: 'Total Peserta: ', color: '#475569' },
              { text: `${data.attendees.length} Orang`, bold: true, color: '#065f46' },
            ],
            fontSize: 8.2,
            alignment: 'right',
            margin: [8, 4, 8, 2],
          },
        ],
        [
          {
            colSpan: 2,
            text: [
              { text: 'Tanggal: ', bold: true, color: '#064e3b' },
              data.event.formattedDate,
              '    |    ',
              { text: 'Waktu: ', bold: true, color: '#064e3b' },
              data.event.formattedTime,
              '    |    ',
              { text: 'Ruang: ', bold: true, color: '#064e3b' },
              data.event.roomName,
              '    |    ',
              { text: 'Unit: ', bold: true, color: '#064e3b' },
              data.event.workUnit,
            ],
            fontSize: 7.8,
            color: '#334155',
            margin: [8, 1, 8, 4],
          },
          {},
        ],
      ],
    },
    layout: {
      hLineWidth: (i: number) => (i === 0 || i === 2 ? 0.6 : 0),
      vLineWidth: (i: number) => (i === 0 || i === 2 ? 0.6 : 0),
      hLineColor: () => '#a7f3d0',
      vLineColor: () => '#a7f3d0',
      fillColor: () => '#f0fdf4',
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 0,
      paddingBottom: () => 0,
    },
    margin: [0, 0, 0, 8],
  };

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [pageMarginX, 20, pageMarginX, 34],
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
        fillColor: '#065f46',
        fontSize: headFontSize,
      },
    },
    footer: (currentPage, pageCount) => ({
      margin: [pageMarginX, 4, pageMarginX, 0],
      stack: [
        {
          canvas: [
            {
              type: 'line',
              x1: 0,
              y1: 0,
              x2: printableWidth,
              y2: 0,
              lineWidth: 0.5,
              lineColor: '#cbd5e1',
            },
          ],
          margin: [0, 0, 0, 4],
        },
        {
          columns: [
            {
              text: `Hadir In — BBKK Tanjung Priok  •  ${data.event.workUnit}`,
              fontSize: 6.8,
              color: '#64748b',
              alignment: 'left',
              width: '*',
            },
            {
              text: `Dicetak: ${printedAt} WIB`,
              fontSize: 6.8,
              color: '#94a3b8',
              alignment: 'center',
              width: 140,
            },
            {
              text: `Halaman ${currentPage} dari ${pageCount}`,
              fontSize: 6.8,
              color: '#64748b',
              alignment: 'right',
              width: 90,
            },
          ],
        },
      ],
    }),
    content: [
      headerBlock,
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: printableWidth,
            y2: 0,
            lineWidth: 1.8,
            lineColor: '#064e3b',
          },
          {
            type: 'line',
            x1: 0,
            y1: 2.8,
            x2: printableWidth,
            y2: 2.8,
            lineWidth: 0.6,
            lineColor: '#047857',
          },
        ],
        margin: [0, 0, 0, 8],
      },
      metadataCard,
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths,
          body: [headerCells, ...bodyRows],
        },
        layout: {
          hLineColor: (i: number, node) =>
            i === 0 || i === 1 || i === node.table.body.length ? '#065f46' : '#cbd5e1',
          vLineColor: (i: number, node) =>
            i === 0 || i === (node.table.widths?.length ?? 0) ? '#065f46' : '#cbd5e1',
          hLineWidth: (i: number, node) =>
            i === 0 || i === 1 || i === node.table.body.length ? 0.8 : 0.45,
          vLineWidth: (i: number, node) =>
            i === 0 || i === (node.table.widths?.length ?? 0) ? 0.8 : 0.45,
          fillColor: (rowIndex: number) =>
            rowIndex === 0 ? '#065f46' : rowIndex % 2 === 0 ? '#f8fafc' : null,
          paddingLeft: () => (isUltraDense ? 1.5 : 2.5),
          paddingRight: () => (isUltraDense ? 1.5 : 2.5),
          paddingTop: () => 2,
          paddingBottom: () => 2,
        },
      },
      {
        unbreakable: true,
        margin: [0, 18, 0, 0],
        columns: [
          { width: '*', text: '' },
          { width: 220, stack: sigStack },
        ],
      },
    ],
  };

  const pdfDoc = pdfmake.createPdf(docDefinition);
  return pdfDoc.getBuffer();
}
