@extends('layouts.app')

@section('content')
@php
    $showFullName = $event->isFieldActive('full_name');
    $showNip = $event->isFieldActive('nip_or_id');
    $showAgency = $event->isFieldActive('agency');
    $showPosition = $event->isFieldActive('position');
    $showGender = $event->isFieldActive('gender');
    $showPhone = $event->isFieldActive('phone');
    $showAddress = $event->isFieldActive('address');
    $showCoordinates = $event->isFieldActive('coordinates');
    $showTransport = $event->isFieldActive('transport');
    $showSwafoto = $event->isFieldActive('swafoto');
@endphp
<div class="space-y-6" x-data="attendeeMonitorManager()">
    <!-- Header with Event Context -->
    <div class="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div class="min-w-0">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border mb-2 {{ $event->status->badgeClass() }}">
                {{ $event->status->label() }}
            </div>
            <h1 class="text-xl md:text-2xl font-black text-slate-900 tracking-tight">{{ $event->title }}</h1>
            <p class="text-xs text-slate-500 mt-1">
                {{ $event->room->name }} • {{ $event->event_date->translatedFormat('l, d F Y') }} • {{ $event->formatted_time }}
            </p>
        </div>

        <div class="flex items-center gap-2.5 flex-wrap shrink-0">
            <a href="{{ route('admin-tim-kerja.events.export', $event) }}" class="btn-primary py-2.5 px-4 text-xs font-bold rounded-xl shadow-sm flex items-center gap-2 whitespace-nowrap">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                <span>Unduh SPJ Excel</span>
            </a>

            <a href="{{ route('admin-tim-kerja.events.export-pdf', $event) }}" class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 13h6m-6 4h4"/></svg>
                <span>Unduh SPJ PDF</span>
            </a>

            <a href="{{ route('display.show', ['token' => $event->qr_token]) }}" target="_blank" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl flex items-center gap-1.5 whitespace-nowrap">
                <svg class="w-4 h-4 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"/></svg>
                <span>Layar Proyektor</span>
            </a>
        </div>
    </div>

    <!-- Attendees Table Card -->
    <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
                <h3 class="text-base font-extrabold text-slate-900 tracking-tight">Daftar Hadir Terverifikasi</h3>
                <p class="text-xs text-slate-500">Total {{ $attendees->total() }} orang telah mengisi presensi</p>
            </div>

            <button type="button"
                    @click="openCreateModal()"
                    class="btn-primary py-2.5 px-4 text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                <span>Tambah Peserta</span>
            </button>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead>
                    <tr class="bg-slate-50/80 border-b border-slate-200 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th class="py-3.5 px-4">Nama Lengkap & NIP</th>
                        <th class="py-3.5 px-4">Instansi & Jabatan</th>
                        <th class="py-3.5 px-4">Status & Kontak</th>
                        <th class="py-3.5 px-4">Transportasi</th>
                        <th class="py-3.5 px-4">Tanda Tangan</th>
                        <th class="py-3.5 px-4 text-right">Waktu Presensi</th>
                        <th class="py-3.5 px-4 text-right">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($attendees as $attendee)
                        <tr class="hover:bg-slate-50/80 transition-colors">
                            <td class="py-3.5 px-4">
                                <div class="font-bold text-slate-900">{{ $attendee->full_name }}</div>
                                @if($attendee->nip_or_id)
                                    <div class="font-mono text-[11px] text-slate-500 mt-0.5">NIP: {{ $attendee->nip_or_id }}</div>
                                @endif
                            </td>

                            <td class="py-3.5 px-4">
                                <div class="font-medium text-slate-800">{{ $attendee->agency ?? '-' }}</div>
                                <div class="text-[11px] text-slate-400">{{ $attendee->position ?? '-' }}</div>
                            </td>

                            <td class="py-3.5 px-4">
                                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold {{ $attendee->is_internal ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700' }}">
                                    {{ $attendee->is_internal ? 'Internal' : 'Eksternal' }}
                                </span>
                                @if($attendee->phone)
                                    <div class="text-[11px] text-slate-500 font-mono mt-0.5">{{ $attendee->phone }}</div>
                                @endif
                            </td>

                            <td class="py-3.5 px-4">
                                @if($attendee->hasTransport())
                                    <div class="text-[11px] font-bold text-slate-800">{{ $attendee->bank_name }}</div>
                                    <div class="text-[10px] font-mono text-slate-500">{{ $attendee->bank_account_no }}</div>
                                    <div class="text-[10px] text-slate-400">a.n {{ $attendee->bank_account_name }}</div>
                                @else
                                    <span class="text-[11px] text-slate-400">Tanpa Transport</span>
                                @endif
                            </td>

                            <td class="py-3.5 px-4">
                                <div class="flex items-center gap-2">
                                    <button type="button"
                                            @click="openSignaturePreview(@js($attendee->signature_data), @js($attendee->full_name))"
                                            class="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                                            title="Lihat Tanda Tangan Digital">
                                        <img src="{{ $attendee->signature_data }}" alt="TTD" class="h-7 w-14 object-contain">
                                    </button>

                                    @if($attendee->swafoto_data)
                                        <button type="button"
                                                @click="openSwafotoPreview(@js($attendee->swafoto_data), @js($attendee->full_name))"
                                                class="p-0.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                                                title="Lihat Swafoto Kehadiran">
                                            <img src="{{ $attendee->swafoto_data }}" alt="Swafoto" class="h-7 w-7 rounded-md object-cover">
                                        </button>
                                    @endif
                                </div>
                            </td>

                            <td class="py-3.5 px-4 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                {{ $attendee->created_at?->format('H:i:s') ?? '-' }} WIB
                            </td>

                            <td class="py-3.5 px-4 text-right whitespace-nowrap">
                                <div class="inline-flex items-center gap-1.5">
                                    <button type="button"
                                            @click="openEditModal(@js([
                                                'id' => (string) $attendee->id,
                                                'full_name' => $attendee->full_name ?? '',
                                                'nip_or_id' => $attendee->nip_or_id ?? '',
                                                'agency' => $attendee->agency ?? '',
                                                'position' => $attendee->position ?? '',
                                                'gender' => $attendee->gender?->value ?? '',
                                                'is_internal' => (bool) $attendee->is_internal,
                                                'phone' => $attendee->phone ?? '',
                                                'address' => $attendee->address ?? '',
                                                'bank_name' => $attendee->bank_name ?? '',
                                                'bank_account_no' => $attendee->bank_account_no ?? '',
                                                'bank_account_name' => $attendee->bank_account_name ?? '',
                                                'coordinates' => $attendee->coordinates ?? '',
                                                'swafoto_data' => $attendee->swafoto_data ?? '',
                                                'signature_data' => $attendee->signature_data ?? '',
                                            ]))"
                                            title="Edit Data Peserta"
                                            class="p-2 rounded-xl border border-slate-200 hover:bg-brand-50 hover:border-brand-300 text-slate-600 hover:text-brand-700 transition-colors cursor-pointer">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                    </button>

                                    <button type="button"
                                            @click="openDeleteModal(@js([
                                                'id' => (string) $attendee->id,
                                                'full_name' => $attendee->full_name ?? '-',
                                                'agency' => $attendee->agency ?? '-',
                                            ]))"
                                            title="Hapus Data Peserta"
                                            class="p-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="7" class="py-12 text-center text-slate-400 text-xs">
                                Belum ada peserta yang mengisi daftar hadir kegiatan ini.
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="p-4 border-t border-slate-100">
            {{ $attendees->links() }}
        </div>
    </div>

    <!-- Modal Tambah / Edit Peserta -->
    <div x-show="formModal"
         x-cloak
         @keydown.escape.window="closeFormModal()"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-2xl w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-y-auto max-h-[92vh]" @click.away="closeFormModal()">
            <div class="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                    <h3 class="text-base md:text-lg font-extrabold text-slate-900" x-text="formMode === 'create' ? 'Tambah Peserta Presensi' : 'Edit Data Peserta'"></h3>
                    <p class="text-xs text-slate-500 mt-0.5">{{ $event->title }}</p>
                </div>
                <button type="button" @click="closeFormModal()" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST"
                  enctype="multipart/form-data"
                  :action="formMode === 'create' ? '{{ route('admin-tim-kerja.events.attendees.store', $event) }}' : '{{ url('admin-tim-kerja/events/' . $event->id . '/attendees') }}/' + form.id"
                  @submit="submitAttendeeForm($event)"
                  class="space-y-4 pt-4">
                @csrf
                <template x-if="formMode === 'edit'">
                    <input type="hidden" name="_method" value="PUT">
                </template>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    @if($showFullName)
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">
                                Nama Lengkap & Gelar @if($event->isFieldRequired('full_name'))<span class="text-rose-500">*</span>@endif
                            </label>
                            <input type="text" name="full_name" x-model="form.full_name" {{ $event->isFieldRequired('full_name') ? 'required' : '' }} maxlength="150" class="form-input py-2 px-3 text-xs rounded-xl w-full">
                        </div>
                    @endif

                    @if($showNip)
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">
                                NIP / NIK @if($event->isFieldRequired('nip_or_id'))<span class="text-rose-500">*</span>@endif
                            </label>
                            <input type="text" name="nip_or_id" x-model="form.nip_or_id" {{ $event->isFieldRequired('nip_or_id') ? 'required' : '' }} maxlength="20" class="form-input py-2 px-3 text-xs rounded-xl font-mono w-full">
                        </div>
                    @endif

                    @if($showAgency)
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">
                                Instansi / Bagian @if($event->isFieldRequired('agency'))<span class="text-rose-500">*</span>@endif
                            </label>
                            <input type="text" name="agency" x-model="form.agency" {{ $event->isFieldRequired('agency') ? 'required' : '' }} maxlength="150" class="form-input py-2 px-3 text-xs rounded-xl w-full">
                        </div>
                    @endif

                    @if($showPosition)
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">
                                Jabatan Kedinasan @if($event->isFieldRequired('position'))<span class="text-rose-500">*</span>@endif
                            </label>
                            <input type="text" name="position" x-model="form.position" {{ $event->isFieldRequired('position') ? 'required' : '' }} maxlength="100" class="form-input py-2 px-3 text-xs rounded-xl w-full">
                        </div>
                    @endif

                    @if($showGender)
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">
                                Jenis Kelamin @if($event->isFieldRequired('gender'))<span class="text-rose-500">*</span>@endif
                            </label>
                            <select name="gender" x-model="form.gender" {{ $event->isFieldRequired('gender') ? 'required' : '' }} class="form-input py-2 px-3 text-xs rounded-xl w-full bg-white">
                                <option value="">-- Pilih --</option>
                                @foreach(\App\Enums\Gender::cases() as $genderCase)
                                    <option value="{{ $genderCase->value }}">{{ $genderCase->label() }}</option>
                                @endforeach
                            </select>
                        </div>
                    @endif

                    @if($showPhone)
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">
                                No. HP / WhatsApp @if($event->isFieldRequired('phone'))<span class="text-rose-500">*</span>@endif
                            </label>
                            <input type="text" name="phone" x-model="form.phone" {{ $event->isFieldRequired('phone') ? 'required' : '' }} maxlength="25" class="form-input py-2 px-3 text-xs rounded-xl font-mono w-full">
                        </div>
                    @endif
                </div>

                @if($showAddress)
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">
                            Alamat Asal / Kantor @if($event->isFieldRequired('address'))<span class="text-rose-500">*</span>@endif
                        </label>
                        <input type="text" name="address" x-model="form.address" {{ $event->isFieldRequired('address') ? 'required' : '' }} maxlength="255" class="form-input py-2 px-3 text-xs rounded-xl w-full">
                    </div>
                @endif

                @if($showCoordinates)
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Koordinat Lokasi GPS</label>
                        <input type="text" name="coordinates" x-model="form.coordinates" placeholder="-6.103845, 106.880512" maxlength="100" class="form-input py-2 px-3 text-xs rounded-xl font-mono w-full">
                    </div>
                @endif

                @if($showTransport)
                    <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Data Transportasi / Rekening (Opsional)</div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input type="text" name="bank_name" x-model="form.bank_name" placeholder="Nama Bank" maxlength="50" class="form-input py-2 px-3 text-xs rounded-xl w-full bg-white">
                            <input type="text" name="bank_account_no" x-model="form.bank_account_no" placeholder="No. Rekening" maxlength="30" class="form-input py-2 px-3 text-xs rounded-xl font-mono w-full bg-white">
                            <input type="text" name="bank_account_name" x-model="form.bank_account_name" placeholder="Atas Nama" maxlength="100" class="form-input py-2 px-3 text-xs rounded-xl w-full bg-white">
                        </div>
                    </div>
                @endif

                @if($showSwafoto)
                    <div class="space-y-2">
                        <div class="flex items-center justify-between gap-2">
                            <label class="block text-xs font-bold text-slate-700">Swafoto Kehadiran (Opsional)</label>
                            <template x-if="swafotoPreview || form.swafoto_data">
                                <button type="button"
                                        @click="clearSwafoto()"
                                        class="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer">
                                    Hapus Foto
                                </button>
                            </template>
                        </div>

                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button"
                                    @click="startLiveCamera()"
                                    class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer">
                                <svg class="w-4 h-4 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                                </svg>
                                <span>Kamera Langsung</span>
                            </button>

                            <label class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 transition-colors cursor-pointer">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
                                </svg>
                                <span>Pilih File</span>
                                <input type="file"
                                       x-ref="swafotoFileInput"
                                       name="swafoto_file"
                                       accept="image/png,image/jpeg,image/webp"
                                       capture="user"
                                       @change="previewSwafoto($event)"
                                       class="hidden">
                            </label>
                        </div>

                        <!-- Live Camera Box -->
                        <template x-if="isLiveCameraOpen">
                            <div class="p-3 rounded-2xl bg-slate-900 border border-slate-700 space-y-2.5">
                                <video x-ref="swafotoVideo" autoplay playsinline muted class="w-full max-h-60 rounded-xl bg-black object-cover"></video>
                                <div class="flex items-center justify-center gap-2">
                                    <button type="button"
                                            @click="captureLiveCamera()"
                                            class="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer">
                                        Ambil Foto
                                    </button>
                                    <button type="button"
                                            @click="stopLiveCamera()"
                                            class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer">
                                        Batal
                                    </button>
                                </div>
                            </div>
                        </template>

                        <!-- Preview -->
                        <template x-if="!isLiveCameraOpen && (swafotoPreview || form.swafoto_data)">
                            <div class="mt-2 p-2 rounded-2xl bg-slate-50 border border-slate-200 inline-block">
                                <img :src="swafotoPreview || form.swafoto_data" alt="Pratinjau Swafoto" class="h-24 rounded-xl object-cover">
                            </div>
                        </template>

                        <input type="hidden" name="swafoto_data" x-ref="swafotoDataInput">
                    </div>
                @endif

                <!-- Tanda Tangan Digital -->
                <div class="space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                        <label class="block text-xs font-bold text-slate-700">
                            Tanda Tangan Digital <span class="text-rose-500" x-show="formMode === 'create'">*</span>
                        </label>
                        <button type="button"
                                @click="clearAttendeePad()"
                                class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 cursor-pointer">
                            Bersihkan
                        </button>
                    </div>

                    <div class="rounded-2xl border-2 border-dashed border-cyan-400 bg-white relative overflow-hidden select-none">
                        <canvas x-ref="attendeeCanvas" class="w-full h-32 block bg-white cursor-crosshair" style="touch-action: none;"></canvas>

                        <template x-if="formMode === 'edit' && form.signature_data && isCanvasClean">
                            <div class="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-2 pointer-events-none">
                                <img :src="form.signature_data" alt="TTD Tersimpan" class="h-16 object-contain">
                                <span class="text-[10px] text-slate-400 mt-1">TTD saat ini. Klik "Bersihkan" untuk mengganti.</span>
                            </div>
                        </template>
                    </div>

                    <input type="hidden" name="signature_data" x-ref="attendeeSignatureInput">
                </div>

                <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="closeFormModal()" class="btn-secondary py-2 px-4 text-xs font-bold rounded-xl cursor-pointer">Batal</button>
                    <button type="submit" class="btn-primary py-2 px-5 text-xs font-bold rounded-xl cursor-pointer" x-text="formMode === 'create' ? 'Simpan Peserta' : 'Simpan Perubahan'"></button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal Hapus Peserta -->
    <div x-show="deleteModal"
         x-cloak
         @keydown.escape.window="deleteModal = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200" @click.away="deleteModal = false">
            <h3 class="text-base font-extrabold text-slate-900">Hapus Data Peserta?</h3>
            <p class="text-xs text-slate-600 mt-2">
                Apakah Anda yakin ingin menghapus peserta <strong class="text-slate-900" x-text="deleteTarget.full_name"></strong>
                (<span x-text="deleteTarget.agency"></span>)? Data evaluasi IKM terkait juga akan terhapus permanen.
            </p>

            <form method="POST"
                  :action="'{{ url('admin-tim-kerja/events/' . $event->id . '/attendees') }}/' + deleteTarget.id"
                  class="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-slate-100">
                @csrf
                @method('DELETE')
                <button type="button" @click="deleteModal = false" class="btn-secondary py-2 px-4 text-xs font-bold rounded-xl cursor-pointer">Batal</button>
                <button type="submit" class="py-2 px-5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer">Ya, Hapus</button>
            </form>
        </div>
    </div>

    <!-- Signature Preview Modal -->
    <div x-show="signatureModal"
         x-cloak
         @keydown.escape.window="signatureModal = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center" @click.away="signatureModal = false">
            <h3 class="text-sm font-extrabold text-slate-900">Tanda Tangan Digital</h3>
            <p class="text-xs text-slate-500 mt-0.5" x-text="activeAttendeeName"></p>

            <div class="my-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                <img :src="activeSignature" alt="Tanda Tangan" class="max-h-40 object-contain">
            </div>

            <button type="button" @click="signatureModal = false" class="btn-secondary py-2 px-6 text-xs font-bold rounded-xl cursor-pointer">
                Tutup
            </button>
        </div>
    </div>

    <!-- Swafoto Preview Modal -->
    <div x-show="swafotoModal"
         x-cloak
         @keydown.escape.window="swafotoModal = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center" @click.away="swafotoModal = false">
            <h3 class="text-sm font-extrabold text-slate-900">Swafoto Bukti Kehadiran</h3>
            <p class="text-xs text-slate-500 mt-0.5" x-text="activeAttendeeName"></p>

            <div class="my-4 p-2 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
                <img :src="activeSwafoto" alt="Swafoto" class="max-h-72 w-full rounded-xl object-contain">
            </div>

            <button type="button" @click="swafotoModal = false" class="btn-secondary py-2 px-6 text-xs font-bold rounded-xl cursor-pointer">
                Tutup
            </button>
        </div>
    </div>
