import fs from 'node:fs';
import path from 'node:path';
import { encode, QrCodeDataType } from 'uqr';

const UNIT = 10;
const QR_BORDER = 2;
const FRAME_INSET = 6;
const FRAME_STROKE = 5;

let cachedLogoDataUri: string | null = null;

function getLogoHref(): string {
  if (cachedLogoDataUri) return cachedLogoDataUri;
  try {
    const logoPath = path.resolve(process.cwd(), 'public/logo-bbkk.png');
    const base64 = fs.readFileSync(logoPath).toString('base64');
    cachedLogoDataUri = `data:image/png;base64,${base64}`;
    return cachedLogoDataUri;
  } catch {
    return '/logo-bbkk.png';
  }
}

function isFinderCell(r: number, c: number, size: number): boolean {
  const top = r >= QR_BORDER && r < QR_BORDER + 7;
  const bottom = r >= size - QR_BORDER - 7 && r < size - QR_BORDER;
  const left = c >= QR_BORDER && c < QR_BORDER + 7;
  const right = c >= size - QR_BORDER - 7 && c < size - QR_BORDER;
  return (top && left) || (top && right) || (bottom && left);
}

function isAlignmentCenter(
  r: number,
  c: number,
  data: boolean[][],
  types: QrCodeDataType[][]
): boolean {
  if (types[r]?.[c] !== QrCodeDataType.Alignment || !data[r]?.[c]) return false;
  return (
    types[r - 1]?.[c] === QrCodeDataType.Alignment &&
    types[r + 1]?.[c] === QrCodeDataType.Alignment &&
    types[r]?.[c - 1] === QrCodeDataType.Alignment &&
    types[r]?.[c + 1] === QrCodeDataType.Alignment &&
    !data[r - 1]?.[c] &&
    !data[r + 1]?.[c] &&
    !data[r]?.[c - 1] &&
    !data[r]?.[c + 1]
  );
}

function buildRoundedModulePath(
  x: number,
  y: number,
  w: number,
  h: number,
  tl: number,
  tr: number,
  br: number,
  bl: number
): string {
  return [
    `M${x + tl},${y}`,
    `H${x + w - tr}`,
    tr > 0 ? `Q${x + w},${y} ${x + w},${y + tr}` : `L${x + w},${y}`,
    `V${y + h - br}`,
    br > 0 ? `Q${x + w},${y + h} ${x + w - br},${y + h}` : `L${x + w},${y + h}`,
    `H${x + bl}`,
    bl > 0 ? `Q${x},${y + h} ${x},${y + h - bl}` : `L${x},${y + h}`,
    `V${y + tl}`,
    tl > 0 ? `Q${x},${y} ${x + tl},${y}` : `L${x},${y}`,
    'Z',
  ].join('');
}

function renderFinderPattern(x: number, y: number): string {
  const halfUnit = UNIT / 2;
  const ringSize = UNIT * 6;
  const innerSize = UNIT * 3;
  return [
    `<rect x="${x + halfUnit}" y="${y + halfUnit}" width="${ringSize}" height="${ringSize}" rx="${UNIT * 1.6}" fill="none" stroke="#0B4F43" stroke-width="${UNIT}" />`,
    `<rect x="${x + UNIT * 2}" y="${y + UNIT * 2}" width="${innerSize}" height="${innerSize}" rx="${UNIT * 0.85}" fill="#0A0A0A" />`,
  ].join('');
}

