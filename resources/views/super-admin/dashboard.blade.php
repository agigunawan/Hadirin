@extends('layouts.app')

@section('content')
<div class="space-y-8" x-data="{
    roomModalOpen: false,
    selectedRoom: null,
    roomsData: @js($roomsData),
    createRoomModalOpen: false,
    editRoomModalOpen: false,
    deleteRoomModalOpen: false,
    roomFormData: {
        id: '',
        name: '',
        capacity: 30,
        is_active: true
    },
    deleteRoomData: {
        id: '',
        name: '',
        events_count: 0
    },
    openRoom(id) {
        this.selectedRoom = this.roomsData.find(r => r.id === id) || null;
        this.roomModalOpen = true;
    },
    openEditFromDetail() {
        if (!this.selectedRoom) return;
        this.roomFormData = {
            id: this.selectedRoom.id,
            name: this.selectedRoom.name,
            capacity: this.selectedRoom.capacity === '-' ? 30 : this.selectedRoom.capacity,
            is_active: Boolean(this.selectedRoom.is_active)
        };
        this.roomModalOpen = false;
        this.editRoomModalOpen = true;
    },
    openDeleteFromDetail() {
        if (!this.selectedRoom) return;
        this.deleteRoomData = {
            id: this.selectedRoom.id,
            name: this.selectedRoom.name,
            events_count: (this.selectedRoom.events && this.selectedRoom.events.length) || 0
        };
        this.roomModalOpen = false;
        this.deleteRoomModalOpen = true;
    }
}">
    <!-- Top Greeting Banner -->
    <div class="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 md:p-8 text-white shadow-xl border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div class="space-y-2 relative z-10">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                Dasbor Super Admin
            </div>
            <h1 class="text-2xl md:text-3xl font-black tracking-tight text-white">
                Selamat Datang, {{ auth()->user()->name }}
            </h1>
            <p class="text-xs md:text-sm text-slate-300 max-w-xl">
                Sistem Pengelolaan Presensi Digital & Monitoring Ruang Rapat Balai Besar Kekarantinaan Kesehatan Tanjung Priok.
            </p>
        </div>

        <div class="flex items-center gap-3 relative z-10">
            <a href="{{ route('super-admin.events.index') }}" class="btn-primary py-3 px-5 text-xs font-bold rounded-xl shadow-lg shadow-brand-500/30">
                Verifikasi Agenda ({{ $pendingEventsCount }})
            </a>
            <a href="{{ route('super-admin.audit-logs.index') }}" class="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors border border-white/10">
                Lihat Log Audit
            </a>
        </div>
    </div>

    <!-- Metric Cards Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <!-- Metric 1: Total Agenda -->
        <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
                <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Total Agenda</div>
                <div class="text-3xl font-black text-slate-900 mt-1">{{ number_format($totalEvents) }}</div>
                <div class="text-[11px] text-slate-500 mt-1">{{ $approvedEventsCount }} Disetujui</div>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
            </div>
        </div>

        <!-- Metric 2: Menunggu Verifikasi -->
        <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
                <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Antrean Verifikasi</div>
                <div class="text-3xl font-black {{ $pendingEventsCount > 0 ? 'text-amber-600' : 'text-slate-900' }} mt-1">
                    {{ number_format($pendingEventsCount) }}
                </div>
                <div class="text-[11px] {{ $pendingEventsCount > 0 ? 'text-amber-600 font-semibold' : 'text-slate-500' }} mt-1">
                    {{ $pendingEventsCount > 0 ? 'Memerlukan Persetujuan' : 'Semua Bersih' }}
                </div>
            </div>
            <div class="w-12 h-12 rounded-2xl {{ $pendingEventsCount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700' }} flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
        </div>

        <!-- Metric 3: Total Kehadiran -->
        <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
                <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Total Kehadiran</div>
                <div class="text-3xl font-black text-brand-700 mt-1">{{ number_format($totalAttendees) }}</div>
                <div class="text-[11px] text-slate-500 mt-1">Presensi Terverifikasi</div>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            </div>
        </div>

        <!-- Metric 4: Indeks IKM -->
        <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
                <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Kepuasan IKM</div>
                <div class="text-3xl font-black text-emerald-600 mt-1">{{ $ikmPercentage }}%</div>
                <div class="text-[11px] text-slate-500 mt-1">{{ $totalEvaluations }} Responden Survei</div>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
        </div>
    </div>

    <!-- Main Grid: Rooms & Recent Events -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Recent Events Table (8 Cols) -->
        <div class="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div class="flex items-center justify-between mb-6">
                <div>
                    <h3 class="text-base font-extrabold text-slate-900 tracking-tight">Agenda Terkini</h3>
                    <p class="text-xs text-slate-500">Daftar kegiatan rapat yang terdaftar di sistem</p>
                </div>
                <a href="{{ route('super-admin.events.index') }}" class="text-xs font-bold text-brand-700 hover:text-brand-800">
                    Lihat Semua &rarr;
                </a>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs">
                    <thead>
                        <tr class="border-b border-slate-200 text-slate-400 uppercase tracking-wider text-[10px]">
                            <th class="py-3 px-3">Kegiatan</th>
                            <th class="py-3 px-3">Ruangan</th>
                            <th class="py-3 px-3">Tanggal & Waktu</th>
                            <th class="py-3 px-3">Status</th>
                            <th class="py-3 px-3 text-right">Peserta</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @forelse($recentEvents as $event)
                            <tr class="hover:bg-slate-50/80 transition-colors">
                                <td class="py-3 px-3">
                                    <div class="font-bold text-slate-900 max-w-xs truncate">{{ $event->title }}</div>
                                    <div class="text-[10px] text-slate-500">{{ $event->work_unit }}</div>
                                </td>
                                <td class="py-3 px-3 font-medium text-slate-700">
                                    {{ $event->room->name }}
                                </td>
                                <td class="py-3 px-3">
                                    <div>{{ $event->event_date->translatedFormat('d M Y') }}</div>
                                    <div class="text-[10px] text-slate-400 font-mono">{{ $event->formatted_time }}</div>
                                </td>
                                <td class="py-3 px-3">
                                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border {{ $event->status->badgeClass() }}">
                                        {{ $event->status->label() }}
                                    </span>
                                </td>
                                <td class="py-3 px-3 text-right font-bold text-slate-800">
                                    {{ $event->attendees_count }} Orang
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="5" class="py-8 text-center text-slate-400 text-xs">
                                    Belum ada agenda rapat yang terdaftar di sistem.
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Room Availability Today (4 Cols) -->
        <div class="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div class="flex items-start justify-between gap-2">
                <div>
                    <h3 class="text-base font-extrabold text-slate-900 tracking-tight">Ketersediaan Ruang Rapat</h3>
                    <p class="text-xs text-slate-500">Status penggunaan ruang rapat dinas hari ini</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <span class="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        {{ Carbon\Carbon::today()->translatedFormat('d M') }}
                    </span>
                    <button type="button"
                            @click="createRoomModalOpen = true"
                            title="Tambah Ruang Rapat Baru"
                            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 transition-colors shadow-2xs cursor-pointer">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                        <span>Tambah</span>
                    </button>
                    <a href="{{ route('super-admin.rooms.index') }}" 
                       title="Kelola Ruang Rapat Selengkapnya"
                       class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors">
                        <span>Kelola</span>
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
                    </a>
                </div>
            </div>

            <div class="space-y-2.5 pt-1">
                @foreach($rooms as $room)
                    <div role="button"
                         tabindex="0"
                         @click="openRoom('{{ $room->id }}')"
                         @keydown.enter="openRoom('{{ $room->id }}')"
                         title="Klik untuk melihat rincian agenda"
                         class="p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-brand-400 hover:shadow-md transition-all duration-200 flex items-center justify-between cursor-pointer group active:scale-[0.99] select-none">
                        <div class="pr-2">
                            <div class="text-xs font-bold text-slate-800 group-hover:text-brand-600 transition-colors flex items-center gap-1.5">
                                <span>{{ $room->name }}</span>
                                <svg class="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/>
                                </svg>
                            </div>
                            <div class="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                                <span>Kapasitas: {{ $room->capacity ?? '-' }} Kursi</span>
                                <span class="text-slate-300">•</span>
                                <span class="text-slate-400 group-hover:text-brand-600 font-medium transition-colors">Lihat agenda &rarr;</span>
                            </div>
                        </div>
                        <div class="shrink-0">
                            @if($room->events_count > 0)
                                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 group-hover:bg-amber-100 group-hover:border-amber-300 transition-colors shadow-2xs">
                                    <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                    {{ $room->events_count }} Agenda
                                </span>
                            @else
                                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 group-hover:bg-emerald-100 group-hover:border-emerald-300 transition-colors shadow-2xs">
                                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                    Tersedia
                                </span>
                            @endif
                        </div>
                    </div>
                @endforeach
            </div>

            <div class="pt-1 flex items-center justify-center gap-1 text-[11px] text-slate-400 font-medium">
                <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <span>Klik salah satu ruangan untuk melihat detail agenda</span>
            </div>
        </div>
    </div>

    <!-- Modal Detail Agenda Ruang Rapat -->
    <div x-show="roomModalOpen" 
         x-cloak 
         @keydown.escape.window="roomModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-2xl w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
             @click.away="roomModalOpen = false"
             x-transition:enter="transition ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="transition ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95">

            <!-- Modal Header -->
            <div class="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div class="flex items-center gap-3.5">
                    <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-emerald-400 text-white flex items-center justify-center shadow-lg shadow-brand-500/20 shrink-0">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <div>
                        <div class="flex items-center gap-2">
                            <h2 class="text-lg md:text-xl font-extrabold text-slate-900 tracking-tight" x-text="selectedRoom ? selectedRoom.name : 'Detail Ruangan'"></h2>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                            <span class="inline-flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                                <svg class="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                                <span x-text="'Kapasitas: ' + (selectedRoom?.capacity || '-') + ' Kursi'"></span>
                            </span>
                            <span class="text-slate-300">•</span>
                            <span class="text-slate-600 text-[11px] font-medium">{{ Carbon\Carbon::today()->translatedFormat('l, d F Y') }}</span>
                        </div>
                    </div>
                </div>

                <button type="button" 
                        @click="roomModalOpen = false" 
                        class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <!-- Modal Body (Scrollable) -->
            <div class="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                <!-- Case: There are agendas -->
                <template x-if="selectedRoom && selectedRoom.events && selectedRoom.events.length > 0">
                    <div class="space-y-3">
                        <div class="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 flex items-center justify-between text-xs text-amber-900">
                            <div class="flex items-center gap-2">
                                <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                                <span class="font-bold">
                                    Terjadwal <span x-text="selectedRoom.events.length"></span> Agenda Rapat Hari Ini
                                </span>
                            </div>
                            <span class="text-[11px] font-medium text-amber-700">Urut berdasarkan jam</span>
                        </div>

                        <!-- Agenda Items -->
                        <div class="space-y-3">
                            <template x-for="(event, idx) in selectedRoom.events" :key="event.id">
                                <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/40 hover:bg-white hover:border-brand-300 hover:shadow-sm transition-all space-y-3 relative overflow-hidden group">
                                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <!-- Time pill -->
                                        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900 text-white text-xs font-mono font-bold tracking-tight shadow-2xs">
                                            <svg class="w-3.5 h-3.5 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                                            <span x-text="event.formatted_time"></span>
                                        </div>

                                        <!-- Status Badge -->
                                        <div>
                                            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                                                  :class="event.status_badge_class">
                                                <span class="w-1.5 h-1.5 rounded-full" :class="{
                                                    'bg-emerald-500': event.status === 'APPROVED',
                                                    'bg-amber-500': event.status === 'PENDING',
                                                    'bg-rose-500': event.status === 'REJECTED',
                                                    'bg-slate-500': event.status === 'CLOSED'
                                                }"></span>
                                                <span x-text="event.status_label"></span>
                                            </span>
                                        </div>
                                    </div>

                                    <!-- Agenda Title -->
                                    <div>
                                        <h4 class="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors leading-snug" x-text="event.title"></h4>
                                    </div>

                                    <!-- Event Details -->
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                                        <div class="flex items-center gap-2">
                                            <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                                            <span class="truncate font-medium text-slate-700" x-text="event.work_unit"></span>
                                        </div>
                                        <div class="flex items-center gap-2">
                                            <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                                            <span class="font-bold text-slate-800" x-text="event.attendees_count + ' Peserta Terdaftar'"></span>
                                        </div>
                                    </div>

                                    <!-- Action Buttons -->
                                    <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                                        <template x-if="event.is_approved">
                                            <a :href="event.monitor_url" 
                                               class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 transition-colors shadow-xs">
                                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
                                                <span>Buka Monitor Presensi</span>
                                            </a>
                                        </template>
                                        <template x-if="event.is_pending">
                                            <a href="{{ route('super-admin.events.index') }}" 
                                               class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 transition-colors">
                                                <svg class="w-3.5 h-3.5 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                                                <span>Verifikasi Agenda</span>
                                            </a>
                                        </template>
                                    </div>
                                </div>
                            </template>
                        </div>
                    </div>
                </template>

                <!-- Case: Room is available (0 events) -->
                <template x-if="selectedRoom && (!selectedRoom.events || selectedRoom.events.length === 0)">
                    <div class="py-10 px-4 text-center space-y-3">
                        <div class="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center shadow-xs">
                            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                            </svg>
                        </div>
                        <div>
                            <h4 class="text-base font-extrabold text-slate-800">Ruangan Tersedia Hari Ini</h4>
                            <p class="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                                Tidak ada agenda kegiatan rapat yang dijadwalkan di ruangan ini untuk hari ini. Ruangan bebas dan siap digunakan.
                            </p>
                        </div>
                        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 bg-emerald-100/70 border border-emerald-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Status: Siap Digunakan
                        </div>
                    </div>
                </template>
            </div>

            <!-- Modal Footer -->
            <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-2">
                    <button type="button" 
                            @click="openEditFromDetail()" 
                            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer">
                        <svg class="w-3.5 h-3.5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                        <span>Edit Ruangan</span>
                    </button>
                    <button type="button" 
                            @click="openDeleteFromDetail()" 
                            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer">
                        <svg class="w-3.5 h-3.5 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        <span>Hapus</span>
                    </button>
                </div>
                <div class="flex items-center gap-2">
                    <a href="{{ route('super-admin.rooms.index') }}" class="text-xs font-bold text-brand-700 hover:text-brand-800 flex items-center gap-1">
                        <span>Kelola Semua Ruang</span>
                        <span>&rarr;</span>
                    </a>
                    <button type="button" @click="roomModalOpen = false" class="btn-secondary py-1.5 px-4 text-xs font-bold rounded-xl cursor-pointer">
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Quick Modal Tambah Ruang Rapat (From Dashboard) -->
    <div x-show="createRoomModalOpen" 
         x-cloak 
         @keydown.escape.window="createRoomModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="createRoomModalOpen = false">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                    </div>
                    <div>
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Tambah Ruang Rapat</h2>
                        <p class="text-xs text-slate-500">Daftarkan ruang rapat dinas baru</p>
                    </div>
                </div>
                <button type="button" @click="createRoomModalOpen = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" action="{{ route('super-admin.rooms.store') }}" class="space-y-4 pt-4">
                @csrf
                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Ruang Rapat <span class="text-rose-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           required 
                           maxlength="100" 
                           placeholder="Contoh: Ruang Rapat Cendrawasih" 
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Kapasitas Kursi Peserta <span class="text-rose-500">*</span></label>
                    <div class="relative">
                        <input type="number" 
                               name="capacity" 
                               required 
                               min="1" 
                               max="1000" 
                               value="30"
                               class="form-input text-xs py-2.5 rounded-xl w-full pr-14">
                        <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs text-slate-400 font-semibold">
                            Kursi
                        </div>
                    </div>
                </div>

                <div class="pt-2">
                    <label class="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <input type="checkbox" name="is_active" value="1" checked class="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500">
                        <div>
                            <div class="text-xs font-bold text-slate-800">Status Aktif & Siap Operasional</div>
                            <div class="text-[10px] text-slate-500">Ruangan dapat langsung dipilih oleh tim kerja.</div>
                        </div>
                    </label>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="createRoomModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                        Batal
                    </button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Simpan Ruangan
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Quick Modal Edit Ruang Rapat (From Dashboard) -->
    <div x-show="editRoomModalOpen" 
         x-cloak 
         @keydown.escape.window="editRoomModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="editRoomModalOpen = false">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                    </div>
                    <div>
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Edit Ruang Rapat</h2>
                        <p class="text-xs text-slate-500">Perbarui informasi ruang rapat</p>
                    </div>
                </div>
                <button type="button" @click="editRoomModalOpen = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" :action="'{{ url('super-admin/rooms') }}/' + roomFormData.id" class="space-y-4 pt-4">
                @csrf
                @method('PUT')

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Ruang Rapat <span class="text-rose-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           required 
                           maxlength="100" 
                           x-model="roomFormData.name"
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Kapasitas Kursi Peserta <span class="text-rose-500">*</span></label>
                    <div class="relative">
                        <input type="number" 
                               name="capacity" 
                               required 
                               min="1" 
                               max="1000" 
                               x-model="roomFormData.capacity"
                               class="form-input text-xs py-2.5 rounded-xl w-full pr-14">
                        <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs text-slate-400 font-semibold">
                            Kursi
                        </div>
                    </div>
                </div>

                <div class="pt-2">
                    <label class="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <input type="checkbox" name="is_active" value="1" :checked="roomFormData.is_active" class="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500">
                        <div>
                            <div class="text-xs font-bold text-slate-800">Status Aktif & Siap Operasional</div>
                            <div class="text-[10px] text-slate-500">Hilangkan centang untuk menutup ruangan ini.</div>
                        </div>
                    </label>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="editRoomModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                        Batal
                    </button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Perbarui Ruangan
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Quick Modal Hapus Ruang Rapat (From Dashboard) -->
    <div x-show="deleteRoomModalOpen" 
         x-cloak 
         @keydown.escape.window="deleteRoomModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="deleteRoomModalOpen = false">
            <div class="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                <div class="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <div>
                    <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Hapus Ruang Rapat?</h2>
                    <p class="text-xs text-slate-500">Konfirmasi penghapusan data ruangan</p>
                </div>
            </div>

            <div class="py-4 space-y-3">
                <p class="text-xs text-slate-600 leading-relaxed">
                    Apakah Anda yakin ingin menghapus ruangan <strong class="text-slate-900 font-bold" x-text="deleteRoomData.name"></strong>?
                </p>

                <template x-if="deleteRoomData.events_count > 0">
                    <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                        <div class="font-bold flex items-center gap-1.5 text-amber-800">
                            <svg class="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                            <span>Peringatan Proteksi Data:</span>
                        </div>
                        <p class="text-[11px] text-amber-700 leading-normal">
                            Ruangan ini telah memiliki riwayat agenda kegiatan. Sistem akan menolak penghapusan permanen guna melindungi arsip SPJ. Anda dapat menonaktifkan ruangan ini di menu Ruang Rapat.
                        </p>
                    </div>
                </template>
            </div>

            <form method="POST" :action="'{{ url('super-admin/rooms') }}/' + deleteRoomData.id" class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                @csrf
                @method('DELETE')
                <button type="button" @click="deleteRoomModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                    Batal
                </button>
                <button type="submit" class="py-2.5 px-5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-colors">
                    Ya, Hapus Ruangan
                </button>
            </form>
        </div>
    </div>
</div>
@endsection
