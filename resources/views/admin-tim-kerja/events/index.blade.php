@extends('layouts.app')

@section('content')
<div class="space-y-5" x-data="eventPageManager()">
    <!-- Header -->
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 min-w-0">
        <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
                <h1 class="text-xl md:text-2xl font-black tracking-tight text-slate-900">Agenda Kegiatan Tim Kerja</h1>
                @if(auth()->user()->isSuperAdmin())
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider flex items-center gap-1.5">
                        <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        Semua Tim Kerja Dinas
                    </span>
                @else
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider flex items-center gap-1.5">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        {{ auth()->user()->work_unit ?: 'Tim Kerja Anda' }}
                    </span>
                @endif
            </div>
            <p class="text-xs text-slate-500 mt-1">
                @if(auth()->user()->isSuperAdmin())
                    Daftar seluruh agenda dan reservasi ruang rapat dari semua tim kerja dinas di lingkungan BBKK Tanjung Priok.
                @else
                    Daftar reservasi ruang rapat, penayangan kode QR display presensi, dan berkas pertanggungjawaban kegiatan.
                @endif
            </p>
        </div>

        <div class="flex items-center gap-2.5 flex-wrap sm:flex-nowrap flex-shrink-0">
            <a href="{{ route('admin-tim-kerja.events.create') }}" class="btn-primary py-2.5 px-4 text-xs font-bold rounded-xl shadow-md shadow-brand-500/25 flex items-center gap-2 flex-shrink-0 whitespace-nowrap">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                <span>Pengajuan Agenda Baru (H-1)</span>
            </a>
        </div>
    </div>

    <!-- Filter & Search Toolbar (Full Width & Efficient) -->
    <div class="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <!-- Search & Unit Filter Form -->
        <form method="GET" action="{{ route('admin-tim-kerja.events.index') }}" class="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 min-w-0">
            <!-- Search Input -->
            <div class="relative flex-1 min-w-[200px]">
                <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                </div>
                <input type="text" 
                       name="search" 
                       value="{{ $search ?? '' }}" 
                       placeholder="Cari judul kegiatan, tim kerja, atau nama ruangan..." 
                       class="form-input text-xs py-2 pl-9.5 pr-3 rounded-xl w-full border-slate-200 bg-slate-50/50 focus:bg-white transition-all">
            </div>

            <!-- Tim Kerja Filter (Super Admin Only) -->
            @if(auth()->user()->isSuperAdmin() && $workUnits->isNotEmpty())
                <div class="sm:w-64 flex-shrink-0">
                    <select name="work_unit" onchange="this.form.submit()" class="form-input text-xs py-2 px-3 rounded-xl w-full border-slate-200 bg-slate-50/50">
                        <option value="">-- Semua Tim Kerja --</option>
                        @foreach($workUnits as $unit)
                            <option value="{{ $unit }}" {{ ($selectedWorkUnit ?? '') === $unit ? 'selected' : '' }}>
                                {{ $unit }}
                            </option>
                        @endforeach
                    </select>
                </div>
            @endif

            @if(!empty($currentStatus))
                <input type="hidden" name="status" value="{{ $currentStatus }}">
            @endif

            <div class="flex items-center gap-1.5 flex-shrink-0">
                <button type="submit" class="btn-primary py-2 px-3.5 text-xs font-bold rounded-xl">
                    Cari
                </button>
                @if(!empty($search) || !empty($selectedWorkUnit) || !empty($currentStatus))
                    <a href="{{ route('admin-tim-kerja.events.index') }}" class="btn-secondary py-2 px-3 text-xs font-bold rounded-xl text-center">
                        Reset
                    </a>
                @endif
            </div>
        </form>

        <!-- Status Filter Tabs -->
        <div class="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-[11px] font-bold text-slate-600 overflow-x-auto flex-shrink-0">
            @php
                $statusList = [
                    '' => 'Semua',
                    'APPROVED' => 'Disetujui',
                    'PENDING' => 'Menunggu',
                    'CLOSED' => 'Selesai',
                    'REJECTED' => 'Ditolak',
                ];
            @endphp
            @foreach($statusList as $statusKey => $statusLabel)
                @php
                    $isActive = ($currentStatus ?? '') === $statusKey;
                    $urlParams = array_filter([
                        'search' => $search ?? null,
                        'work_unit' => $selectedWorkUnit ?? null,
                        'status' => $statusKey ?: null,
                    ]);
                @endphp
                <a href="{{ route('admin-tim-kerja.events.index', $urlParams) }}" 
                   class="px-2.5 py-1 rounded-lg transition-all whitespace-nowrap {{ $isActive ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900' }}">
                    {{ $statusLabel }}
                </a>
            @endforeach
        </div>
    </div>

    <!-- Table Card (Full Width on Monitor) -->
    <div class="bg-white rounded-2xl md:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto w-full">
            <table class="w-full text-left text-xs table-auto">
                <thead>
                    <tr class="bg-slate-50/80 border-b border-slate-200 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th class="py-3 px-4 w-[30%] min-w-[220px]">Nama Kegiatan & Penyelenggara</th>
                        <th class="py-3 px-3 w-[16%] min-w-[130px]">Ruang Rapat</th>
                        <th class="py-3 px-3 w-[15%] min-w-[120px]">Tanggal & Waktu</th>
                        <th class="py-3 px-3 text-center w-[11%] min-w-[90px]">Status</th>
                        <th class="py-3 px-2 text-center w-[8%] min-w-[70px]">Kehadiran</th>
                        <th class="py-3 px-4 text-right w-[20%] min-w-[210px]">Aksi Manajemen</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($events as $event)
                        <tr class="hover:bg-slate-50/70 transition-colors">
                            <!-- Title & Unit -->
                            <td class="py-3.5 px-4">
                                <div class="font-bold text-slate-900 text-sm leading-snug" title="{{ $event->title }}">
                                    {{ $event->title }}
                                </div>
                                <div class="text-[11px] text-emerald-700 font-medium flex items-center gap-1.5 mt-1 flex-wrap">
                                    <svg class="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                                    <span class="font-semibold">{{ $event->work_unit }}</span>
                                    @if(auth()->user()->isSuperAdmin() && $event->creator)
                                        <span class="text-slate-400 font-normal">• {{ $event->creator->name }}</span>
                                    @endif
                                </div>
                                @if($event->rejection_note)
                                    <div class="mt-1.5 p-2 rounded-xl bg-rose-50 text-rose-700 text-[10px] border border-rose-200">
                                        <span class="font-bold">Catatan Penolakan:</span> {{ $event->rejection_note }}
                                    </div>
                                @endif
                            </td>

                            <!-- Room -->
                            <td class="py-3.5 px-3">
                                <div class="flex items-center gap-2">
                                    <div class="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                                    </div>
                                    <div class="font-semibold text-slate-800 leading-snug">
                                        {{ $event->room->name }}
                                    </div>
                                </div>
                            </td>

                            <!-- Date & Time -->
                            <td class="py-3.5 px-3 whitespace-nowrap">
                                <div class="font-semibold text-slate-800 flex items-center gap-1.5">
                                    <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                    <span>{{ $event->event_date->translatedFormat('d M Y') }}</span>
                                </div>
                                <div class="text-[11px] text-slate-500 font-mono mt-0.5 pl-5">
                                    {{ $event->formatted_time }}
                                </div>
                            </td>

                            <!-- Status -->
                            <td class="py-3.5 px-3 text-center whitespace-nowrap">
                                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border shadow-2xs {{ $event->status->badgeClass() }}">
                                    <span class="w-1.5 h-1.5 rounded-full" :class="{
                                        'bg-emerald-500': '{{ $event->status->value }}' === 'APPROVED',
                                        'bg-amber-500': '{{ $event->status->value }}' === 'PENDING',
                                        'bg-rose-500': '{{ $event->status->value }}' === 'REJECTED',
                                        'bg-slate-500': '{{ $event->status->value }}' === 'CLOSED'
                                    }"></span>
                                    {{ $event->status->label() }}
                                </span>
                            </td>

                            <!-- Attendance -->
                            <td class="py-3.5 px-2 text-center whitespace-nowrap">
                                <span class="font-extrabold text-sm text-slate-900">{{ $event->attendees_count }}</span>
                                <span class="text-[10px] text-slate-400 block font-medium">Peserta</span>
                            </td>

                            <!-- Actions -->
                            <td class="py-3.5 px-4 text-right whitespace-nowrap">
                                <div class="flex items-center justify-end gap-1.5 flex-nowrap">
                                    @if(in_array($event->status->value, ['APPROVED', 'CLOSED']))
                                        <!-- Primary Actions: Proyektor & Pantau -->
                                        <a href="{{ route('display.show', ['token' => $event->qr_token]) }}" 
                                           target="_blank" 
                                           title="Buka Layar Proyektor QR 16:9"
                                           class="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-[11px] font-bold shadow-2xs transition-all flex items-center gap-1 flex-shrink-0">
                                            <svg class="w-3.5 h-3.5 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"/></svg>
                                            <span>Proyektor</span>
                                        </a>

                                        <a href="{{ route('admin-tim-kerja.events.monitor', $event) }}" 
                                           title="Pantau Peserta Presensi Real-Time"
                                           class="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 transition-all flex-shrink-0">
                                            Pantau
                                        </a>

                                        <!-- Micro Toolbar: SPJ, TTD, Edit, Hapus -->
                                        <div class="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-2xs divide-x divide-slate-100 flex-shrink-0">
                                            <!-- Excel -->
                                            <a href="{{ route('admin-tim-kerja.events.export', $event) }}" 
                                               title="Unduh SPJ Excel"
                                               class="p-1.5 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 rounded-lg transition-colors">
                                                <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                                            </a>

                                            <!-- PDF -->
                                            <a href="{{ route('admin-tim-kerja.events.export-pdf', $event) }}" 
                                               title="Unduh SPJ PDF"
                                               class="p-1.5 hover:bg-rose-50 text-slate-500 hover:text-rose-700 rounded-lg transition-colors">
                                                <svg class="w-3.5 h-3.5 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 13h6m-6 4h4"/></svg>
                                            </a>

                                            <!-- TTD Pimpinan -->
                                            <button type="button" 
                                                    @click="openModal(@js([
                                                        'id' => (string) $event->id,
                                                        'title' => $event->title,
                                                        'name' => $event->pimpinan_name ?? '',
                                                        'nip' => $event->pimpinan_nip ?? '',
                                                        'position' => $event->pimpinan_position ?? ('Ketua ' . $event->work_unit),
                                                        'date_text' => $event->pimpinan_date_text ?? ('Jakarta, ' . ($event->event_date?->translatedFormat('d F Y') ?? now()->translatedFormat('d F Y'))),
                                                        'signature' => $event->pimpinan_signature ?? '',
                                                    ]))"
                                                    title="Pengesahan Tanda Tangan Pimpinan"
                                                    class="p-1.5 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 rounded-lg transition-colors relative">
                                                <svg class="w-3.5 h-3.5 {{ $event->pimpinan_signature ? 'text-emerald-600' : 'text-slate-500' }}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                </svg>
                                                @if($event->pimpinan_signature)
                                                    <span class="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-500 rounded-full" title="TTD terisi"></span>
                                                @endif
                                            </button>

                                            <!-- Edit -->
                                            <a href="{{ route('admin-tim-kerja.events.edit', $event) }}" 
                                               title="Atur Kolom Presensi & Detail Agenda"
                                               class="p-1.5 hover:bg-brand-50 text-slate-500 hover:text-brand-600 rounded-lg transition-colors">
                                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                            </a>

                                            <!-- Hapus Agenda (Super Admin can delete any event) -->
                                            @if(auth()->user()->isSuperAdmin())
                                                <button type="button" 
                                                        @click="openDeleteModal(@js([
                                                            'id' => (string) $event->id,
                                                            'title' => $event->title,
                                                            'work_unit' => $event->work_unit,
                                                            'attendees_count' => $event->attendees_count,
                                                            'date' => $event->event_date->translatedFormat('d F Y')
                                                        ]))"
                                                        title="Hapus Data Agenda Ini (Super Admin)"
                                                        class="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors">
                                                    <svg class="w-3.5 h-3.5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                                </button>
                                            @endif
                                        </div>
                                    @endif

                                    <!-- Pending / Rejected Events -->
                                    @if(in_array($event->status->value, ['PENDING', 'REJECTED']))
                                        <div class="inline-flex items-center gap-1.5">
                                            @if($event->created_by === auth()->id() || auth()->user()->isSuperAdmin())
                                                <a href="{{ route('admin-tim-kerja.events.edit', $event) }}" 
                                                   title="Edit Pengajuan"
                                                   class="p-1.5 rounded-xl border border-slate-200 hover:bg-brand-50 hover:text-brand-600 text-slate-500 transition-colors">
                                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                                </a>

                                                <button type="button" 
                                                        @click="openDeleteModal(@js([
                                                            'id' => (string) $event->id,
                                                            'title' => $event->title,
                                                            'work_unit' => $event->work_unit,
                                                            'attendees_count' => $event->attendees_count,
                                                            'date' => $event->event_date->translatedFormat('d F Y')
                                                        ]))"
                                                        title="Hapus Pengajuan Agenda"
                                                        class="p-1.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 transition-colors">
                                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                                </button>
                                            @endif
                                        </div>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="py-12 px-4 text-center">
                                <div class="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
                                    <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                </div>
                                <h3 class="text-sm font-bold text-slate-800">Tidak ada agenda kegiatan ditemukan</h3>
                                <p class="text-xs text-slate-400 max-w-sm mx-auto mt-1">Coba sesuaikan kata kunci pencarian atau filter status agenda.</p>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        @if($events->hasPages())
            <div class="p-4 border-t border-slate-100 bg-slate-50/50">
                {{ $events->links() }}
            </div>
        @endif
    </div>

    <!-- Modal Konfirmasi Hapus Agenda (Super Admin / Creator) -->
    <div x-show="deleteModalOpen" 
         x-cloak 
         @keydown.escape.window="closeDeleteModal()"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="closeDeleteModal()"
             x-transition:enter="transition ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="transition ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95">
            
            <div class="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                <div class="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <div>
                    <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Hapus Data Agenda Kegiatan?</h2>
                    <p class="text-xs text-slate-500">Konfirmasi penghapusan agenda rapat dinas</p>
                </div>
            </div>

            <div class="py-4 space-y-3">
                <p class="text-xs text-slate-600 leading-relaxed">
                    Apakah Anda yakin ingin menghapus agenda <strong class="text-slate-900 font-bold" x-text="deleteEventTitle"></strong>?
                </p>

                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div class="text-[11px] text-slate-500">
                        Penyelenggara: <strong class="text-slate-800" x-text="deleteEventUnit"></strong>
                    </div>
                    <div class="text-[11px] text-slate-500">
                        Tanggal: <strong class="text-slate-800" x-text="deleteEventDate"></strong>
                    </div>
                    <div class="text-[11px] text-slate-500">
                        Peserta Terdaftar: <strong class="text-slate-800" x-text="deleteEventAttendees + ' Orang'"></strong>
                    </div>
                </div>

                <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1">
                    <div class="font-bold flex items-center gap-1.5 text-rose-800">
                        <svg class="w-4 h-4 text-rose-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                        <span>Peringatan Permanen:</span>
                    </div>
                    <p class="text-[11px] text-rose-700 leading-normal">
                        Tindakan ini akan membebaskan jadwal ruangan dan menghapus seluruh berkas absensi kehadiran, tanda tangan digital peserta, serta hasil survei IKM terkait secara permanen.
                    </p>
                </div>
            </div>

            <form method="POST" :action="'{{ url('admin-tim-kerja/events') }}/' + deleteEventId" class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                @csrf
                @method('DELETE')
                <button type="button" @click="closeDeleteModal()" class="btn-secondary py-2 px-4 text-xs font-bold rounded-xl">
                    Batal
                </button>
                <button type="submit" class="py-2 px-5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-colors">
                    Ya, Hapus Kegiatan
                </button>
            </form>
        </div>
    </div>

    <!-- Modal Profil & Pengesahan Pimpinan -->
    <div x-show="modalOpen" 
         x-cloak 
         @keydown.escape.window="closeModal"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        
        <div class="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="closeModal"
             x-transition:enter="transition ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="transition ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95">
            
            <div class="flex items-start justify-between pb-4 border-b border-slate-100 gap-3">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    </div>
                    <div>
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Pengesahan Pimpinan</h2>
                        <p class="text-xs text-slate-500 truncate max-w-xs" x-text="activeEventTitle"></p>
                    </div>
                </div>
                <button type="button" @click="closeModal" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" :action="'{{ url('admin-tim-kerja/events') }}/' + activeEventId + '/pimpinan'" class="space-y-4 pt-4" @submit="submitForm">
                @csrf
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            Pilih dari Penandatangan Tersimpan
                        </label>
                        <a href="{{ route('admin-tim-kerja.signatories.index') }}" class="text-[11px] font-bold text-brand-700 hover:text-brand-800 whitespace-nowrap">
                            Kelola Daftar &rarr;
                        </a>
                    </div>
                    <select x-model="selectedSignatoryId" @change="applySignatory($event.target.value)" class="form-input py-2 px-3 text-xs rounded-xl w-full bg-white border-slate-300">
                        <option value="">-- Pilih penandatangan atau isi manual --</option>
                        <template x-for="sig in signatories" :key="sig.id">
                            <option :value="sig.id" x-text="sig.name + ' — ' + sig.position + (sig.is_default ? ' (Default)' : '')"></option>
                        </template>
                    </select>
                    <template x-if="signatories.length === 0">
                        <p class="text-[11px] text-slate-400">Belum ada penandatangan tersimpan. Anda dapat menambahkannya di menu Profil Penandatangan.</p>
                    </template>
                </div>

                <div class="space-y-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">
                            Nama Lengkap Pimpinan & Gelar <span class="text-rose-500">*</span>
                        </label>
                        <input type="text" 
                               name="pimpinan_name" 
                               x-model="pimpinanName" 
                               required 
                               placeholder="dr. Yudhi Pramono, MARS" 
                               class="form-input py-2 px-3 text-xs rounded-xl w-full border-slate-300 font-medium">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">
                            NIP Pimpinan <span class="text-rose-500">*</span>
                        </label>
                        <input type="text" 
                               name="pimpinan_nip" 
                               x-model="pimpinanNip" 
                               required 
                               placeholder="197107152002121002" 
                               class="form-input py-2 px-3 text-xs rounded-xl w-full border-slate-300 font-medium">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">
                            Jabatan Kedinasan <span class="text-rose-500">*</span>
                        </label>
                        <input type="text" 
                               name="pimpinan_position" 
                               x-model="pimpinanPosition" 
                               required 
                               placeholder="Ketua Tim Kerja Pelayanan Publik dan PZI" 
                               class="form-input py-2 px-3 text-xs rounded-xl w-full border-slate-300 font-medium">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">
                            Tempat & Tanggal Pengesahan
                        </label>
                        <input type="text" 
                               name="pimpinan_date_text" 
                               x-model="pimpinanDateText" 
                               placeholder="Jakarta, 14 Oktober 2026" 
                               class="form-input py-2 px-3 text-xs rounded-xl w-full border-slate-300 font-medium">
                    </div>
                </div>

                <!-- Area Tanda Tangan Digital -->
                <div class="pt-1">
                    <div class="flex items-center justify-between mb-1.5">
                        <label class="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                            <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                            <span>Goreskan Tanda Tangan Digital <span class="text-rose-500">*</span></span>
                        </label>

                        <div class="flex items-center gap-2">
                            <template x-if="existingSignature && isCanvasClean">
                                <span class="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                    TTD Tersimpan
                                </span>
                            </template>

                            <button type="button" 
                                    @click="clearPad" 
                                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer">
                                <svg class="w-3 h-3 text-rose-500" fill="currentColor" viewBox="0 0 20 20">
                                    <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"/>
                                </svg>
                                <span>Bersihkan</span>
                            </button>
                        </div>
                    </div>

                    <!-- Canvas Box -->
                    <div class="rounded-2xl border-2 border-dashed border-cyan-400 bg-slate-50/20 relative overflow-hidden select-none shadow-2xs">
                        <canvas x-ref="pimpinanCanvas" class="w-full h-36 block bg-white cursor-crosshair" style="touch-action: none;"></canvas>

                        <template x-if="existingSignature && isCanvasClean">
                            <div class="absolute inset-0 bg-white/95 backdrop-blur-2xs flex flex-col items-center justify-center p-3 pointer-events-none select-none">
                                <img :src="existingSignature" alt="Tanda Tangan Tersimpan" class="h-20 object-contain max-w-full">
                                <span class="text-[10px] text-slate-400 mt-1 font-medium">Tanda tangan sebelumnya tersimpan. Klik "Bersihkan" untuk membuat ulang.</span>
                            </div>
                        </template>
                    </div>

                    <input type="hidden" name="pimpinan_signature" x-ref="pimpinanSignatureInput">
                </div>

                <!-- Action Buttons -->
                <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                    <button type="button" @click="closeModal" class="btn-secondary py-2 px-5 text-xs font-bold rounded-xl">Batal</button>
                    <button type="submit" class="btn-primary py-2 px-6 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20 flex items-center gap-1.5">
                        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                        <span>Simpan Pengesahan</span>
                    </button>
                </div>
            </form>
        </div>
    </div>
