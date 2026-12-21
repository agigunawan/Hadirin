<?php

declare(strict_types=1);

namespace App\Services;

final class SwafotoThumbnailService
{
    public const int DEFAULT_MAX_DIMENSION = 140;
    public const int DEFAULT_JPEG_QUALITY = 50;

    /**
     * Return a PDF-safe thumbnail data URI. When GD is unavailable, only JPEG
     * binaries are returned so DomPDF does not crash on missing imagecreatefrompng().
     */
    public function toPdfDataUri(
        ?string $dataUri,
        int $maxDimension = self::DEFAULT_MAX_DIMENSION,
        int $quality = self::DEFAULT_JPEG_QUALITY,
    ): ?string {
        $binary = $this->toJpegBinary($dataUri, $maxDimension, $quality);
        if ($binary === null) {
            return null;
        }

        if (! function_exists('imagecreatefrompng') && ! str_starts_with($binary, "\xFF\xD8\xFF")) {
            return null;
        }

        $mime = $this->detectMime($binary);

        return 'data:' . $mime . ';base64,' . base64_encode($binary);
    }

    public function toDataUri(
        ?string $dataUri,
        int $maxDimension = self::DEFAULT_MAX_DIMENSION,
        int $quality = self::DEFAULT_JPEG_QUALITY,
    ): ?string {
        $binary = $this->toJpegBinary($dataUri, $maxDimension, $quality);
        if ($binary === null) {
            return null;
        }

        $mime = $this->detectMime($binary);

        return 'data:' . $mime . ';base64,' . base64_encode($binary);
    }

    private function detectMime(string $binary): string
    {
        $mime = 'image/jpeg';
        if (class_exists(\finfo::class)) {
            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $detectedMime = $finfo->buffer($binary);
            if (in_array($detectedMime, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true)) {
                $mime = $detectedMime;
            }
        }

        return $mime;
    }

    public function toJpegBinary(
        ?string $dataUri,
        int $maxDimension = self::DEFAULT_MAX_DIMENSION,
        int $quality = self::DEFAULT_JPEG_QUALITY,
    ): ?string {
        if ($dataUri === null) {
            return null;
        }

        $trimmed = trim($dataUri);
        if (! str_starts_with($trimmed, 'data:image/') || ! str_contains($trimmed, ';base64,')) {
            return null;
        }

        [, $payload] = explode(',', $trimmed, 2);
        $cleanPayload = preg_replace('/\s+/', '', $payload) ?? '';
        $decoded = base64_decode($cleanPayload, true);
        if ($decoded === false || $decoded === '') {
            return null;
        }

        if (! function_exists('imagecreatefromstring') || ! function_exists('imagejpeg')) {
            return $this->resizeToJpegViaImagick($decoded, $maxDimension, $quality) ?? $decoded;
        }

        $source = @imagecreatefromstring($decoded);
        if ($source === false) {
            return null;
        }

        $srcWidth = imagesx($source);
        $srcHeight = imagesy($source);
        if ($srcWidth <= 0 || $srcHeight <= 0) {
            return null;
        }

        // Preserve aspect ratio without upscaling small images.
        $scale = min(1.0, $maxDimension / max($srcWidth, $srcHeight));
        $targetWidth = max(1, (int) round($srcWidth * $scale));
        $targetHeight = max(1, (int) round($srcHeight * $scale));

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);
        if ($canvas === false) {
            return null;
        }

        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagefilledrectangle($canvas, 0, 0, $targetWidth, $targetHeight, $white);
        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $targetWidth, $targetHeight, $srcWidth, $srcHeight);

        ob_start();
        $ok = imagejpeg($canvas, null, max(10, min(90, $quality)));
        $compressed = ob_get_clean();

        if (! $ok || ! is_string($compressed) || $compressed === '') {
            return null;
        }

        return $compressed;
    }

    private function resizeToJpegViaImagick(string $binary, int $maxDimension, int $quality): ?string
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

            $srcWidth = $imagick->getImageWidth();
            $srcHeight = $imagick->getImageHeight();
            if ($srcWidth <= 0 || $srcHeight <= 0) {
                return null;
            }

            $imagick->setImageBackgroundColor('white');
            $flattened = $imagick->mergeImageLayers(\Imagick::LAYERMETHOD_FLATTEN);

            if (max($srcWidth, $srcHeight) > $maxDimension) {
                $flattened->thumbnailImage($maxDimension, $maxDimension, true);
            }

            $flattened->setImageFormat('jpeg');
            $flattened->setImageCompressionQuality(max(10, min(90, $quality)));
            $blob = $flattened->getImageBlob();

            return ($blob !== '' && str_starts_with($blob, "\xFF\xD8\xFF")) ? $blob : null;
        } catch (\Throwable) {
            return null;
        } finally {
            $flattened?->clear();
            $imagick?->clear();
        }
    }
}