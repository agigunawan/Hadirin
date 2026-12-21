<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\EventStatus;
use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Event;
use App\Models\Room;
use App\Models\User;
use App\Models\WorkLocation;
use App\Services\GeofenceService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

final class SuperAdminGeofenceTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;
    private User $adminTimKerja;

    protected function setUp(): void
    {
        parent::setUp();

        $this->superAdmin = User::create([
            'username' => 'superadmin_geo',
            'name' => 'Super Admin Geofence',
            'email' => 'super_geo@test.com',
            'password' => 'secret123',
            'role' => UserRole::SUPER_ADMIN,
        ]);

        $this->adminTimKerja = User::create([
            'username' => 'timker_geo',
            'name' => 'Tim Kerja Geofence',
            'email' => 'timker_geo@test.com',
            'password' => 'secret123',
            'role' => UserRole::ADMIN_TIM_KERJA,
            'work_unit' => 'Seksi Pengendalian Karantina',
        ]);
    }

    public function test_super_admin_can_view_geofence_settings_and_work_locations_list(): void
    {
        $this->actingAs($this->superAdmin);

        WorkLocation::create([
            'name' => 'Kantor Induk BBKK Tanjung Priok',
            'code' => 'BBKK-HQ',
            'type' => 'KANTOR_INDUK',
            'latitude' => -6.1058291,
            'longitude' => 106.8837125,
            'radius_meters' => 50,
            'is_active' => true,
        ]);

        $response = $this->get(route('super-admin.config.index', ['tab' => 'geofence']));

        $response->assertOk();
        $response->assertSee('Geofencing');
        $response->assertSee('Lokasi Kerja');
        $response->assertSee('Kantor Induk BBKK Tanjung Priok');
        $response->assertSee('-6.1058291');
        $response->assertSee('106.8837125');
        $response->assertSee('50 m');
    }

    public function test_super_admin_can_update_geofence_global_settings(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->post(route('super-admin.config.geofence'), [
            'default_radius_meters' => 50,
            'enforce_restriction' => '1',
            'strict_mode' => '1',
        ]);

        $response->assertRedirect(route('super-admin.config.index', ['tab' => 'geofence']));
        $response->assertSessionHas('success');

        $service = app(GeofenceService::class);
        $config = $service->getConfig();

        $this->assertSame(50, $config['default_radius_meters']);
        $this->assertTrue($config['enforce_restriction']);
        $this->assertTrue($config['strict_mode']);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'UPDATE_GEOFENCE_SETTINGS',
        ]);
    }

    public function test_super_admin_can_create_new_work_location(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->post(route('super-admin.config.locations.store'), [
            'name' => 'Wilker Pelabuhan Sunda Kelapa',
            'code' => 'WILKER-SK',
            'type' => 'WILKER',
            'latitude' => -6.1245000,
            'longitude' => 106.8086000,
            'radius_meters' => 50,
            'address' => 'Jl. Maritim No. 12, Sunda Kelapa',
            'is_active' => '1',
        ]);

        $response->assertRedirect(route('super-admin.config.index', ['tab' => 'geofence']));
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('work_locations', [
            'name' => 'Wilker Pelabuhan Sunda Kelapa',
            'type' => 'WILKER',
            'radius_meters' => 50,
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CREATE_WORK_LOCATION',
        ]);
    }

    public function test_super_admin_can_update_work_location(): void
    {
        $this->actingAs($this->superAdmin);

        $location = WorkLocation::create([
            'name' => 'Wilker Lama',
            'code' => 'WIL-OLD',
            'type' => 'POS_PELAYANAN',
            'latitude' => -6.1000000,
            'longitude' => 106.8800000,
            'radius_meters' => 50,
            'is_active' => true,
        ]);

        $response = $this->put(route('super-admin.config.locations.update', $location), [
            'name' => 'Pos Pelayanan Kalibaru Updated',
            'code' => 'POS-KB-REV',
            'type' => 'POS_PELAYANAN',
            'latitude' => -6.1082000,
            'longitude' => 106.9142000,
            'radius_meters' => 60,
            'address' => 'Pintu Masuk Pelabuhan Kalibaru',
            'is_active' => '1',
        ]);

        $response->assertRedirect(route('super-admin.config.index', ['tab' => 'geofence']));
        $response->assertSessionHas('success');

        $location->refresh();
        $this->assertSame('Pos Pelayanan Kalibaru Updated', $location->name);
        $this->assertSame(60, $location->radius_meters);
        $this->assertSame(-6.1082000, $location->latitude);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'UPDATE_WORK_LOCATION',
        ]);
    }

    public function test_super_admin_can_toggle_work_location_status(): void
    {
        $this->actingAs($this->superAdmin);

        $location = WorkLocation::create([
            'name' => 'Pos Uji',
            'code' => 'POS-TEST',
            'type' => 'POS_PELAYANAN',
            'latitude' => -6.1100000,
            'longitude' => 106.8900000,
            'radius_meters' => 50,
            'is_active' => true,
        ]);

        $response = $this->post(route('super-admin.config.locations.toggle', $location));
        $response->assertRedirect(route('super-admin.config.index', ['tab' => 'geofence']));
        $this->assertFalse($location->fresh()->is_active);

        $response2 = $this->post(route('super-admin.config.locations.toggle', $location));
        $response2->assertRedirect(route('super-admin.config.index', ['tab' => 'geofence']));
        $this->assertTrue($location->fresh()->is_active);
    }

    public function test_super_admin_can_delete_work_location(): void
    {
        $this->actingAs($this->superAdmin);

        $location = WorkLocation::create([
            'name' => 'Pos Sementara',
            'code' => 'POS-TEMP',
            'type' => 'POS_PELAYANAN',
            'latitude' => -6.1200000,
            'longitude' => 106.8800000,
            'radius_meters' => 50,
            'is_active' => true,
        ]);

        $response = $this->delete(route('super-admin.config.locations.destroy', $location));
        $response->assertRedirect(route('super-admin.config.index', ['tab' => 'geofence']));
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('work_locations', [
            'id' => $location->id,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'DELETE_WORK_LOCATION',
        ]);
    }

    public function test_coordinate_tester_endpoint_calculates_distance_and_status(): void
    {
        $this->actingAs($this->superAdmin);

        WorkLocation::create([
            'name' => 'BBKK HQ Tester',
            'code' => 'HQ-TEST',
            'type' => 'KANTOR_INDUK',
            'latitude' => -6.1058291,
            'longitude' => 106.8837125,
            'radius_meters' => 50,
            'is_active' => true,
        ]);

        // 1. Titik tepat di lokasi (jarak 0m <= 50m) -> is_valid = true
        $responseIn = $this->postJson(route('super-admin.config.test-coordinate'), [
            'latitude' => -6.1058291,
            'longitude' => 106.8837125,
        ]);

        $responseIn->assertOk();
        $responseIn->assertJson([
            'success' => true,
            'is_valid' => true,
            'allowed_radius' => 50,
        ]);
        $this->assertLessThanOrEqual(5, $responseIn->json('nearest_distance'));

        // 2. Titik jauh di luar radius (> 1 km) -> is_valid = false
        $responseOut = $this->postJson(route('super-admin.config.test-coordinate'), [
            'latitude' => -6.2000000,
            'longitude' => 106.8500000,
        ]);

        $responseOut->assertOk();
        $responseOut->assertJson([
            'success' => true,
            'is_valid' => false,
        ]);
        $this->assertGreaterThan(50, $responseOut->json('nearest_distance'));
    }

    public function test_presensi_enforces_geofence_radius_when_restriction_is_enabled(): void
    {
        // 1. Aktifkan geofencing enforcement
        $service = app(GeofenceService::class);
        $service->updateConfig([
            'default_radius_meters' => 50,
            'enforce_restriction' => true,
            'strict_mode' => true,
        ]);

        // Buat lokasi kerja dengan radius 50m
        WorkLocation::create([
            'name' => 'Kantor BBKK Utama',
            'code' => 'BBKK-MAIN',
            'type' => 'KANTOR_INDUK',
            'latitude' => -6.1058291,
            'longitude' => 106.8837125,
            'radius_meters' => 50,
            'is_active' => true,
        ]);

        // Buat event yang disetujui
        $room = Room::create(['name' => 'Aula Nusantara', 'capacity' => 100, 'is_active' => true]);
        $event = Event::create([
            'title' => 'Rapat Koordinasi Wilker',
            'created_by' => $this->adminTimKerja->id,
            'work_unit' => 'Seksi Pengendalian Karantina',
            'room_id' => $room->id,
            'event_date' => Carbon::today()->toDateString(),
            'start_minutes' => 480,
            'end_minutes' => 600,
            'qr_token' => 'TESTGEOFEN123',
            'status' => EventStatus::APPROVED,
            'config_fields' => [
                'full_name' => ['active' => true, 'required' => true],
                'nip_or_id' => ['active' => true, 'required' => true],
            ],
        ]);

        // A. Coba absen dari lokasi jauh (Monas: -6.175392, 106.827153 -> ~10 km dari Priok)
        $failResponse = $this->post(route('presensi.store', ['token' => $event->qr_token]), [
            'full_name' => 'Pegawai Terlalu Jauh',
            'nip_or_id' => '199001012022011001',
            'coordinates' => '-6.175392, 106.827153',
            'signature_data' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        ]);

        $failResponse->assertSessionHasErrors(['coordinates']);
        $this->assertDatabaseMissing('attendees', [
            'nip_or_id' => '199001012022011001',
        ]);

        // B. Coba absen dari dalam radius 50 meter (koordinat tepat di kantor BBKK)
        $passResponse = $this->post(route('presensi.store', ['token' => $event->qr_token]), [
            'full_name' => 'Pegawai Di Kantor BBKK',
            'nip_or_id' => '199001012022011002',
            'coordinates' => '-6.1058291, 106.8837125',
            'signature_data' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        ]);

        $passResponse->assertSessionHasNoErrors();
        $this->assertDatabaseHas('attendees', [
            'nip_or_id' => '199001012022011002',
        ]);
    }

    public function test_non_super_admin_cannot_access_geofence_management(): void
    {
        $this->actingAs($this->adminTimKerja);

        $response = $this->get(route('super-admin.config.index', ['tab' => 'geofence']));
        $response->assertForbidden();

        $postResponse = $this->post(route('super-admin.config.locations.store'), [
            'name' => 'Lokasi Ilegal',
            'latitude' => -6.1,
            'longitude' => 106.8,
            'radius_meters' => 50,
        ]);
        $postResponse->assertForbidden();
    }
}