export function generateQrSvg(url: string): string {
  const qr = encode(url, { ecc: 'H', border: QR_BORDER });
  const { size, data, types } = qr;

  const gridOffset = FRAME_INSET + 4;
  const totalSize = size * UNIT + gridOffset * 2;
  const frameSize = totalSize - FRAME_INSET * 2;
  const frameRx = UNIT * 2.6;

  const innerModules = size - QR_BORDER * 2;
  const center = totalSize / 2;
  const pillW = Math.round(innerModules * 0.36) * UNIT;
  const pillH = Math.round(pillW * 0.48);
  const pillX = center - pillW / 2;
  const pillY = center - pillH / 2;
  const pillRx = UNIT * 1.5;

  const clearPad = UNIT * 0.45;
  const clearLeft = pillX - clearPad;
  const clearRight = pillX + pillW + clearPad;
  const clearTop = pillY - clearPad;
  const clearBottom = pillY + pillH + clearPad;

  const isCleared = (r: number, c: number): boolean => {
    const mx1 = gridOffset + c * UNIT;
    const mx2 = mx1 + UNIT;
    const my1 = gridOffset + r * UNIT;
    const my2 = my1 + UNIT;
    return mx2 > clearLeft && mx1 < clearRight && my2 > clearTop && my1 < clearBottom;
  };

  const isActiveModule = (r: number, c: number): boolean => {
    if (r < 0 || c < 0 || r >= size || c >= size) return false;
    if (!data[r]?.[c]) return false;
    if (isFinderCell(r, c, size)) return false;
    if (isCleared(r, c)) return false;
    return true;
  };

  const darkPaths: string[] = [];
  const accentPaths: string[] = [];
  const rad = UNIT * 0.45;
  const overlap = 0.3;
  let isolatedCount = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isActiveModule(r, c)) continue;

      const hasTop = isActiveModule(r - 1, c);
      const hasRight = isActiveModule(r, c + 1);
      const hasBottom = isActiveModule(r + 1, c);
      const hasLeft = isActiveModule(r, c - 1);

      const x = gridOffset + c * UNIT;
      const y = gridOffset + r * UNIT;
      const w = UNIT + (hasRight ? overlap : 0);
      const h = UNIT + (hasBottom ? overlap : 0);

      const tl = !hasTop && !hasLeft ? rad : 0;
      const tr = !hasTop && !hasRight ? rad : 0;
      const br = !hasBottom && !hasRight ? rad : 0;
      const bl = !hasBottom && !hasLeft ? rad : 0;

      const isIsolated = !hasTop && !hasRight && !hasBottom && !hasLeft;

      if (isAlignmentCenter(r, c, data, types)) {
        const cx = x + UNIT / 2;
        const cy = y + UNIT / 2;
        const fill = (r + c) % 2 === 0 ? '#EA580C' : '#EAB308';
        accentPaths.push(
          `<circle cx="${cx}" cy="${cy}" r="${UNIT * 0.42}" fill="${fill}" />`
        );
        continue;
      }

      if (isIsolated && types[r]?.[c] === QrCodeDataType.Data) {
        isolatedCount += 1;
        if (isolatedCount === 3 || isolatedCount === 9 || isolatedCount === 15) {
          const cx = x + UNIT / 2;
          const cy = y + UNIT / 2;
          const fill = isolatedCount === 9 ? '#EA580C' : '#EAB308';
          accentPaths.push(
            `<circle cx="${cx}" cy="${cy}" r="${UNIT * 0.4}" fill="${fill}" />`
          );
          continue;
        }
      }

      darkPaths.push(buildRoundedModulePath(x, y, w, h, tl, tr, br, bl));
    }
  }

  const finderTopLeft = renderFinderPattern(
    gridOffset + QR_BORDER * UNIT,
    gridOffset + QR_BORDER * UNIT
  );
  const finderTopRight = renderFinderPattern(
    gridOffset + (size - QR_BORDER - 7) * UNIT,
    gridOffset + QR_BORDER * UNIT
  );
  const finderBottomLeft = renderFinderPattern(
    gridOffset + QR_BORDER * UNIT,
    gridOffset + (size - QR_BORDER - 7) * UNIT
  );

  const logoPadX = UNIT * 0.9;
  const logoPadY = UNIT * 0.55;
  const logoHref = getLogoHref();

  const frameRight = FRAME_INSET + frameSize;
  const frameBottom = FRAME_INSET + frameSize;
  const topRightArc = `M${frameRight - frameRx},${FRAME_INSET} A${frameRx},${frameRx} 0 0 1 ${frameRight},${FRAME_INSET + frameRx}`;
  const bottomLeftArc = `M${FRAME_INSET + frameRx},${frameBottom} A${frameRx},${frameRx} 0 0 1 ${FRAME_INSET},${frameBottom - frameRx}`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" role="img" aria-label="QR Code Presensi BBKK Tanjung Priok">`,
    `<rect x="0" y="0" width="${totalSize}" height="${totalSize}" rx="${frameRx + 4}" fill="#FFFFFF" />`,
    `<rect x="${FRAME_INSET}" y="${FRAME_INSET}" width="${frameSize}" height="${frameSize}" rx="${frameRx}" fill="#FFFFFF" stroke="#0A0A0A" stroke-width="${FRAME_STROKE}" />`,
    `<path d="${topRightArc}" fill="none" stroke="#EAB308" stroke-width="${FRAME_STROKE + 1}" stroke-linecap="round" />`,
    `<path d="${bottomLeftArc}" fill="none" stroke="#EA580C" stroke-width="${FRAME_STROKE + 1}" stroke-linecap="round" />`,
    `<circle cx="${center - UNIT * 0.7}" cy="${FRAME_INSET}" r="${UNIT * 0.4}" fill="#EAB308" />`,
    `<circle cx="${center + UNIT * 0.7}" cy="${FRAME_INSET}" r="${UNIT * 0.4}" fill="#EA580C" />`,
    `<path d="${darkPaths.join('')}" fill="#0A0A0A" />`,
    accentPaths.join(''),
    finderTopLeft,
    finderTopRight,
    finderBottomLeft,
    `<rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="${pillRx}" fill="#FFFFFF" stroke="#14B8A6" stroke-width="${UNIT * 0.35}" />`,
    `<image href="${logoHref}" x="${pillX + logoPadX}" y="${pillY + logoPadY}" width="${pillW - logoPadX * 2}" height="${pillH - logoPadY * 2}" preserveAspectRatio="xMidYMid meet" />`,
    `</svg>`,
  ].join('');
}
