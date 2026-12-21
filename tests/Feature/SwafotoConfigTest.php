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

final class SwafotoConfigTest extends TestCase
{
    use RefreshDatabase;

    private User $adminTimKerja;
    private Room $room;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminTimKerja = User::create([
            'username' => 'timker_swafoto',
            'name' => 'Tim Kerja Swafoto',
            'email' => 'timker_swafoto@test.com',
            'password' => 'secret123',
            'role' => UserRole::ADMIN_TIM_KERJA,
            'work_unit' => 'Seksi Pengendalian Karantina',
        ]);

        $this->room = Room::create([
            'name' => 'Ruang Garuda',
            'capacity' => 50,
            'is_active' => true,
        ]);
    }

    public function test_swafoto_field_option_rendered_in_event_creation_form(): void
    {
        $this->actingAs($this->adminTimKerja);

        $response = $this->get(route('admin-tim-kerja.events.create'));

        $response->assertOk();
        $response->assertSee('Swafoto Bukti Kehadiran');
        $response->assertSee('Wajibkan foto swafoto (selfie) langsung peserta di lokasi presensi.');
        $response->assertSee('name="config_fields[swafoto]"', false);
    }

    public function test_admin_can_save_event_with_swafoto_enabled(): void
    {
        $this->actingAs($this->adminTimKerja);

        $response = $this->post(route('admin-tim-kerja.events.store'), [
            'title' => 'Rapat Koordinasi Berbukti Swafoto',
            'room_id' => $this->room->id,
            'event_date' => Carbon::tomorrow()->format('Y-m-d'),
            'start_time' => '09:00',
            'end_time' => '11:00',
            'work_unit' => 'Seksi Pengendalian Karantina',
            'config_fields' => [
                'full_name' => '1',
                'nip_or_id' => '1',
                'swafoto' => '1',
            ],
        ]);

        $response->assertRedirect(route('admin-tim-kerja.events.index'));

        $event = Event::where('title', 'Rapat Koordinasi Berbukti Swafoto')->firstOrFail();
        $this->assertTrue($event->isFieldActive('swafoto'));
        $this->assertTrue($event->isFieldRequired('swafoto'));
    }

    public function test_presensi_form_shows_swafoto_component_when_enabled(): void
    {
        $event = Event::create([
            'title' => 'Sosialisasi Wilker Port',
            'created_by' => $this->adminTimKerja->id,
            'room_id' => $this->room->id,
            'event_date' => Carbon::today()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 660,
            'work_unit' => 'Seksi Pengendalian Karantina',
            'status' => EventStatus::APPROVED,
            'qr_token' => 'QRTOKEN-SWAFOTO-1',
            'config_fields' => [
                'full_name' => ['enabled' => true, 'required' => true],
                'nip_or_id' => ['enabled' => true, 'required' => true],
                'swafoto' => ['enabled' => true, 'required' => true],
            ],
        ]);

        $response = $this->get(route('presensi.show', ['token' => $event->qr_token]));

        $response->assertOk();
        $response->assertSee('Swafoto Bukti Kehadiran (Selfie)');
        $response->assertSee('Ambil Foto / Buka Kamera');
        $response->assertSee('Kamera Langsung (Webcam)');
    }

    public function test_attendee_validation_requires_swafoto_when_enabled(): void
    {
        $event = Event::create([
            'title' => 'Evaluasi Karantina',
            'created_by' => $this->adminTimKerja->id,
            'room_id' => $this->room->id,
            'event_date' => Carbon::today()->toDateString(),
            'start_minutes' => 540,
            'end_minutes' => 660,
            'work_unit' => 'Seksi Pengendalian Karantina',
            'status' => EventStatus::APPROVED,
            'qr_token' => 'QRTOKEN-SWAFOTO-2',
            'config_fields' => [
                'full_name' => ['enabled' => true, 'required' => true],
                'nip_or_id' => ['enabled' => true, 'required' => true],
                'swafoto' => ['enabled' => true, 'required' => true],
            ],
        ]);

        // 1. Submit tanpa swafoto_data -> harus gagal validasi
        $failResponse = $this->post(route('presensi.store', ['token' => $event->qr_token]), [
            'full_name' => 'Dokter Karantina',
            'nip_or_id' => '198801012015011003',
            'signature_data' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        ]);

        $failResponse->assertSessionHasErrors(['swafoto_data']);
        $this->assertDatabaseMissing('attendees', [
            'nip_or_id' => '198801012015011003',
        ]);

        // 2. Submit dengan swafoto_data -> berhasil dicatat
        $dummySelfie = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
        $passResponse = $this->post(route('presensi.store', ['token' => $event->qr_token]), [
            'full_name' => 'Dokter Karantina',
            'nip_or_id' => '198801012015011003',
            'swafoto_data' => $dummySelfie,
            'signature_data' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        ]);

        $passResponse->assertSessionHasNoErrors();
        $saved = \App\Models\Attendee::where('nip_or_id', '198801012015011003')->first();
        $this->assertNotNull($saved);
        $this->assertStringStartsWith('data:image/jpeg;base64,', (string) $saved->swafoto_data);
    }
}
