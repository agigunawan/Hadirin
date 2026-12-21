<?php

declare(strict_types=1);

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Room;
use App\Services\AuditLogService;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

final class RoomController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function index(Request $request): View
    {
        $search = $request->query('search');

        $query = Room::query()
            ->withCount('events')
            ->withCount([
                'events as today_events_count' => fn ($q) => $q->whereDate('event_date', Carbon::today())
            ]);

        if (!empty($search)) {
            $query->where('name', 'like', "%{$search}%");
        }

        $rooms = $query->orderBy('name', 'asc')
            ->paginate(12)
            ->withQueryString();

        $totalRooms = Room::count();
        $totalCapacity = (int) Room::sum('capacity');
        $totalEvents = \App\Models\Event::whereNotNull('room_id')->count();

        return view('super-admin.rooms.index', [
            'rooms' => $rooms,
            'search' => $search,
            'totalRooms' => $totalRooms,
            'totalCapacity' => $totalCapacity,
            'totalEvents' => $totalEvents,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:rooms,name'],
            'capacity' => ['required', 'integer', 'min:1', 'max:1000'],
        ], [
            'name.required' => 'Nama ruang rapat wajib diisi.',
            'name.unique' => 'Nama ruang rapat sudah digunakan.',
            'name.max' => 'Nama ruang rapat maksimal 100 karakter.',
            'capacity.required' => 'Kapasitas kursi wajib diisi.',
            'capacity.integer' => 'Kapasitas harus berupa angka bulat.',
            'capacity.min' => 'Kapasitas minimal 1 kursi.',
            'capacity.max' => 'Kapasitas maksimal 1.000 kursi.',
        ]);

        $room = Room::create([
            'name' => trim($validated['name']),
            'capacity' => (int) $validated['capacity'],
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
        ]);

        $this->auditLogService->log(
            action: 'CREATE_ROOM',
            detail: "Super Admin {$request->user()->name} menambahkan ruang rapat baru '{$room->name}' (Kapasitas: {$room->capacity} kursi)."
        );

        return back()->with('success', "Ruang rapat '{$room->name}' berhasil ditambahkan ke dalam sistem.");
    }

    public function update(Request $request, Room $room): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('rooms', 'name')->ignore($room->id)],
            'capacity' => ['required', 'integer', 'min:1', 'max:1000'],
        ], [
            'name.required' => 'Nama ruang rapat wajib diisi.',
            'name.unique' => 'Nama ruang rapat sudah digunakan oleh ruangan lain.',
            'name.max' => 'Nama ruang rapat maksimal 100 karakter.',
            'capacity.required' => 'Kapasitas kursi wajib diisi.',
            'capacity.integer' => 'Kapasitas harus berupa angka bulat.',
            'capacity.min' => 'Kapasitas minimal 1 kursi.',
            'capacity.max' => 'Kapasitas maksimal 1.000 kursi.',
        ]);

        $oldName = $room->name;
        $room->update([
            'name' => trim($validated['name']),
            'capacity' => (int) $validated['capacity'],
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : $room->is_active,
        ]);

        $this->auditLogService->log(
            action: 'UPDATE_ROOM',
            detail: "Super Admin {$request->user()->name} memperbarui data ruang rapat '{$oldName}' (Nama baru: '{$room->name}', Kapasitas: {$room->capacity} kursi)."
        );

        return back()->with('success', "Data ruang rapat '{$room->name}' berhasil diperbarui.");
    }

    public function toggleStatus(Room $room, Request $request): RedirectResponse
    {
        $room->update([
            'is_active' => !$room->is_active,
        ]);

        $statusText = $room->is_active ? 'diaktifkan' : 'dinonaktifkan';

        $this->auditLogService->log(
            action: 'UPDATE_ROOM_STATUS',
            detail: "Super Admin {$request->user()->name} mengubah status ruang rapat '{$room->name}' menjadi {$statusText}."
        );

        return back()->with('success', "Status ruang rapat '{$room->name}' berhasil {$statusText}.");
    }

    public function destroy(Room $room, Request $request): RedirectResponse
    {
        $eventsCount = $room->events()->count();

        if ($eventsCount > 0) {
            return back()->withErrors([
                'error' => "Ruang rapat '{$room->name}' tidak dapat dihapus karena tercatat dalam {$eventsCount} riwayat agenda kegiatan. Anda dapat menonaktifkan ruangan ini agar tidak muncul pada pilihan agenda baru tanpa menghapus arsip kegiatan."
            ]);
        }

        $roomName = $room->name;
        try {
            $room->delete();
        } catch (QueryException) {
            return back()->withErrors([
                'error' => "Ruang rapat '{$roomName}' tidak dapat dihapus karena masih terkait dengan data agenda kegiatan.",
            ]);
        }

        $this->auditLogService->log(
            action: 'DELETE_ROOM',
            detail: "Super Admin {$request->user()->name} menghapus ruang rapat '{$roomName}' dari sistem."
        );

        return back()->with('success', "Ruang rapat '{$roomName}' berhasil dihapus dari sistem.");
    }
}
