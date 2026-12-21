<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Storage;

final class SignatureImageService
{
    private const array ALLOWED_MIMES = [
        'png' => 'image/png',
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'gif' => 'image/gif',
    ];

    /**
     * Return a PDF-safe signature data URI: trimmed PNG when GD is available,
     * otherwise Imagick JPEG or pure-PHP vector SVG so DomPDF never needs ext-gd.
     */
    public function toPdfDataUri(?string $signature): ?string
    {
        if ($this->hasGdPngSupport()) {
            return $this->toTrimmedDataUri($signature);
        }

        $resolved = $this->resolveBinaryAndMime($signature);
        if ($resolved === null) {
            return null;
        }

        $jpeg = $this->convertToJpegViaImagick($resolved['binary']);
        if ($jpeg !== null) {
            return 'data:image/jpeg;base64,' . base64_encode($jpeg);
        }

        if ($this->isPngBinary($resolved['binary'])) {
            $svgDataUri = $this->convertPngToSvgDataUri($resolved['binary']);
            if ($svgDataUri !== null) {
                return $svgDataUri;
            }
        }

        if ($this->isJpegBinary($resolved['binary'])) {
            return 'data:image/jpeg;base64,' . base64_encode($resolved['binary']);
        }

        return null;
    }

    public function toTrimmedDataUri(?string $signature): ?string
    {
        $resolved = $this->resolveBinaryAndMime($signature);
        if ($resolved === null) {
            return null;
        }

        $trimmed = $this->trimEmptyBorders($resolved['binary']);
        if ($trimmed !== null) {
            return 'data:image/png;base64,' . base64_encode($trimmed);
        }

        return 'data:' . $resolved['mime'] . ';base64,' . base64_encode($resolved['binary']);
    }

    public function toTrimmedPngBinary(?string $signature): ?string
    {
        $resolved = $this->resolveBinaryAndMime($signature);
        if ($resolved === null) {
            return null;
        }

        $trimmed = $this->trimEmptyBorders($resolved['binary']);
        if ($trimmed !== null) {
            return $trimmed;
        }

        if ($resolved['mime'] === 'image/png' || ! function_exists('imagecreatefromstring')) {
            return $resolved['binary'];
        }

        $source = @imagecreatefromstring($resolved['binary']);
        if ($source === false) {
            return null;
        }

        ob_start();
        $ok = imagepng($source, null, 7);
        $png = ob_get_clean();

        return ($ok && is_string($png) && $png !== '') ? $png : null;
    }

    /**
     * @return array{binary: string, mime: string}|null
     */
    private function resolveBinaryAndMime(?string $signature): ?array
    {
        if ($signature === null) {
            return null;
        }

        $trimmed = trim($signature);
        if ($trimmed === '') {
            return null;
        }

        if (str_starts_with($trimmed, 'data:image/')) {
            if (! str_contains($trimmed, ';base64,')) {
                return null;
            }
            [$meta, $payload] = explode(',', $trimmed, 2);
            $cleanPayload = preg_replace('/\s+/', '', $payload) ?? '';
            $binary = base64_decode($cleanPayload, true);
            if ($binary === false || $binary === '') {
                return null;
            }
            $mime = match (true) {
                str_starts_with($meta, 'data:image/jpeg'), str_starts_with($meta, 'data:image/jpg') => 'image/jpeg',
                str_starts_with($meta, 'data:image/webp') => 'image/webp',
                str_starts_with($meta, 'data:image/gif') => 'image/gif',
                default => 'image/png',
            };

            return ['binary' => $binary, 'mime' => $mime];
        }

        // Convert local public disk signature URLs/paths without making HTTP requests.
        try {
            $path = parse_url($trimmed, PHP_URL_PATH);
            $relativePath = ltrim(is_string($path) ? $path : $trimmed, '/');
            if (str_starts_with($relativePath, 'storage/')) {
                $relativePath = substr($relativePath, strlen('storage/'));
            }

            if ($relativePath === '' || str_contains($relativePath, '..')) {
                return null;
            }

            $disk = Storage::disk('public');
            if (! $disk->exists($relativePath)) {
                return null;
            }

            $binary = $disk->get($relativePath);
            if ($binary === '') {
                return null;
            }

            $extension = strtolower(pathinfo($relativePath, PATHINFO_EXTENSION));
            $mime = self::ALLOWED_MIMES[$extension] ?? null;
            if ($mime === null) {
                return null;
            }

            return ['binary' => $binary, 'mime' => $mime];
        } catch (\Throwable) {
            return null;
        }
    }

