<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\EventStatus;
use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Event;
use App\Models\Room;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

final class SuperAdminRoomCrudTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;
    private User $adminTimKerja;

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
    }

    public function test_super_admin_can_view_rooms_list_page(): void
    {
        $this->actingAs($this->superAdmin);

        Room::create([
            'name' => 'Ruang Rapat Malahayati',
            'capacity' => 25,
            'is_active' => true,
        ]);

        $response = $this->get(route('super-admin.rooms.index'));

        $response->assertOk();
        $response->assertSee('Tata Kelola Ruang Rapat');
        $response->assertSee('Ruang Rapat Malahayati');
        $response->assertSee('25 Kursi');
    }

    public function test_super_admin_can_create_new_room_with_audit_trail(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->post(route('super-admin.rooms.store'), [
            'name' => 'Ruang Rapat Garuda',
            'capacity' => 50,
            'is_active' => '1',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('rooms', [
            'name' => 'Ruang Rapat Garuda',
            'capacity' => 50,
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CREATE_ROOM',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_create_room_validates_required_fields_and_uniqueness(): void
    {
        $this->actingAs($this->superAdmin);

        Room::create([
            'name' => 'Ruang Rapat Samudera',
            'capacity' => 20,
            'is_active' => true,
        ]);

        $response = $this->post(route('super-admin.rooms.store'), [
            'name' => 'Ruang Rapat Samudera',
            'capacity' => '',
        ]);

        $response->assertSessionHasErrors(['name', 'capacity']);
    }

    public function test_super_admin_can_update_room(): void
    {
        $this->actingAs($this->superAdmin);

        $room = Room::create([
            'name' => 'Ruang Rapat Serbaguna Lama',
            'capacity' => 30,
            'is_active' => true,
        ]);

        $response = $this->put(route('super-admin.rooms.update', $room->id), [
            'name' => 'Ruang Rapat Serbaguna Baru',
            'capacity' => 45,
            'is_active' => '1',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $room->refresh();
        $this->assertSame('Ruang Rapat Serbaguna Baru', $room->name);
        $this->assertSame(45, $room->capacity);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'UPDATE_ROOM',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_super_admin_can_toggle_room_status(): void
    {
        $this->actingAs($this->superAdmin);

        $room = Room::create([
            'name' => 'Ruang Rapat Cempaka',
            'capacity' => 20,
            'is_active' => true,
        ]);

        $response = $this->post(route('super-admin.rooms.toggle-status', $room->id));
        $response->assertRedirect();

        $room->refresh();
        $this->assertFalse($room->is_active);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'UPDATE_ROOM_STATUS',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_super_admin_can_delete_unused_room(): void
    {
        $this->actingAs($this->superAdmin);

        $room = Room::create([
            'name' => 'Ruang Kosong',
            'capacity' => 15,
            'is_active' => false,
        ]);

        $response = $this->delete(route('super-admin.rooms.destroy', $room->id));

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('rooms', [
            'id' => $room->id,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DELETE_ROOM',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_deleting_room_with_events_is_blocked_safely(): void
    {
        $this->actingAs($this->superAdmin);

        $room = Room::create([
            'name' => 'Ruang Rapat Bersejarah',
            'capacity' => 30,
            'is_active' => true,
        ]);

        Event::create([
            'title' => 'Rapat Koordinasi Pengendalian Karantina',
            'room_id' => $room->id,
            'event_date' => Carbon::tomorrow()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 660,
            'work_unit' => 'Seksi Karantina',
            'status' => EventStatus::APPROVED,
            'qr_token' => (string) Str::uuid(),
            'created_by' => $this->adminTimKerja->id,
        ]);

        $response = $this->delete(route('super-admin.rooms.destroy', $room->id));

        $response->assertSessionHasErrors('error');
        $this->assertDatabaseHas('rooms', [
            'id' => $room->id,
        ]);
    }

    public function test_admin_tim_kerja_cannot_access_room_management(): void
    {
        $this->actingAs($this->adminTimKerja);

        $response = $this->get(route('super-admin.rooms.index'));
        $response->assertForbidden();

        $responseStore = $this->post(route('super-admin.rooms.store'), [
            'name' => 'Ruang Ilegal',
            'capacity' => 10,
        ]);
        $responseStore->assertForbidden();
    }
}
