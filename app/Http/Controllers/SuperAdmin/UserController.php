<?php

declare(strict_types=1);

namespace App\Http\Controllers\SuperAdmin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\View\View;

final class UserController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService
    ) {}

    public function index(Request $request): View
    {
        $search = $request->query('search');
        $workUnitFilter = $request->query('work_unit');

        $query = User::query()
            ->where('role', UserRole::ADMIN_TIM_KERJA)
            ->withCount('events');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('work_unit', 'like', "%{$search}%");
            });
        }

        if (!empty($workUnitFilter)) {
            $query->where('work_unit', $workUnitFilter);
        }

        $users = $query->orderBy('name', 'asc')
            ->paginate(12)
            ->withQueryString();

        // Stats
        $totalUsers = User::where('role', UserRole::ADMIN_TIM_KERJA)->count();
        $distinctUnits = User::where('role', UserRole::ADMIN_TIM_KERJA)
            ->distinct()
            ->pluck('work_unit')
            ->filter()
            ->values();

        $totalEventsByTimKerja = \App\Models\Event::whereIn(
            'created_by',
            User::where('role', UserRole::ADMIN_TIM_KERJA)->pluck('id')
        )->count();

        return view('super-admin.users.index', [
            'users' => $users,
            'search' => $search,
            'workUnitFilter' => $workUnitFilter,
            'totalUsers' => $totalUsers,
            'distinctUnits' => $distinctUnits,
            'totalEventsByTimKerja' => $totalEventsByTimKerja,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:users,username'],
            'email' => ['nullable', 'email', 'max:150', 'unique:users,email'],
            'work_unit' => ['required', 'string', 'max:100'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'name.required' => 'Nama lengkap penanggung jawab tim kerja wajib diisi.',
            'username.required' => 'Username login akun wajib diisi.',
            'username.alpha_dash' => 'Username hanya boleh berisi huruf, angka, garis hubung, dan garis bawah.',
            'username.unique' => 'Username tersebut sudah digunakan oleh akun lain.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email tersebut sudah terdaftar di sistem.',
            'work_unit.required' => 'Nama seksi / tim kerja wajib diisi.',
            'password.required' => 'Password akun wajib dibuat.',
            'password.min' => 'Password minimal :min karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
        ]);

        $newUser = User::create([
            'name' => trim($validated['name']),
            'username' => strtolower(trim($validated['username'])),
            'email' => !empty($validated['email']) ? strtolower(trim($validated['email'])) : null,
            'work_unit' => trim($validated['work_unit']),
            'password' => Hash::make($validated['password']),
            'role' => UserRole::ADMIN_TIM_KERJA,
        ]);

        $this->auditLogService->log(
            action: 'CREATE_USER',
            detail: "Super Admin {$request->user()->name} membuat akun Admin Tim Kerja baru: '{$newUser->name}' (@{$newUser->username}) untuk unit '{$newUser->work_unit}'."
        );

        return redirect()->route('super-admin.users.index')
            ->with('success', "Akun Admin Tim Kerja '{$newUser->name}' (@{$newUser->username}) berhasil dibuat.");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        if ($user->role !== UserRole::ADMIN_TIM_KERJA) {
            abort(403, 'Akses ditolak: Hanya akun Admin Tim Kerja yang dapat dikelola di menu ini.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', Rule::unique('users', 'username')->ignore($user->id)],
            'email' => ['nullable', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'work_unit' => ['required', 'string', 'max:100'],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ], [
            'name.required' => 'Nama lengkap penanggung jawab tim kerja wajib diisi.',
            'username.required' => 'Username login akun wajib diisi.',
            'username.alpha_dash' => 'Username hanya boleh berisi huruf, angka, garis hubung, dan garis bawah.',
            'username.unique' => 'Username tersebut sudah digunakan oleh akun lain.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email tersebut sudah terdaftar di sistem.',
            'work_unit.required' => 'Nama seksi / tim kerja wajib diisi.',
            'password.min' => 'Password baru minimal :min karakter.',
            'password.confirmed' => 'Konfirmasi password baru tidak cocok.',
        ]);

        $updateData = [
            'name' => trim($validated['name']),
            'username' => strtolower(trim($validated['username'])),
            'email' => !empty($validated['email']) ? strtolower(trim($validated['email'])) : null,
            'work_unit' => trim($validated['work_unit']),
        ];

        $isPasswordChanged = !empty($validated['password']);
        if ($isPasswordChanged) {
            $updateData['password'] = Hash::make($validated['password']);
            $updateData['remember_token'] = Str::random(60);
        }

        $user->update($updateData);

        $logDetail = $isPasswordChanged
            ? "Super Admin {$request->user()->name} mereset password dan memperbarui data akun Admin Tim Kerja: '{$user->name}' (@{$user->username})."
            : "Super Admin {$request->user()->name} memperbarui data akun Admin Tim Kerja: '{$user->name}' (@{$user->username}).";

        $this->auditLogService->log(
            action: 'UPDATE_USER',
            detail: $logDetail
        );

        $successMessage = $isPasswordChanged
            ? "Data akun dan password baru Admin Tim Kerja '{$user->name}' berhasil diperbarui."
            : "Data akun Admin Tim Kerja '{$user->name}' berhasil diperbarui.";

        return redirect()->route('super-admin.users.index')
            ->with('success', $successMessage);
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->role !== UserRole::ADMIN_TIM_KERJA) {
            abort(403, 'Akses ditolak: Hanya akun Admin Tim Kerja yang dapat dihapus dari menu ini.');
        }

        $eventsCount = $user->events()->count();
        if ($eventsCount > 0) {
            return back()->withErrors([
                'delete' => "Akun '{$user->name}' tidak dapat dihapus karena memiliki {$eventsCount} agenda kegiatan yang tersimpan di sistem. Anda dapat memperbarui informasi atau mengubah password akun ini.",
            ]);
        }

        $userName = $user->name;
        $username = $user->username;

        try {
            $user->delete();
        } catch (QueryException) {
            return back()->withErrors([
                'delete' => "Akun '{$userName}' tidak dapat dihapus karena masih terkait dengan agenda kegiatan.",
            ]);
        }

        $this->auditLogService->log(
            action: 'DELETE_USER',
            detail: "Super Admin {$request->user()->name} menghapus akun Admin Tim Kerja: '{$userName}' (@{$username})."
        );

        return redirect()->route('super-admin.users.index')
            ->with('success', "Akun Admin Tim Kerja '{$userName}' (@{$username}) berhasil dihapus.");
    }
}