    private function hasGdPngSupport(): bool
    {
        return function_exists('imagecreatefrompng') && function_exists('imagepng');
    }

    private function isJpegBinary(string $binary): bool
    {
        return str_starts_with($binary, "\xFF\xD8\xFF");
    }

    private function isPngBinary(string $binary): bool
    {
        return str_starts_with($binary, "\x89PNG\r\n\x1a\n");
    }

    /**
     * Decode a non-interlaced 8-bit PNG signature and vectorize its ink pixels
     * into a compact transparent SVG so DomPDF renders it without GD or Imagick.
     */
    private function convertPngToSvgDataUri(string $binary): ?string
    {
        $png = $this->decodePng8Bit($binary);
        if ($png === null) {
            return null;
        }

        $width = $png['width'];
        $height = $png['height'];
        $colorType = $png['color_type'];
        $rows = $png['rows'];
        $palette = $png['palette'];
        $transparency = $png['transparency'];

        $step = max(1, (int) ceil(max($width, $height) / 260));
        $gridW = (int) ceil($width / $step);
        $gridH = (int) ceil($height / $step);
        $inkGrid = [];

        $minX = $gridW;
        $minY = $gridH;
        $maxX = -1;
        $maxY = -1;
        $sumR = 0;
        $sumG = 0;
        $sumB = 0;
        $inkCount = 0;

        $bpp = match ($colorType) {
            0, 3 => 1,
            2 => 3,
            4 => 2,
            6 => 4,
            default => 0,
        };
        if ($bpp === 0) {
            return null;
        }

        $transparentRow = str_repeat("\x00", $width * $bpp);

        for ($y = 0; $y < $height; $y++) {
            $row = $rows[$y];
            if (($colorType === 4 || $colorType === 6) && $row === $transparentRow) {
                continue;
            }

            $gy = intdiv($y, $step);

            for ($x = 0; $x < $width; $x++) {
                $offset = $x * $bpp;
                if ($colorType === 6) {
                    $alpha = ord($row[$offset + 3]);
                    if ($alpha < 24) {
                        continue;
                    }
                    $r = ord($row[$offset]);
                    $g = ord($row[$offset + 1]);
                    $b = ord($row[$offset + 2]);
                } elseif ($colorType === 2) {
                    $r = ord($row[$offset]);
                    $g = ord($row[$offset + 1]);
                    $b = ord($row[$offset + 2]);
                    $alpha = 255;
                } elseif ($colorType === 4) {
                    $alpha = ord($row[$offset + 1]);
                    if ($alpha < 24) {
                        continue;
                    }
                    $v = ord($row[$offset]);
                    $r = $v;
                    $g = $v;
                    $b = $v;
                } elseif ($colorType === 0) {
                    $v = ord($row[$offset]);
                    $r = $v;
                    $g = $v;
                    $b = $v;
                    $alpha = 255;
                } else {
                    $idx = ord($row[$offset]);
                    $alpha = isset($transparency[$idx]) ? ord($transparency[$idx]) : 255;
                    if ($alpha < 24 || ! isset($palette[$idx])) {
                        continue;
                    }
                    [$r, $g, $b] = $palette[$idx];
                }

                if ($r > 235 && $g > 235 && $b > 235) {
                    continue;
                }

                $gx = intdiv($x, $step);
                if (! isset($inkGrid[$gy][$gx])) {
                    $inkGrid[$gy][$gx] = true;
                    if ($gx < $minX) {
                        $minX = $gx;
                    }
                    if ($gx > $maxX) {
                        $maxX = $gx;
                    }
                    if ($gy < $minY) {
                        $minY = $gy;
                    }
                    if ($gy > $maxY) {
                        $maxY = $gy;
                    }
                    $sumR += $r;
                    $sumG += $g;
                    $sumB += $b;
                    $inkCount++;
                }
            }
        }

        if ($inkCount === 0 || $maxX < $minX || $maxY < $minY) {
            return null;
        }

        $inkW = $maxX - $minX + 1;
        $inkH = $maxY - $minY + 1;
        $pad = max(2, (int) round(min($inkW, $inkH) * 0.06));
        $viewW = $inkW + ($pad * 2);
        $viewH = $inkH + ($pad * 2);

        $avgR = min(200, (int) round($sumR / $inkCount));
        $avgG = min(200, (int) round($sumG / $inkCount));
        $avgB = min(200, (int) round($sumB / $inkCount));
        $fillHex = sprintf('#%02x%02x%02x', $avgR, $avgG, $avgB);

        // Run-length encode horizontal ink spans into closed SVG subpaths.
        $pathParts = [];
        ksort($inkGrid);
        foreach ($inkGrid as $gy => $cols) {
            ksort($cols);
            $outY = $gy - $minY + $pad;
            $runStart = null;
            $prevX = null;

            foreach ($cols as $gx => $_) {
                $outX = $gx - $minX + $pad;
                if ($runStart === null) {
                    $runStart = $outX;
                    $prevX = $outX;
                } elseif ($outX === $prevX + 1) {
                    $prevX = $outX;
                } else {
                    $x2 = $prevX + 1;
                    $y2 = $outY + 1;
                    $pathParts[] = "M{$runStart} {$outY}L{$x2} {$outY}L{$x2} {$y2}L{$runStart} {$y2}Z";
                    $runStart = $outX;
                    $prevX = $outX;
                }
            }

            if ($runStart !== null && $prevX !== null) {
                $x2 = $prevX + 1;
                $y2 = $outY + 1;
                $pathParts[] = "M{$runStart} {$outY}L{$x2} {$outY}L{$x2} {$y2}L{$runStart} {$y2}Z";
            }
        }

        $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' . $viewW . '" height="' . $viewH
            . '" viewBox="0 0 ' . $viewW . ' ' . $viewH . '">'
            . '<path fill="' . $fillHex . '" d="' . implode('', $pathParts) . '"/></svg>';

        return 'data:image/svg+xml;base64,' . base64_encode($svg);
    }

