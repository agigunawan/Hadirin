<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\EventStatus;
use App\Enums\UserRole;
use App\Models\Event;
use App\Models\Room;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

final class SuperAdminEventDeleteTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;
    private User $adminTimKerja;
    private Room $room;

    protected function setUp(): void
    {
        parent::setUp();

        $this->superAdmin = User::create([
            'username' => 'superadmin_test',
            'name' => 'Super Admin Test',
            'email' => 'super@test.com',
            'password' => 'secret123',
            'role' => UserRole::SUPER_ADMIN,
        ]);

        $this->adminTimKerja = User::create([
            'username' => 'timker_test',
            'name' => 'Tim Kerja Test',
            'email' => 'timker@test.com',
            'password' => 'secret123',
            'role' => UserRole::ADMIN_TIM_KERJA,
            'work_unit' => 'Seksi Surveilans',
        ]);

        $this->room = Room::create([
            'name' => 'Ruang Rapat Utama (Lantai 2)',
            'capacity' => 40,
            'is_active' => true,
        ]);
    }

    public function test_super_admin_can_delete_any_event_from_super_admin_route(): void
    {
        $this->actingAs($this->superAdmin);

        $event = Event::create([
            'title' => 'Rapat PNBP Karantina',
            'room_id' => $this->room->id,
            'event_date' => Carbon::tomorrow()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 720,
            'work_unit' => 'Seksi Surveilans',
            'status' => EventStatus::APPROVED,
            'qr_token' => (string) Str::uuid(),
            'created_by' => $this->adminTimKerja->id,
        ]);

        $response = $this->delete(route('super-admin.events.destroy', $event));

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('events', ['id' => $event->id]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DELETE_KEGIATAN',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_super_admin_can_delete_approved_event_from_tim_kerja_route(): void
    {
        $this->actingAs($this->superAdmin);

        $event = Event::create([
            'title' => 'Rapat Koordinasi Prioritas',
            'room_id' => $this->room->id,
            'event_date' => Carbon::tomorrow()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 720,
            'work_unit' => 'Seksi Karantina',
            'status' => EventStatus::APPROVED,
            'qr_token' => (string) Str::uuid(),
            'created_by' => $this->adminTimKerja->id,
        ]);

        $response = $this->delete(route('admin-tim-kerja.events.destroy', $event));

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('events', ['id' => $event->id]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DELETE_KEGIATAN',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_admin_tim_kerja_cannot_delete_approved_event(): void
    {
        $this->actingAs($this->adminTimKerja);

        $event = Event::create([
            'title' => 'Rapat Terkunci',
            'room_id' => $this->room->id,
            'event_date' => Carbon::tomorrow()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 720,
            'work_unit' => 'Seksi Surveilans',
            'status' => EventStatus::APPROVED,
            'qr_token' => (string) Str::uuid(),
            'created_by' => $this->adminTimKerja->id,
        ]);

        $response = $this->delete(route('admin-tim-kerja.events.destroy', $event));

        $response->assertSessionHasErrors('error');
        $this->assertDatabaseHas('events', ['id' => $event->id]);
    }

    public function test_admin_tim_kerja_can_delete_own_pending_event(): void
    {
        $this->actingAs($this->adminTimKerja);

        $event = Event::create([
            'title' => 'Rapat Pengajuan Dibatalkan',
            'room_id' => $this->room->id,
            'event_date' => Carbon::tomorrow()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 720,
            'work_unit' => 'Seksi Surveilans',
            'status' => EventStatus::PENDING,
            'qr_token' => (string) Str::uuid(),
            'created_by' => $this->adminTimKerja->id,
        ]);

        $response = $this->delete(route('admin-tim-kerja.events.destroy', $event));

        $response->assertRedirect();
        $response->assertSessionHas('success');
        $this->assertDatabaseMissing('events', ['id' => $event->id]);
    }
}
