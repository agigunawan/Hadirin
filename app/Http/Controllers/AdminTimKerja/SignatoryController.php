<?php

declare(strict_types=1);

namespace App\Http\Controllers\AdminTimKerja;

use App\Http\Controllers\Controller;
use App\Models\Signatory;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\View\View;

final class SignatoryController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function index(Request $request): View
    {
        $user = $request->user();

        $signatories = Schema::hasTable('signatories')
            ? Signatory::with('user')
                ->forUser($user)
                ->orderByDesc('is_default')
                ->orderBy('name')
                ->get()
            : collect();

        return view('admin-tim-kerja.signatories.index', [
            'signatories' => $signatories,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'nip' => ['required', 'string', 'max:50'],
            'position' => ['required', 'string', 'max:150'],
            'signature_file' => ['nullable', 'image', 'mimes:png,jpg,jpeg', 'max:2048'],
            'is_default' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama lengkap & gelar penandatangan wajib diisi.',
            'nip.required' => 'NIP / NIK penandatangan wajib diisi.',
            'position.required' => 'Jabatan kedinasan wajib diisi.',
            'signature_file.image' => 'Berkas tanda tangan harus berupa gambar.',
            'signature_file.mimes' => 'Format tanda tangan harus PNG, JPG, atau JPEG.',
            'signature_file.max' => 'Ukuran berkas tanda tangan maksimal 2 MB.',
        ]);

        $signatureData = $request->hasFile('signature_file')
            ? $this->encodeSignatureFile($request->file('signature_file'))
            : null;

        $wantsDefault = $request->boolean('is_default');

        $signatory = DB::transaction(function () use ($user, $validated, $signatureData, $wantsDefault): Signatory {
            $hasExisting = Signatory::where('user_id', $user->id)->lockForUpdate()->exists();
            $isDefault = $wantsDefault || ! $hasExisting;

            if ($isDefault) {
                Signatory::where('user_id', $user->id)->update(['is_default' => false]);
            }

            return Signatory::create([
                'user_id' => $user->id,
                'name' => trim($validated['name']),
                'nip' => trim($validated['nip']),
                'position' => trim($validated['position']),
                'signature_data' => $signatureData,
                'is_default' => $isDefault,
            ]);
        });

        $this->auditLogService->log(
            action: 'CREATE_SIGNATORY',
            detail: "User {$user->name} menambahkan penandatangan '{$signatory->name}' ({$signatory->position})."
        );

        return redirect()->route('admin-tim-kerja.signatories.index')
            ->with('success', "Penandatangan '{$signatory->name}' berhasil disimpan.");
    }

    public function update(Request $request, Signatory $signatory): RedirectResponse
    {
        $user = $request->user();
        $this->authorizeSignatory($user, $signatory);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'nip' => ['required', 'string', 'max:50'],
            'position' => ['required', 'string', 'max:150'],
            'signature_file' => ['nullable', 'image', 'mimes:png,jpg,jpeg', 'max:2048'],
            'is_default' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama lengkap & gelar penandatangan wajib diisi.',
            'nip.required' => 'NIP / NIK penandatangan wajib diisi.',
            'position.required' => 'Jabatan kedinasan wajib diisi.',
            'signature_file.image' => 'Berkas tanda tangan harus berupa gambar.',
            'signature_file.mimes' => 'Format tanda tangan harus PNG, JPG, atau JPEG.',
            'signature_file.max' => 'Ukuran berkas tanda tangan maksimal 2 MB.',
        ]);

        $newSignatureData = $request->hasFile('signature_file')
            ? $this->encodeSignatureFile($request->file('signature_file'))
            : null;

        $wantsDefault = $request->boolean('is_default');

        DB::transaction(function () use ($signatory, $validated, $newSignatureData, $wantsDefault): void {
            Signatory::where('user_id', $signatory->user_id)->lockForUpdate()->get();

            if ($wantsDefault) {
                Signatory::where('user_id', $signatory->user_id)
                    ->where('id', '!=', $signatory->id)
                    ->update(['is_default' => false]);
            }

            $payload = [
                'name' => trim($validated['name']),
                'nip' => trim($validated['nip']),
                'position' => trim($validated['position']),
                'is_default' => $wantsDefault ? true : $signatory->is_default,
            ];

            if ($newSignatureData !== null) {
                $payload['signature_data'] = $newSignatureData;
            }

            $signatory->update($payload);
        });

        $this->auditLogService->log(
            action: 'UPDATE_SIGNATORY',
            detail: "User {$user->name} memperbarui data penandatangan '{$signatory->name}'."
        );

        return redirect()->route('admin-tim-kerja.signatories.index')
            ->with('success', "Data penandatangan '{$signatory->name}' berhasil diperbarui.");
    }

    public function destroy(Request $request, Signatory $signatory): RedirectResponse
    {
        $user = $request->user();
        $this->authorizeSignatory($user, $signatory);

        $name = $signatory->name;
        $ownerId = $signatory->user_id;
        $wasDefault = $signatory->is_default;

        DB::transaction(function () use ($signatory, $ownerId, $wasDefault): void {
            $signatory->delete();

            if ($wasDefault) {
                $next = Signatory::where('user_id', $ownerId)->orderBy('name')->first();
                if ($next) {
                    $next->update(['is_default' => true]);
                }
            }
        });

        $this->auditLogService->log(
            action: 'DELETE_SIGNATORY',
            detail: "User {$user->name} menghapus penandatangan '{$name}'."
        );

        return redirect()->route('admin-tim-kerja.signatories.index')
            ->with('success', "Penandatangan '{$name}' berhasil dihapus.");
    }

    public function setDefault(Request $request, Signatory $signatory): RedirectResponse
    {
        $user = $request->user();
        $this->authorizeSignatory($user, $signatory);

        DB::transaction(function () use ($signatory): void {
            Signatory::where('user_id', $signatory->user_id)->lockForUpdate()->get();
            Signatory::where('user_id', $signatory->user_id)->update(['is_default' => false]);
            $signatory->update(['is_default' => true]);
        });

        $this->auditLogService->log(
            action: 'SET_DEFAULT_SIGNATORY',
            detail: "User {$user->name} menetapkan '{$signatory->name}' sebagai penandatangan default."
        );

        return redirect()->route('admin-tim-kerja.signatories.index')
            ->with('success', "'{$signatory->name}' ditetapkan sebagai penandatangan default.");
    }

    private function authorizeSignatory(User $user, Signatory $signatory): void
    {
        if ($signatory->user_id !== $user->id && ! $user->isSuperAdmin()) {
            abort(403, 'Anda tidak berhak mengelola data penandatangan ini.');
        }
    }

    private function encodeSignatureFile(UploadedFile $file): ?string
    {
        $binary = file_get_contents($file->getRealPath());
        if ($binary === false || $binary === '') {
            return null;
        }

        $mime = match (true) {
            str_starts_with($binary, "\x89PNG\r\n\x1a\n") => 'image/png',
            str_starts_with($binary, "\xFF\xD8\xFF") => 'image/jpeg',
            $file->getMimeType() === 'image/png' => 'image/png',
            $file->getMimeType() === 'image/jpeg' => 'image/jpeg',
            default => null,
        };

        if ($mime === null) {
            return null;
        }

        // Preserve the original uploaded image when GD is unavailable (e.g. serverless runtimes).
        if (! function_exists('imagecreatefromstring')) {
            $resized = $this->resizeSignatureViaImagick($binary, $mime, 600);
            return 'data:' . $mime . ';base64,' . base64_encode($resized ?? $binary);
        }

        $source = @imagecreatefromstring($binary);
        if ($source === false) {
            return 'data:' . $mime . ';base64,' . base64_encode($binary);
        }

        $srcWidth = imagesx($source);
        $srcHeight = imagesy($source);
        if ($srcWidth <= 0 || $srcHeight <= 0) {
            return 'data:' . $mime . ';base64,' . base64_encode($binary);
        }

        $maxWidth = 600;
        $scale = min(1.0, $maxWidth / $srcWidth);
        $targetWidth = max(1, (int) round($srcWidth * $scale));
        $targetHeight = max(1, (int) round($srcHeight * $scale));

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);
        if ($canvas === false) {
            return 'data:' . $mime . ';base64,' . base64_encode($binary);
        }

        if ($mime === 'image/png') {
            imagealphablending($canvas, false);
            imagesavealpha($canvas, true);
            $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
            imagefilledrectangle($canvas, 0, 0, $targetWidth, $targetHeight, $transparent);
        } else {
            $white = imagecolorallocate($canvas, 255, 255, 255);
            imagefilledrectangle($canvas, 0, 0, $targetWidth, $targetHeight, $white);
        }

        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $targetWidth, $targetHeight, $srcWidth, $srcHeight);

        ob_start();
        $ok = $mime === 'image/png'
            ? imagepng($canvas, null, 7)
            : imagejpeg($canvas, null, 85);
        $encoded = ob_get_clean();

        if (! $ok || ! is_string($encoded) || $encoded === '') {
            return 'data:' . $mime . ';base64,' . base64_encode($binary);
        }

        return 'data:' . $mime . ';base64,' . base64_encode($encoded);
    }

    private function resizeSignatureViaImagick(string $binary, string $mime, int $maxWidth): ?string
    {
        if (! extension_loaded('imagick') || ! class_exists(\Imagick::class)) {
            return null;
        }

        $imagick = null;

        try {
            $imagick = new \Imagick();
            $imagick->readImageBlob($binary);
            $imagick->setIteratorIndex(0);

            if ($imagick->getImageWidth() > $maxWidth) {
                $imagick->thumbnailImage($maxWidth, 0);
            }

            if ($mime === 'image/png') {
                $imagick->setImageFormat('png');
            } else {
                $imagick->setImageFormat('jpeg');
                $imagick->setImageCompressionQuality(85);
            }

            $blob = $imagick->getImageBlob();

            return $blob !== '' ? $blob : null;
        } catch (\Throwable) {
            return null;
        } finally {
            $imagick?->clear();
        }
    }
}