    /**
     * @return array{width: int, height: int, color_type: int, rows: array<int, string>, palette: array<int, array{int, int, int}>, transparency: string}|null
     */
    private function decodePng8Bit(string $binary): ?array
    {
        if (! $this->isPngBinary($binary) || ! function_exists('gzuncompress')) {
            return null;
        }

        $len = strlen($binary);
        $offset = 8;
        $width = 0;
        $height = 0;
        $bitDepth = 0;
        $colorType = -1;
        $compression = -1;
        $filterMethod = -1;
        $interlace = -1;
        $idat = '';
        $palette = [];
        $transparency = '';

        while ($offset + 8 <= $len) {
            $chunkHeader = unpack('Nlength/a4type', substr($binary, $offset, 8));
            if ($chunkHeader === false) {
                return null;
            }
            $chunkLength = (int) $chunkHeader['length'];
            $chunkType = $chunkHeader['type'];
            $dataOffset = $offset + 8;

            if ($chunkLength < 0 || $dataOffset + $chunkLength + 4 > $len) {
                return null;
            }

            $chunkData = substr($binary, $dataOffset, $chunkLength);
            $offset = $dataOffset + $chunkLength + 4;

            if ($chunkType === 'IHDR') {
                if ($chunkLength < 13) {
                    return null;
                }
                $ihdr = unpack('Nwidth/Nheight/CbitDepth/CcolorType/Ccompression/Cfilter/Cinterlace', $chunkData);
                if ($ihdr === false) {
                    return null;
                }
                $width = (int) $ihdr['width'];
                $height = (int) $ihdr['height'];
                $bitDepth = (int) $ihdr['bitDepth'];
                $colorType = (int) $ihdr['colorType'];
                $compression = (int) $ihdr['compression'];
                $filterMethod = (int) $ihdr['filter'];
                $interlace = (int) $ihdr['interlace'];
            } elseif ($chunkType === 'PLTE') {
                $paletteLen = strlen($chunkData);
                for ($i = 0; $i + 2 < $paletteLen; $i += 3) {
                    $palette[] = [ord($chunkData[$i]), ord($chunkData[$i + 1]), ord($chunkData[$i + 2])];
                }
            } elseif ($chunkType === 'tRNS') {
                $transparency = $chunkData;
            } elseif ($chunkType === 'IDAT') {
                $idat .= $chunkData;
            } elseif ($chunkType === 'IEND') {
                break;
            }
        }

        $isSupportedDepth = $bitDepth === 8
            || (($colorType === 0 || $colorType === 3) && in_array($bitDepth, [1, 2, 4], true));

        if (
            $width <= 1
            || $height <= 1
            || ($width * $height) > 2500000
            || ! $isSupportedDepth
            || $compression !== 0
            || $filterMethod !== 0
            || $interlace !== 0
            || $idat === ''
        ) {
            return null;
        }

        $bpp = match ($colorType) {
            0, 3 => 1,
            2 => 3,
            4 => 2,
            6 => 4,
            default => 0,
        };
        if ($bpp === 0) {
            return null;
        }

        $raw = @gzuncompress($idat);
        if (! is_string($raw)) {
            return null;
        }

        $rowBytes = $bitDepth === 8 ? ($width * $bpp) : (int) ceil(($width * $bitDepth) / 8);
        $stride = $rowBytes + 1;
        if (strlen($raw) < $stride * $height) {
            return null;
        }

        $rows = [];
        $prevRow = str_repeat("\x00", $rowBytes);

        for ($y = 0; $y < $height; $y++) {
            $rowStart = $y * $stride;
            $filterType = ord($raw[$rowStart]);
            $filtered = substr($raw, $rowStart + 1, $rowBytes);
            $decoded = $this->unfilterPngScanline($filterType, $filtered, $prevRow, $bpp);
            if ($decoded === null) {
                return null;
            }
            $rows[] = $bitDepth === 8
                ? $decoded
                : $this->expandSubByteRow($decoded, $width, $bitDepth, $colorType);
            $prevRow = $decoded;
        }

        return [
            'width' => $width,
            'height' => $height,
            'color_type' => $colorType,
            'rows' => $rows,
            'palette' => $palette,
            'transparency' => $transparency,
        ];
    }

