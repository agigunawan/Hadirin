@extends('layouts.app')

@section('content')
<div class="space-y-3.5" x-data="{
    createModalOpen: false,
    editModalOpen: false,
    deleteModalOpen: false,
    editData: {
        id: '',
        name: '',
        capacity: 20
    },
    deleteData: {
        id: '',
        name: '',
        events_count: 0
    },
    openEditModal(room) {
        this.editData = {
            id: room.id,
            name: room.name,
            capacity: room.capacity
        };
        this.editModalOpen = true;
    },
    openDeleteModal(room) {
        this.deleteData = {
            id: room.id,
            name: room.name,
            events_count: room.events_count || 0
        };
        this.deleteModalOpen = true;
    }
}">
    <!-- Header -->
    <div class="flex flex-row items-center justify-between gap-3">
        <div>
            <div class="flex items-center gap-2">
                <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Master Data Ruangan
                </span>
            </div>
            <h1 class="text-xl font-black tracking-tight text-slate-900 mt-0.5">Tata Kelola Ruang Rapat</h1>
            <p class="text-xs text-slate-500 hidden sm:block">Daftar ruang rapat dinas dan kapasitas kursi di BBKK Tanjung Priok.</p>
        </div>

        <button type="button" 
                @click="createModalOpen = true" 
                class="btn-primary py-2 px-3.5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20 flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/>
            </svg>
            <span>Tambah Ruangan</span>
        </button>
    </div>

    <!-- Summary Metrics (1 Baris Ringkas & Efisien) -->
    <div class="grid grid-cols-3 gap-3">
        <!-- Total Ruangan -->
        <div class="bg-white rounded-xl p-3 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Ruangan</div>
                <div class="text-lg font-black text-slate-900 mt-0.5">{{ number_format($totalRooms) }}</div>
                <div class="text-[10px] text-slate-500">Ruangan terdata</div>
            </div>
            <div class="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
            </div>
        </div>

        <!-- Total Kapasitas -->
        <div class="bg-white rounded-xl p-3 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Kursi</div>
                <div class="text-lg font-black text-brand-600 mt-0.5">{{ number_format($totalCapacity) }}</div>
                <div class="text-[10px] text-slate-500">Kapasitas kursi</div>
            </div>
            <div class="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            </div>
        </div>

        <!-- Total Riwayat Agenda -->
        <div class="bg-white rounded-xl p-3 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Riwayat Agenda</div>
                <div class="text-lg font-black text-emerald-600 mt-0.5">{{ number_format($totalEvents) }}</div>
                <div class="text-[10px] text-slate-500">Kegiatan dinas</div>
            </div>
            <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
            </div>
        </div>
    </div>

    <!-- Rooms Table Card Terintegrasi Toolbar -->
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <!-- Integrated Toolbar -->
        <div class="p-3 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-slate-50/50">
            <div class="flex items-center gap-2 w-full sm:w-auto">
                <span class="text-xs font-extrabold text-slate-800">Daftar Ruangan</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-600 border border-slate-200 shadow-2xs">{{ $totalRooms }} Ruangan</span>
            </div>

            <form method="GET" action="{{ route('super-admin.rooms.index') }}" class="flex items-center gap-2 w-full sm:w-auto justify-end">
                <div class="relative w-full sm:w-64">
                    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    </div>
                    <input type="text" 
                           name="search" 
                           value="{{ $search }}" 
                           placeholder="Cari nama ruang rapat..." 
                           class="form-input text-xs py-1.5 pl-8 pr-3 rounded-xl w-full border-slate-200 bg-white">
                </div>
                <button type="submit" class="btn-primary py-1.5 px-3 text-xs font-bold rounded-xl whitespace-nowrap shrink-0">
                    Cari
                </button>
                @if($search)
                    <a href="{{ route('super-admin.rooms.index') }}" class="btn-secondary py-1.5 px-2.5 text-xs font-bold rounded-xl text-center whitespace-nowrap shrink-0">
                        Reset
                    </a>
                @endif
            </form>
        </div>

        <div class="overflow-x-auto w-full">
            <table class="w-full text-left text-xs min-w-[700px]">
                <thead>
                    <tr class="bg-slate-50/80 border-b border-slate-200 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th class="py-2.5 px-4">Nama Ruang Rapat</th>
                        <th class="py-2.5 px-4 text-center">Kapasitas Kursi</th>
                        <th class="py-2.5 px-4 text-center">Status Hari Ini</th>
                        <th class="py-2.5 px-4 text-center">Total Riwayat Agenda</th>
                        <th class="py-2.5 px-4 text-right">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($rooms as $room)
                        <tr class="hover:bg-slate-50/70 transition-colors">
                            <!-- Room Name -->
                            <td class="py-2.5 px-4">
                                <div class="flex items-center gap-3">
                                    <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-emerald-400 text-white shadow-brand-500/20 flex items-center justify-center shrink-0 shadow-xs">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <div class="font-bold text-slate-900 text-xs">
                                            {{ $room->name }}
                                        </div>
                                        <div class="text-[10px] text-slate-400">ID: {{ substr($room->id, 0, 8) }}...</div>
                                    </div>
                                </div>
                            </td>

                            <!-- Capacity -->
                            <td class="py-2.5 px-4 text-center">
                                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">
                                    <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                                    <span>{{ $room->capacity ?? '-' }} Kursi</span>
                                </span>
                            </td>

                            <!-- Today Status -->
                            <td class="py-2.5 px-4 text-center">
                                @if($room->today_events_count > 0)
                                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                        <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                        {{ $room->today_events_count }} Agenda
                                    </span>
                                @else
                                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-50 text-slate-600 border border-slate-200">
                                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                        Tersedia
                                    </span>
                                @endif
                            </td>

                            <!-- Events Count -->
                            <td class="py-2.5 px-4 text-center">
                                <span class="font-bold text-slate-800 text-xs">{{ $room->events_count }}</span>
                                <span class="text-[10px] text-slate-400">agenda</span>
                            </td>

                            <!-- Actions -->
                            <td class="py-2.5 px-4 text-right whitespace-nowrap">
                                <div class="flex items-center justify-end gap-1">
                                    <!-- Edit Button -->
                                    <button type="button" 
                                            @click="openEditModal(@js($room))" 
                                            title="Edit Ruang Rapat"
                                            class="p-1.5 rounded-lg text-slate-600 hover:text-brand-600 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 transition-colors">
                                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                    </button>

                                    <!-- Delete Button -->
                                    <button type="button" 
                                            @click="openDeleteModal(@js($room))" 
                                            title="Hapus Ruang Rapat"
                                            class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors">
                                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="5" class="py-10 px-4 text-center">
                                <div class="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
                                    <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                                    </svg>
                                </div>
                                <h3 class="text-sm font-bold text-slate-800">Tidak ada data ruang rapat ditemukan</h3>
                                <p class="text-xs text-slate-400 max-w-sm mx-auto mt-1">Coba sesuaikan kata kunci pencarian atau tambahkan ruang rapat baru.</p>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        @if($rooms->hasPages())
            <div class="p-4 border-t border-slate-100 bg-slate-50/50">
                {{ $rooms->links() }}
            </div>
        @endif
    </div>

    <!-- Modal Tambah Ruang Rapat -->
    <div x-show="createModalOpen" 
         x-cloak 
         @keydown.escape.window="createModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="createModalOpen = false"
             x-transition:enter="transition ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="transition ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95">
            
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                    </div>
                    <div>
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Tambah Ruang Rapat Baru</h2>
                        <p class="text-xs text-slate-500">Daftarkan ruang rapat dinas ke sistem</p>
                    </div>
                </div>
                <button type="button" @click="createModalOpen = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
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
                           placeholder="Contoh: Ruang Rapat Kartini (Lantai 2)" 
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                    <p class="text-[10px] text-slate-400 mt-1">Sertakan informasi lantai atau gedung jika diperlukan.</p>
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
                    <p class="text-[10px] text-slate-400 mt-1">Jumlah kursi fisik yang tersedia dalam ruangan.</p>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="createModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                        Batal
                    </button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Simpan Ruangan
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal Edit Ruang Rapat -->
    <div x-show="editModalOpen" 
         x-cloak 
         @keydown.escape.window="editModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="editModalOpen = false"
             x-transition:enter="transition ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="transition ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95">
            
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                    </div>
                    <div>
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Perbarui Ruang Rapat</h2>
                        <p class="text-xs text-slate-500">Ubah nama atau kapasitas kursi ruangan</p>
                    </div>
                </div>
                <button type="button" @click="editModalOpen = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" :action="'{{ url('super-admin/rooms') }}/' + editData.id" class="space-y-4 pt-4">
                @csrf
                @method('PUT')

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Ruang Rapat <span class="text-rose-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           required 
                           maxlength="100" 
                           x-model="editData.name"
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
                               x-model="editData.capacity"
                               class="form-input text-xs py-2.5 rounded-xl w-full pr-14">
                        <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs text-slate-400 font-semibold">
                            Kursi
                        </div>
                    </div>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="editModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                        Batal
                    </button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Perbarui Data
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal Hapus Ruang Rapat -->
    <div x-show="deleteModalOpen" 
         x-cloak 
         @keydown.escape.window="deleteModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="deleteModalOpen = false"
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
                    <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Hapus Ruang Rapat?</h2>
                    <p class="text-xs text-slate-500">Konfirmasi penghapusan data master ruangan</p>
                </div>
            </div>

            <div class="py-4 space-y-3">
                <p class="text-xs text-slate-600 leading-relaxed">
                    Apakah Anda yakin ingin menghapus ruangan <strong class="text-slate-900 font-bold" x-text="deleteData.name"></strong>?
                </p>

                <template x-if="deleteData.events_count > 0">
                    <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                        <div class="font-bold flex items-center gap-1.5 text-amber-800">
                            <svg class="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                            <span>Peringatan Proteksi Data:</span>
                        </div>
                        <p class="text-[11px] text-amber-700 leading-normal">
                            Ruangan ini telah memiliki <strong x-text="deleteData.events_count"></strong> riwayat agenda kegiatan. Sistem akan menolak penghapusan permanen guna melindungi arsip kehadiran & berkas SPJ. Disarankan untuk menonaktifkan status ruangan saja.
                        </p>
                    </div>
                </template>

                <template x-if="deleteData.events_count === 0">
                    <p class="text-[11px] text-slate-400">
                        Ruangan ini belum memiliki riwayat agenda kegiatan dan aman untuk dihapus secara permanen.
                    </p>
                </template>
            </div>

            <form method="POST" :action="'{{ url('super-admin/rooms') }}/' + deleteData.id" class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                @csrf
                @method('DELETE')
                <button type="button" @click="deleteModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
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
