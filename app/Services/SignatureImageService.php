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
     * otherwise white-background JPEG so DomPDF can embed it without ext-gd.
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