    private function expandSubByteRow(string $row, int $width, int $bitDepth, int $colorType): string
    {
        $mask = (1 << $bitDepth) - 1;
        $pixelsPerByte = intdiv(8, $bitDepth);
        $scale = $colorType === 0 ? intdiv(255, $mask) : 1;
        $expanded = str_repeat("\x00", $width);

        for ($x = 0; $x < $width; $x++) {
            $byteIndex = intdiv($x, $pixelsPerByte);
            $shift = 8 - $bitDepth - (($x % $pixelsPerByte) * $bitDepth);
            $value = (ord($row[$byteIndex]) >> $shift) & $mask;
            $expanded[$x] = chr($value * $scale);
        }

        return $expanded;
    }

    private function unfilterPngScanline(int $filterType, string $row, string $prevRow, int $bpp): ?string
    {
        if ($filterType === 0) {
            return $row;
        }

        $len = strlen($row);
        $out = str_repeat("\x00", $len);

        if ($filterType === 1) {
            for ($i = 0; $i < $len; $i++) {
                $left = $i >= $bpp ? ord($out[$i - $bpp]) : 0;
                $out[$i] = chr((ord($row[$i]) + $left) & 0xFF);
            }
            return $out;
        }

        if ($filterType === 2) {
            for ($i = 0; $i < $len; $i++) {
                $out[$i] = chr((ord($row[$i]) + ord($prevRow[$i])) & 0xFF);
            }
            return $out;
        }

        if ($filterType === 3) {
            for ($i = 0; $i < $len; $i++) {
                $left = $i >= $bpp ? ord($out[$i - $bpp]) : 0;
                $up = ord($prevRow[$i]);
                $out[$i] = chr((ord($row[$i]) + (($left + $up) >> 1)) & 0xFF);
            }
            return $out;
        }

        if ($filterType === 4) {
            for ($i = 0; $i < $len; $i++) {
                $left = $i >= $bpp ? ord($out[$i - $bpp]) : 0;
                $up = ord($prevRow[$i]);
                $upLeft = $i >= $bpp ? ord($prevRow[$i - $bpp]) : 0;
                $out[$i] = chr((ord($row[$i]) + $this->paethPredictor($left, $up, $upLeft)) & 0xFF);
            }
            return $out;
        }

        return null;
    }

    private function paethPredictor(int $a, int $b, int $c): int
    {
        $p = $a + $b - $c;
        $pa = abs($p - $a);
        $pb = abs($p - $b);
        $pc = abs($p - $c);

        if ($pa <= $pb && $pa <= $pc) {
            return $a;
        }

        return $pb <= $pc ? $b : $c;
    }

