<?php

declare(strict_types=1);

use App\Http\Controllers\AdminTimKerja\AttendeeMonitorController;
use App\Http\Controllers\AdminTimKerja\EventController as TimKerjaEventController;
use App\Http\Controllers\AdminTimKerja\SignatoryController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\DisplayController;
use App\Http\Controllers\PresensiController;
use App\Http\Controllers\SuperAdmin\AppConfigController;
use App\Http\Controllers\SuperAdmin\AuditLogController;
use App\Http\Controllers\SuperAdmin\DashboardController;
use App\Http\Controllers\SuperAdmin\EventApprovalController;
use App\Http\Controllers\SuperAdmin\ReportController;
use App\Http\Controllers\SuperAdmin\RoomController;
use App\Http\Controllers\SuperAdmin\UserController as SuperAdminUserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes — Sistem Presensi "Hadir In" BBKK Tanjung Priok
|--------------------------------------------------------------------------
*/

Route::get('/', fn () => redirect()->route('login'));

// Autentikasi Sistem
Route::get('/login', [LoginController::class, 'showLoginForm'])->name('login');
Route::post('/login', [LoginController::class, 'login'])->middleware(['throttle:15,1'])->name('login.attempt');
Route::post('/logout', [LoginController::class, 'logout'])->name('logout');

// Display Mode Proyektor 16:9
Route::get('/display/{token}', [DisplayController::class, 'show'])->name('display.show');

// Alur Presensi Peserta & Tamu Kedinasan (Mobile Web)
Route::prefix('presensi/{token}')->as('presensi.')->group(function () {
    Route::middleware(['event.status'])->group(function () {
        Route::get('/', [PresensiController::class, 'show'])->name('show');
        Route::post('/', [PresensiController::class, 'store'])
            ->middleware(['throttle:30,1'])
            ->name('store');
    });

    Route::get('/survey/{attendee}', [PresensiController::class, 'survey'])->name('survey');
    Route::post('/survey/{attendee}', [PresensiController::class, 'storeSurvey'])
        ->middleware(['throttle:30,1'])
        ->name('survey.store');
    Route::get('/success/{attendee}', [PresensiController::class, 'success'])->name('success');
});

// Modul Super Admin (Pengelola Sistem)
Route::middleware(['auth', 'role:SUPER_ADMIN'])
    ->prefix('super-admin')
    ->as('super-admin.')
    ->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

        // Manajemen & Verifikasi Agenda
        Route::get('/events', [EventApprovalController::class, 'index'])->name('events.index');
        Route::post('/events/{event}/approve', [EventApprovalController::class, 'approve'])->name('events.approve');
        Route::post('/events/{event}/reject', [EventApprovalController::class, 'reject'])->name('events.reject');
        Route::post('/events/{event}/toggle-status', [EventApprovalController::class, 'toggleStatus'])->name('events.toggle-status');
        Route::post('/events/{event}/pimpinan', [TimKerjaEventController::class, 'updatePimpinan'])->name('events.pimpinan');
        Route::get('/events/{event}/export', [ReportController::class, 'exportSpj'])->name('events.export');
        Route::get('/events/{event}/export-pdf', [ReportController::class, 'exportPdf'])->name('events.export-pdf');
        Route::delete('/events/{event}', [EventApprovalController::class, 'destroy'])->name('events.destroy');

        // Tata Kelola Ruang Rapat
        Route::get('/rooms', [RoomController::class, 'index'])->name('rooms.index');
        Route::post('/rooms', [RoomController::class, 'store'])->name('rooms.store');
        Route::put('/rooms/{room}', [RoomController::class, 'update'])->name('rooms.update');
        Route::delete('/rooms/{room}', [RoomController::class, 'destroy'])->name('rooms.destroy');
        Route::post('/rooms/{room}/toggle-status', [RoomController::class, 'toggleStatus'])->name('rooms.toggle-status');

        // Tata Kelola Akun Admin Tim Kerja (CRUD)
        Route::get('/users', [SuperAdminUserController::class, 'index'])->name('users.index');
        Route::post('/users', [SuperAdminUserController::class, 'store'])->name('users.store');
        Route::put('/users/{user}', [SuperAdminUserController::class, 'update'])->name('users.update');
        Route::delete('/users/{user}', [SuperAdminUserController::class, 'destroy'])->name('users.destroy');

        // Monitoring Audit Trail
        Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');

        // Pengaturan Sistem (Geofencing & Lokasi Kerja)
        Route::get('/config', [AppConfigController::class, 'index'])->name('config.index');
        Route::post('/config/geofence', [AppConfigController::class, 'updateGeofenceSettings'])->name('config.geofence');
        Route::post('/config/locations', [AppConfigController::class, 'storeLocation'])->name('config.locations.store');
        Route::put('/config/locations/{location}', [AppConfigController::class, 'updateLocation'])->name('config.locations.update');
        Route::delete('/config/locations/{location}', [AppConfigController::class, 'destroyLocation'])->name('config.locations.destroy');
        Route::post('/config/locations/{location}/toggle', [AppConfigController::class, 'toggleLocation'])->name('config.locations.toggle');
        Route::post('/config/test-coordinate', [AppConfigController::class, 'testCoordinate'])->name('config.test-coordinate');
    });

// Modul Admin Tim Kerja
Route::middleware(['auth', 'role:ADMIN_TIM_KERJA,SUPER_ADMIN'])
    ->prefix('admin-tim-kerja')
    ->as('admin-tim-kerja.')
    ->group(function () {
        Route::get('/events', [TimKerjaEventController::class, 'index'])->name('events.index');
        Route::get('/events/create', [TimKerjaEventController::class, 'create'])->name('events.create');
        Route::post('/events', [TimKerjaEventController::class, 'store'])->name('events.store');
        Route::get('/events/{event}/edit', [TimKerjaEventController::class, 'edit'])->name('events.edit');
        Route::put('/events/{event}', [TimKerjaEventController::class, 'update'])->name('events.update');
        Route::delete('/events/{event}', [TimKerjaEventController::class, 'destroy'])->name('events.destroy');

        Route::get('/events/{event}/monitor', [AttendeeMonitorController::class, 'show'])->name('events.monitor');
        Route::post('/events/{event}/attendees', [AttendeeMonitorController::class, 'store'])->name('events.attendees.store');
        Route::put('/events/{event}/attendees/{attendee}', [AttendeeMonitorController::class, 'update'])->name('events.attendees.update');
        Route::delete('/events/{event}/attendees/{attendee}', [AttendeeMonitorController::class, 'destroy'])->name('events.attendees.destroy');
        Route::get('/events/{event}/export', [AttendeeMonitorController::class, 'export'])->name('events.export');
        Route::get('/events/{event}/export-pdf', [AttendeeMonitorController::class, 'exportPdf'])->name('events.export-pdf');
        Route::post('/events/{event}/pimpinan', [TimKerjaEventController::class, 'updatePimpinan'])->name('events.pimpinan');

        // Master Data Profil Penandatangan per Tim Kerja
        Route::get('/signatories', [SignatoryController::class, 'index'])->name('signatories.index');
        Route::post('/signatories', [SignatoryController::class, 'store'])->name('signatories.store');
        Route::put('/signatories/{signatory}', [SignatoryController::class, 'update'])->name('signatories.update');
        Route::delete('/signatories/{signatory}', [SignatoryController::class, 'destroy'])->name('signatories.destroy');
        Route::post('/signatories/{signatory}/default', [SignatoryController::class, 'setDefault'])->name('signatories.default');
    });