</div>

<script>
function eventPageManager() {
    return {
        modalOpen: false,
        activeEventId: null,
        activeEventTitle: '',
        pimpinanName: '',
        pimpinanNip: '',
        pimpinanPosition: '',
        pimpinanDateText: '',
        existingSignature: '',
        isCanvasClean: true,
        pad: null,
        selectedSignatoryId: '',
        signatories: @js($signatories ?? []),

        // Delete Modal State
        deleteModalOpen: false,
        deleteEventId: null,
        deleteEventTitle: '',
        deleteEventUnit: '',
        deleteEventDate: '',
        deleteEventAttendees: 0,

        init() {
            this.$watch('modalOpen', (val) => {
                if (val) {
                    this.$nextTick(() => {
                        const canvas = this.$refs.pimpinanCanvas;
                        if (canvas && window.initSignaturePad) {
                            if (!this.pad) {
                                this.pad = window.initSignaturePad(canvas);
                                this.pad.addEventListener('beginStroke', () => {
                                    this.isCanvasClean = false;
                                });
                            } else {
                                this.pad.resize();
                                this.pad.clear();
                            }
                        }
                    });
                }
            });
        },

        openModal(data) {
            this.activeEventId = data.id;
            this.activeEventTitle = data.title;
            this.pimpinanName = data.name || '';
            this.pimpinanNip = data.nip || '';
            this.pimpinanPosition = data.position || '';
            this.pimpinanDateText = data.date_text || '';
            this.existingSignature = data.signature || '';
            this.selectedSignatoryId = '';
            this.isCanvasClean = true;
            this.modalOpen = true;
        },

        applySignatory(id) {
            if (!id) return;
            const picked = this.signatories.find(s => String(s.id) === String(id));
            if (!picked) return;
            this.pimpinanName = picked.name || '';
            this.pimpinanNip = picked.nip || '';
            this.pimpinanPosition = picked.position || '';
            if (picked.signature_data) {
                this.existingSignature = picked.signature_data;
                if (this.pad) this.pad.clear();
                this.isCanvasClean = true;
            }
        },

        closeModal() {
            this.modalOpen = false;
            if (this.pad) {
                this.pad.clear();
            }
        },

        clearPad() {
            if (this.pad) {
                this.pad.clear();
            }
            this.existingSignature = '';
            this.isCanvasClean = false;
        },

        submitForm(e) {
            const hasDrawn = this.pad && !this.pad.isEmpty();
            if (hasDrawn) {
                this.$refs.pimpinanSignatureInput.value = this.pad.toDataURL('image/png');
            } else if (this.existingSignature) {
                this.$refs.pimpinanSignatureInput.value = this.existingSignature;
            } else {
                e.preventDefault();
                alert('Mohon goreskan tanda tangan pimpinan pada kotak yang disediakan.');
                return false;
            }
        },

        // Delete methods
        openDeleteModal(event) {
            this.deleteEventId = event.id;
            this.deleteEventTitle = event.title;
            this.deleteEventUnit = event.work_unit || '-';
            this.deleteEventDate = event.date || '-';
            this.deleteEventAttendees = event.attendees_count || 0;
            this.deleteModalOpen = true;
        },

        closeDeleteModal() {
            this.deleteModalOpen = false;
        }
    };
}
</script>
@endsection
