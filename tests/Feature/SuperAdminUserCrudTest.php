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
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

final class SuperAdminUserCrudTest extends TestCase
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
            'password' => Hash::make('secret123'),
            'role' => UserRole::SUPER_ADMIN,
        ]);

        $this->adminTimKerja = User::create([
            'username' => 'timker_test',
            'name' => 'Admin Tim Kerja 1',
            'email' => 'timker1@test.com',
            'password' => Hash::make('secret123'),
            'role' => UserRole::ADMIN_TIM_KERJA,
            'work_unit' => 'Seksi Karantina',
        ]);
    }

    public function test_super_admin_can_view_user_management_page(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->get(route('super-admin.users.index'));

        $response->assertOk();
        $response->assertSee('Tata Kelola Akun Admin Tim Kerja');
        $response->assertSee('Admin Tim Kerja 1');
        $response->assertSee('timker_test');
        $response->assertSee('Seksi Karantina');
    }

    public function test_admin_tim_kerja_cannot_access_user_management_page(): void
    {
        $this->actingAs($this->adminTimKerja);

        $response = $this->get(route('super-admin.users.index'));

        $response->assertForbidden();
    }

    public function test_super_admin_can_create_new_tim_kerja_account_with_audit_trail(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->post(route('super-admin.users.store'), [
            'name' => 'Budi Santoso',
            'username' => 'budi_surveilans',
            'email' => 'budi@bbkkpriok.go.id',
            'work_unit' => 'Seksi Surveilans dan Respon Kejadian Luar Biasa',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertRedirect(route('super-admin.users.index'));
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'name' => 'Budi Santoso',
            'username' => 'budi_surveilans',
            'email' => 'budi@bbkkpriok.go.id',
            'work_unit' => 'Seksi Surveilans dan Respon Kejadian Luar Biasa',
            'role' => UserRole::ADMIN_TIM_KERJA->value,
        ]);

        $newUser = User::where('username', 'budi_surveilans')->first();
        $this->assertNotNull($newUser);
        $this->assertTrue(Hash::check('password123', $newUser->password));

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CREATE_USER',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_create_user_validates_required_fields_and_uniqueness(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->post(route('super-admin.users.store'), [
            'name' => '',
            'username' => 'timker_test', // already taken
            'email' => 'timker1@test.com', // already taken
            'work_unit' => '',
            'password' => '123', // min 6
            'password_confirmation' => 'mismatch',
        ]);

        $response->assertSessionHasErrors([
            'name',
            'username',
            'email',
            'work_unit',
            'password',
        ]);
    }

    public function test_super_admin_can_update_tim_kerja_account(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->put(route('super-admin.users.update', $this->adminTimKerja), [
            'name' => 'Admin Tim Kerja Updated',
            'username' => 'timker_updated',
            'email' => 'timker_updated@test.com',
            'work_unit' => 'Seksi Pengendalian Risiko Lingkungan',
        ]);

        $response->assertRedirect(route('super-admin.users.index'));
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'id' => $this->adminTimKerja->id,
            'name' => 'Admin Tim Kerja Updated',
            'username' => 'timker_updated',
            'email' => 'timker_updated@test.com',
            'work_unit' => 'Seksi Pengendalian Risiko Lingkungan',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'UPDATE_USER',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_super_admin_can_update_password_without_superadmin_password_and_old_password_cannot_be_used(): void
    {
        $this->actingAs($this->superAdmin);

        $oldPassword = 'secret123';
        $newPassword = 'newpassword123';

        // Pastikan password awal cocok dengan secret123
        $this->assertTrue(Hash::check($oldPassword, $this->adminTimKerja->password));

        // Superadmin mengubah password tanpa memasukkan password superadmin
        $response = $this->put(route('super-admin.users.update', $this->adminTimKerja), [
            'name' => 'Admin Tim Kerja 1',
            'username' => 'timker_test',
            'email' => 'timker1@test.com',
            'work_unit' => 'Seksi Karantina',
            'password' => $newPassword,
            'password_confirmation' => $newPassword,
        ]);

        $response->assertRedirect(route('super-admin.users.index'));
        $response->assertSessionHas('success');

        $this->adminTimKerja->refresh();

        // 1. Password baru aktif
        $this->assertTrue(Hash::check($newPassword, $this->adminTimKerja->password));

        // 2. Password lama sudah TIDAK BISA digunakan lagi
        $this->assertFalse(Hash::check($oldPassword, $this->adminTimKerja->password));

        // 3. Verifikasi alur login dengan password lama DITOLAK
        auth()->logout();
        $loginWithOldPassword = $this->post(route('login.attempt'), [
            'username' => 'timker_test',
            'password' => $oldPassword,
        ]);
        $loginWithOldPassword->assertSessionHasErrors();
        $this->assertGuest();

        // 4. Verifikasi alur login dengan password baru BERHASIL
        $loginWithNewPassword = $this->post(route('login.attempt'), [
            'username' => 'timker_test',
            'password' => $newPassword,
        ]);
        $loginWithNewPassword->assertRedirect(route('admin-tim-kerja.events.index'));
        $this->assertAuthenticatedAs($this->adminTimKerja);
    }

    public function test_update_password_validates_min_8_characters_and_confirmation(): void
    {
        $this->actingAs($this->superAdmin);

        // Password kurang dari 8 karakter
        $responseShort = $this->put(route('super-admin.users.update', $this->adminTimKerja), [
            'name' => 'Admin Tim Kerja 1',
            'username' => 'timker_test',
            'email' => 'timker1@test.com',
            'work_unit' => 'Seksi Karantina',
            'password' => 'short12',
            'password_confirmation' => 'short12',
        ]);
        $responseShort->assertSessionHasErrors('password');

        // Konfirmasi tidak cocok
        $responseMismatch = $this->put(route('super-admin.users.update', $this->adminTimKerja), [
            'name' => 'Admin Tim Kerja 1',
            'username' => 'timker_test',
            'email' => 'timker1@test.com',
            'work_unit' => 'Seksi Karantina',
            'password' => 'validpassword123',
            'password_confirmation' => 'bedapassword123',
        ]);
        $responseMismatch->assertSessionHasErrors('password');
    }

    public function test_super_admin_can_delete_account_without_events(): void
    {
        $this->actingAs($this->superAdmin);

        $targetUser = User::create([
            'username' => 'user_hapus',
            'name' => 'User Hapus',
            'email' => 'hapus@test.com',
            'password' => Hash::make('secret123'),
            'role' => UserRole::ADMIN_TIM_KERJA,
            'work_unit' => 'Unit Pelayanan',
        ]);

        $response = $this->delete(route('super-admin.users.destroy', $targetUser));

        $response->assertRedirect(route('super-admin.users.index'));
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('users', [
            'id' => $targetUser->id,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DELETE_USER',
            'username' => $this->superAdmin->username,
        ]);
    }

    public function test_super_admin_cannot_delete_account_with_associated_events(): void
    {
        $this->actingAs($this->superAdmin);

        $room = Room::create([
            'name' => 'Ruang Rapat Utama',
            'capacity' => 30,
            'is_active' => true,
        ]);

        // Buat event yang dibuat oleh adminTimKerja
        Event::create([
            'title' => 'Rapat Koordinasi Kesyahbandaran',
            'work_unit' => 'Seksi Karantina',
            'room_id' => $room->id,
            'event_date' => Carbon::tomorrow()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 720,
            'qr_token' => Str::random(32),
            'status' => EventStatus::APPROVED,
            'created_by' => $this->adminTimKerja->id,
        ]);

        $response = $this->delete(route('super-admin.users.destroy', $this->adminTimKerja));

        $response->assertSessionHasErrors('delete');

        $this->assertDatabaseHas('users', [
            'id' => $this->adminTimKerja->id,
        ]);
    }

    public function test_search_and_filter_work_unit_on_users_page(): void
    {
        $this->actingAs($this->superAdmin);

        User::create([
            'username' => 'surveilans_staff',
            'name' => 'Staff Surveilans',
            'email' => 'surv@test.com',
            'password' => Hash::make('secret123'),
            'role' => UserRole::ADMIN_TIM_KERJA,
            'work_unit' => 'Seksi Surveilans',
        ]);

        // Test search
        $responseSearch = $this->get(route('super-admin.users.index', ['search' => 'Surveilans']));
        $responseSearch->assertOk();
        $responseSearch->assertSee('Staff Surveilans');
        $responseSearch->assertDontSee('Admin Tim Kerja 1');

        // Test work_unit filter
        $responseFilter = $this->get(route('super-admin.users.index', ['work_unit' => 'Seksi Karantina']));
        $responseFilter->assertOk();
        $responseFilter->assertSee('Admin Tim Kerja 1');
        $responseFilter->assertDontSee('Staff Surveilans');
    }
}