</div>

<script>
function attendeeMonitorManager() {
    return {
        signatureModal: false,
        activeSignature: null,
        swafotoModal: false,
        activeSwafoto: null,
        activeAttendeeName: '',

        formModal: false,
        formMode: 'create',
        isCanvasClean: true,
        swafotoPreview: null,
        isLiveCameraOpen: false,
        cameraStream: null,
        pad: null,
        form: {
            id: '',
            full_name: '',
            nip_or_id: '',
            agency: '',
            position: '',
            gender: '',
            is_internal: true,
            phone: '',
            address: '',
            coordinates: '',
            bank_name: '',
            bank_account_no: '',
            bank_account_name: '',
            swafoto_data: '',
            signature_data: '',
        },

        deleteModal: false,
        deleteTarget: { id: '', full_name: '', agency: '' },

        openSignaturePreview(sig, name) {
            this.activeSignature = sig;
            this.activeAttendeeName = name;
            this.signatureModal = true;
        },

        openSwafotoPreview(photo, name) {
            this.activeSwafoto = photo;
            this.activeAttendeeName = name;
            this.swafotoModal = true;
        },

        initPad() {
            this.$nextTick(() => {
                const canvas = this.$refs.attendeeCanvas;
                if (!canvas || !window.initSignaturePad) return;
                if (!this.pad) {
                    this.pad = window.initSignaturePad(canvas);
                    this.pad.addEventListener('beginStroke', () => {
                        this.isCanvasClean = false;
                    });
                } else {
                    this.pad.resize();
                    this.pad.clear();
                }
            });
        },

        openCreateModal() {
            this.formMode = 'create';
            this.form = {
                id: '',
                full_name: '',
                nip_or_id: '',
                agency: '',
                position: '',
                gender: '',
                is_internal: true,
                phone: '',
                address: '',
                coordinates: '',
                bank_name: '',
                bank_account_no: '',
                bank_account_name: '',
                swafoto_data: '',
                signature_data: '',
            };
            this.swafotoPreview = null;
            this.stopLiveCamera();
            if (this.$refs.swafotoDataInput) this.$refs.swafotoDataInput.value = '';
            if (this.$refs.swafotoFileInput) this.$refs.swafotoFileInput.value = '';
            this.isCanvasClean = false;
            this.formModal = true;
            this.initPad();
        },

        openEditModal(attendee) {
            this.formMode = 'edit';
            this.form = { ...attendee };
            this.swafotoPreview = null;
            this.stopLiveCamera();
            if (this.$refs.swafotoDataInput) this.$refs.swafotoDataInput.value = '';
            if (this.$refs.swafotoFileInput) this.$refs.swafotoFileInput.value = '';
            this.isCanvasClean = true;
            this.formModal = true;
            this.initPad();
        },

        previewSwafoto(event) {
            const file = event.target.files && event.target.files[0];
            if (!file) {
                this.swafotoPreview = null;
                return;
            }
            this.stopLiveCamera();
            if (this.$refs.swafotoDataInput) this.$refs.swafotoDataInput.value = '';
            const reader = new FileReader();
            reader.onload = (e) => {
                this.swafotoPreview = e.target.result;
            };
            reader.readAsDataURL(file);
        },

        closeFormModal() {
            this.stopLiveCamera();
            this.formModal = false;
            if (this.pad) this.pad.clear();
        },

        async startLiveCamera() {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                alert('Browser ini tidak mendukung akses kamera langsung.');
                return;
            }
            this.stopLiveCamera();
            this.isLiveCameraOpen = true;
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
                });
                this.cameraStream = stream;
                this.$nextTick(() => {
                    if (this.$refs.swafotoVideo) {
                        this.$refs.swafotoVideo.srcObject = stream;
                        this.$refs.swafotoVideo.play();
                    }
                });
            } catch (err) {
                this.isLiveCameraOpen = false;
                alert('Tidak dapat mengakses kamera: ' + (err.message || 'Izin kamera ditolak.'));
            }
        },

        captureLiveCamera() {
            const video = this.$refs.swafotoVideo;
            if (!video) return;
            const canvas = document.createElement('canvas');
            const maxDim = 640;
            let width = video.videoWidth || 640;
            let height = video.videoHeight || 480;
            const scale = Math.min(1, maxDim / Math.max(width, height));
            width = Math.max(1, Math.round(width * scale));
            height = Math.max(1, Math.round(height * scale));
            canvas.width = width;
            canvas.height = height;
            canvas.getContext('2d').drawImage(video, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
            this.swafotoPreview = dataUrl;
            if (this.$refs.swafotoDataInput) {
                this.$refs.swafotoDataInput.value = dataUrl;
            }
            if (this.$refs.swafotoFileInput) {
                this.$refs.swafotoFileInput.value = '';
            }
            this.stopLiveCamera();
        },

        stopLiveCamera() {
            if (this.cameraStream) {
                this.cameraStream.getTracks().forEach(track => track.stop());
                this.cameraStream = null;
            }
            this.isLiveCameraOpen = false;
        },

        clearSwafoto() {
            this.swafotoPreview = null;
            this.form.swafoto_data = '';
            this.stopLiveCamera();
            if (this.$refs.swafotoDataInput) {
                this.$refs.swafotoDataInput.value = '';
            }
            if (this.$refs.swafotoFileInput) {
                this.$refs.swafotoFileInput.value = '';
            }
        },

        clearAttendeePad() {
            if (this.pad) this.pad.clear();
            this.form.signature_data = '';
            this.isCanvasClean = false;
        },

        submitAttendeeForm(e) {
            const hasDrawn = this.pad && !this.pad.isEmpty();
            if (hasDrawn) {
                this.$refs.attendeeSignatureInput.value = this.pad.toDataURL('image/png');
            } else if (this.formMode === 'edit' && this.form.signature_data) {
                this.$refs.attendeeSignatureInput.value = '';
            } else {
                e.preventDefault();
                alert('Mohon goreskan tanda tangan digital peserta pada kotak yang disediakan.');
                return false;
            }
        },

        openDeleteModal(target) {
            this.deleteTarget = { ...target };
            this.deleteModal = true;
        },
    };
}
</script>
@endsection
