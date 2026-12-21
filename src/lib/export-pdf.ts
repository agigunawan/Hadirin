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

pdfmake.addFonts(HELVETICA_FONTS);
pdfmake.setUrlAccessPolicy(() => false);
pdfmake.setLocalAccessPolicy(() => false);

export async function generateSpjPdfBuffer(
  data: LoadedExportData
): Promise<Buffer> {
  const totalWeight = data.columns.reduce((sum, col) => sum + col.weight, 0) || 1;
  const widths = data.columns.map(
    (col) => `${((col.weight / totalWeight) * 100).toFixed(2)}%`
  );

  const headerCells: TableCell[] = data.columns.map((col) => ({
    text: col.heading,
    style: 'tableHeader',
    alignment: 'center',
  }));

  const bodyRows: TableCell[][] = data.attendees.map((attendee, rowIdx) =>
    data.columns.map((col): TableCell => {
      if (col.isImage && col.getImage) {
        const parsed = parseDataUriImage(col.getImage(attendee));
        if (parsed) {
          return {
            image: parsed.pdfDataUri,
            fit: col.id === 'swafoto' ? [42, 32] : [68, 28],
            alignment: 'center',
          };
        }
        return { text: '-', alignment: 'center' };
      }

      return {
        text: col.getText(attendee, rowIdx),
        alignment: col.id === 'no' || col.id === 'waktu' ? 'center' : 'left',
      };
    })
  );

  if (bodyRows.length === 0) {
    bodyRows.push(
      data.columns.map(
        (_c, idx): TableCell => ({
          text: idx === 0 ? 'Belum ada peserta tercatat.' : '',
          alignment: 'left',
        })
      )
    );
  }

  const pimpinanImg = parseDataUriImage(data.pimpinan.signature);
  const sigStack: Content[] = [
    { text: data.pimpinan.dateText ?? '', fontSize: 8.5 },
    {
      text: data.pimpinan.position || `Ketua ${data.event.workUnit}`,
      bold: true,
      fontSize: 8.5,
      margin: [0, 2, 0, 4],
    },
  ];

  if (pimpinanImg) {
    sigStack.push({
      image: pimpinanImg.pdfDataUri,
      fit: [120, 45],
      margin: [0, 4, 0, 4],
    });
  } else {
    sigStack.push({ text: '\n\n\n', fontSize: 8 });
  }

  sigStack.push(
    {
      text: data.pimpinan.name || '-',
      bold: true,
      decoration: 'underline',
      fontSize: 8.5,
    },
    {
      text: `NIP. ${data.pimpinan.nip || '-'}`,
      fontSize: 8,
    }
  );

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [24, 24, 24, 28],
    defaultStyle: {
      font: 'Helvetica',
      fontSize: data.columns.length >= 12 ? 6.5 : 7.5,
      color: '#0f172a',
    },
    styles: {
      tableHeader: {
        bold: true,
        color: '#ffffff',
        fillColor: '#047857',
        fontSize: data.columns.length >= 12 ? 6.2 : 7.2,
      },
    },
    content: [
      {
        text: 'BALAI BESAR KEKARANTINAAN KESEHATAN TANJUNG PRIOK',
        bold: true,
        fontSize: 12,
        color: '#064e3b',
        alignment: 'center',
      },
      {
        text: 'REKAPITULASI DAFTAR HADIR KEGIATAN',
        bold: true,
        fontSize: 10.5,
        color: '#1e293b',
        alignment: 'center',
        margin: [0, 2, 0, 4],
      },
      {
        text: data.event.title,
        bold: true,
        fontSize: 9.5,
        alignment: 'center',
      },
      {
        text: `Ruang: ${data.event.roomName}  •  Tanggal: ${data.event.formattedDate}  •  Waktu: ${data.event.formattedTime}  •  Unit: ${data.event.workUnit}`,
        fontSize: 8,
        color: '#334155',
        alignment: 'center',
        margin: [0, 2, 0, 10],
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
          fillColor: (rowIndex: number) =>
            rowIndex === 0 ? '#047857' : rowIndex % 2 === 0 ? '#f8fafc' : null,
          paddingLeft: () => 4,
          paddingRight: () => 4,
          paddingTop: () => 4,
          paddingBottom: () => 4,
        },
      },
      {
        columns: [
          { width: '*', text: '' },
          {
            width: 240,
            margin: [0, 18, 0, 0],
            stack: sigStack,
          },
        ],
      },
    ],
  };

  const pdfDoc = pdfmake.createPdf(docDefinition);
  return pdfDoc.getBuffer();
}