    private function convertToJpegViaImagick(string $binary): ?string
    {
        if (! extension_loaded('imagick') || ! class_exists(\Imagick::class)) {
            return null;
        }

        $imagick = null;
        $flattened = null;

        try {
            $imagick = new \Imagick();
            $imagick->readImageBlob($binary);
            $imagick->setIteratorIndex(0);

            $width = $imagick->getImageWidth();
            $height = $imagick->getImageHeight();
            if ($width <= 1 || $height <= 1 || ($width * $height) > 2500000) {
                return null;
            }

            $imagick->setImageBackgroundColor('white');
            $flattened = $imagick->mergeImageLayers(\Imagick::LAYERMETHOD_FLATTEN);

            try {
                $quantum = $flattened->getQuantumRange()['quantumRangeLong'] ?? 65535;
                $flattened->trimImage($quantum * 0.05);
                $flattened->setImagePage(0, 0, 0, 0);
                if ($flattened->getImageWidth() > 1 && $flattened->getImageHeight() > 1) {
                    $flattened->borderImage('white', 8, 8);
                }
            } catch (\Throwable) {
                // Keep untrimmed canvas if image is blank or trim fails.
            }

            if ($flattened->getImageWidth() <= 0 || $flattened->getImageHeight() <= 0) {
                return null;
            }

            $flattened->setImageFormat('jpeg');
            $flattened->setImageCompressionQuality(85);
            $blob = $flattened->getImageBlob();

            return ($blob !== '' && $this->isJpegBinary($blob)) ? $blob : null;
        } catch (\Throwable) {
            return null;
        } finally {
            $flattened?->clear();
            $imagick?->clear();
        }
    }

    /**
     * Crop excess transparent/white canvas padding so signatures render centered and legible.
     */
    private function trimEmptyBorders(string $binary): ?string
    {
        if (! function_exists('imagecreatefromstring') || ! function_exists('imagepng')) {
            return null;
        }

        $source = @imagecreatefromstring($binary);
        if ($source === false) {
            return null;
        }

        $width = imagesx($source);
        $height = imagesy($source);
        if ($width <= 1 || $height <= 1 || ($width * $height) > 2500000) {
            return null;
        }

        $minX = $width;
        $minY = $height;
        $maxX = -1;
        $maxY = -1;
        $step = max(1, (int) floor(max($width, $height) / 400));

        for ($y = 0; $y < $height; $y += $step) {
            for ($x = 0; $x < $width; $x += $step) {
                $rgba = imagecolorat($source, $x, $y);
                $alpha = ($rgba >> 24) & 0x7F;
                if ($alpha >= 115) {
                    continue;
                }

                $r = ($rgba >> 16) & 0xFF;
                $g = ($rgba >> 8) & 0xFF;
                $b = $rgba & 0xFF;
                if ($r > 242 && $g > 242 && $b > 242) {
                    continue;
                }

                if ($x < $minX) {
                    $minX = $x;
                }
                if ($x > $maxX) {
                    $maxX = $x;
                }
                if ($y < $minY) {
                    $minY = $y;
                }
                if ($y > $maxY) {
                    $maxY = $y;
                }
            }
        }

        if ($maxX < $minX || $maxY < $minY) {
            return null;
        }

        $inkWidth = $maxX - $minX + 1;
        $inkHeight = $maxY - $minY + 1;
        $padding = max(6, $step * 2, (int) round(min($inkWidth, $inkHeight) * 0.08));

        $cropX = max(0, $minX - $padding);
        $cropY = max(0, $minY - $padding);
        $cropWidth = min($width - $cropX, $inkWidth + ($padding * 2));
        $cropHeight = min($height - $cropY, $inkHeight + ($padding * 2));

        // Skip re-encoding if borders are already tight.
        if ($cropWidth >= $width * 0.90 && $cropHeight >= $height * 0.90) {
            return null;
        }

        $canvas = imagecreatetruecolor($cropWidth, $cropHeight);
        if ($canvas === false) {
            return null;
        }

        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
        imagefilledrectangle($canvas, 0, 0, $cropWidth, $cropHeight, $transparent);
        imagecopy($canvas, $source, 0, 0, $cropX, $cropY, $cropWidth, $cropHeight);

        ob_start();
        $ok = imagepng($canvas, null, 7);
        $output = ob_get_clean();

        if (! $ok || ! is_string($output) || $output === '') {
            return null;
        }

        return $output;
    }
}