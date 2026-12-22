import zlib from 'node:zlib';

export interface ImageDimensions {
  width: number;
  height: number;
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Precompute CRC32 table once for PNG chunk serialization.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

export function getImageDimensions(
  buffer: Buffer,
  ext: 'png' | 'jpeg'
): ImageDimensions | null {
  if (ext === 'png') {
    if (buffer.length < 24 || !buffer.subarray(0, 8).equals(PNG_SIG)) {
      return null;
    }
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return width > 0 && height > 0 ? { width, height } : null;
  }

  // Scan JPEG markers until SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset + 4 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset++;
      continue;
    }
    while (offset < buffer.length && buffer[offset] === 0xff) {
      offset++;
    }
    if (offset >= buffer.length) break;
    const marker = buffer[offset++];
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > buffer.length) break;
    const segLen = buffer.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buffer.length) break;

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && segLen >= 7) {
      const height = buffer.readUInt16BE(offset + 3);
      const width = buffer.readUInt16BE(offset + 5);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += segLen;
  }
  return null;
}

/**
 * Trim excess transparent/near-white borders from an 8-bit non-interlaced RGBA/RGB PNG
 * so canvas & uploaded signatures appear crisp and centered in PDF & Excel exports.
 */
export function trimPngSignatureBorders(buffer: Buffer): Buffer {
  try {
    if (buffer.length < 33 || !buffer.subarray(0, 8).equals(PNG_SIG)) {
      return buffer;
    }

    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = -1;
    let compression = -1;
    let filterMethod = -1;
    let interlace = -1;
    const idatChunks: Buffer[] = [];

    while (offset + 8 <= buffer.length) {
      const len = buffer.readUInt32BE(offset);
      const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
      const dataStart = offset + 8;
      if (dataStart + len + 4 > buffer.length) return buffer;
      const chunk = buffer.subarray(dataStart, dataStart + len);
      offset = dataStart + len + 4;

      if (type === 'IHDR' && len >= 13) {
        width = chunk.readUInt32BE(0);
        height = chunk.readUInt32BE(4);
        bitDepth = chunk[8];
        colorType = chunk[9];
        compression = chunk[10];
        filterMethod = chunk[11];
        interlace = chunk[12];
      } else if (type === 'IDAT') {
        idatChunks.push(chunk);
      } else if (type === 'IEND') {
        break;
      }
    }

    if (
      width <= 1 ||
      height <= 1 ||
      width * height > 2_500_000 ||
      bitDepth !== 8 ||
      (colorType !== 6 && colorType !== 2) ||
      compression !== 0 ||
      filterMethod !== 0 ||
      interlace !== 0 ||
      idatChunks.length === 0
    ) {
      return buffer;
    }

    const bpp = colorType === 6 ? 4 : 3;
    const raw = zlib.inflateSync(Buffer.concat(idatChunks));
    const rowBytes = width * bpp;
    const stride = rowBytes + 1;
    if (raw.length < stride * height) return buffer;

    const pixels = Buffer.allocUnsafe(height * rowBytes);
    for (let y = 0; y < height; y++) {
      const srcStart = y * stride;
      const filterType = raw[srcStart];
      const dstStart = y * rowBytes;
      const prevRowStart = (y - 1) * rowBytes;

      for (let i = 0; i < rowBytes; i++) {
        const val = raw[srcStart + 1 + i];
        const a = i >= bpp ? pixels[dstStart + i - bpp] : 0;
        const b = y > 0 ? pixels[prevRowStart + i] : 0;
        const c = y > 0 && i >= bpp ? pixels[prevRowStart + i - bpp] : 0;

        let recon = val;
        if (filterType === 1) recon = val + a;
        else if (filterType === 2) recon = val + b;
        else if (filterType === 3) recon = val + ((a + b) >> 1);
        else if (filterType === 4) recon = val + paethPredictor(a, b, c);
        else if (filterType !== 0) return buffer;

        pixels[dstStart + i] = recon & 0xff;
      }
    }

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      const rowOff = y * rowBytes;
      for (let x = 0; x < width; x++) {
        const p = rowOff + x * bpp;
        const r = pixels[p];
        const g = pixels[p + 1];
        const b = pixels[p + 2];
        const alpha = bpp === 4 ? pixels[p + 3] : 255;

        if (alpha < 20) continue;
        if (r > 242 && g > 242 && b > 242) continue;

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }

    if (maxX < minX || maxY < minY) return buffer;

    const inkW = maxX - minX + 1;
    const inkH = maxY - minY + 1;
    const pad = Math.max(6, Math.round(Math.min(inkW, inkH) * 0.08));

    const cropX = Math.max(0, minX - pad);
    const cropY = Math.max(0, minY - pad);
    const cropW = Math.min(width - cropX, inkW + pad * 2);
    const cropH = Math.min(height - cropY, inkH + pad * 2);

    // Skip re-encoding if borders are already tight.
    if (cropW >= width * 0.9 && cropH >= height * 0.9) {
      return buffer;
    }

    const outRowBytes = cropW * bpp;
    const outRaw = Buffer.allocUnsafe(cropH * (outRowBytes + 1));
    for (let y = 0; y < cropH; y++) {
      const outStart = y * (outRowBytes + 1);
      outRaw[outStart] = 0; // Filter None (fast & lossless)
      const srcOff = (cropY + y) * rowBytes + cropX * bpp;
      pixels.copy(outRaw, outStart + 1, srcOff, srcOff + outRowBytes);
    }

    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(cropW, 0);
    ihdr.writeUInt32BE(cropH, 4);
    ihdr[8] = 8;
    ihdr[9] = colorType;
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    const compressed = zlib.deflateSync(outRaw, { level: 6 });

    return Buffer.concat([
      PNG_SIG,
      makePngChunk('IHDR', ihdr),
      makePngChunk('IDAT', compressed),
      makePngChunk('IEND', Buffer.alloc(0)),
    ]);
  } catch {
    return buffer;
  }
}
