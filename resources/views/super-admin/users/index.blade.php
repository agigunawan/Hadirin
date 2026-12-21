@extends('layouts.app')

@section('content')
<div class="space-y-6" x-data="{
    createModalOpen: false,
    editModalOpen: false,
    deleteModalOpen: false,
    editData: {
        id: '',
        name: '',
        username: '',
        email: '',
        work_unit: ''
    },
    deleteData: {
        id: '',
        name: '',
        username: '',
        events_count: 0
    },
    openEditModal(user) {
        this.editData = {
            id: user.id,
            name: user.name,
            username: user.username,
            email: user.email || '',
            work_unit: user.work_unit || ''
        };
        this.editModalOpen = true;
    },
    openDeleteModal(user) {
        this.deleteData = {
            id: user.id,
            name: user.name,
            username: user.username,
            events_count: user.events_count || 0
        };
        this.deleteModalOpen = true;
    }
}">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
            <div class="flex items-center gap-2">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Master Akun Pengguna
                </span>
            </div>
            <h1 class="text-2xl font-black tracking-tight text-slate-900 mt-1">Tata Kelola Akun Admin Tim Kerja</h1>
            <p class="text-xs text-slate-500 mt-0.5">Kelola akun login, kredensial, dan penugasan seksi kerja bagi Admin Tim Kerja di BBKK Tanjung Priok.</p>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto">
            <button type="button" 
                    @click="createModalOpen = true" 
                    class="btn-primary w-full sm:w-auto py-2.5 px-4 text-xs font-bold rounded-xl shadow-lg shadow-brand-500/20 flex items-center justify-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
                </svg>
                <span>Tambah Akun Baru</span>
            </button>
        </div>
    </div>

    <!-- Metrik Statistik -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Total Akun -->
        <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Akun Tim Kerja</div>
                <div class="text-2xl font-black text-slate-900 mt-1">{{ number_format($totalUsers) }}</div>
                <div class="text-[10px] text-slate-500 mt-0.5">Pengguna aktif</div>
            </div>
            <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
            </div>
        </div>

        <!-- Seksi / Unit Kerja -->
        <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Seksi / Unit Kerja</div>
                <div class="text-2xl font-black text-emerald-600 mt-1">{{ number_format($distinctUnits->count()) }}</div>
                <div class="text-[10px] text-emerald-600 font-medium mt-0.5">Unit terdaftar</div>
            </div>
            <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
            </div>
        </div>

        <!-- Total Agenda Dibuat -->
        <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Agenda</div>
                <div class="text-2xl font-black text-brand-600 mt-1">{{ number_format($totalEventsByTimKerja) }}</div>
                <div class="text-[10px] text-slate-500 mt-0.5">Kegiatan diselenggarakan</div>
            </div>
            <div class="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
            </div>
        </div>

        <!-- Hak Akses Role -->
        <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Hak Akses Role</div>
                <div class="text-base font-black text-slate-900 mt-1 truncate">Admin Tim Kerja</div>
                <div class="text-[10px] text-slate-500 mt-0.5">Kelola agenda dinas</div>
            </div>
            <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
            </div>
        </div>
    </div>

    <!-- Filter & Pencarian -->
    <div class="bg-white rounded-2xl md:rounded-3xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <form method="GET" action="{{ route('super-admin.users.index') }}" class="flex-1 w-full flex flex-col sm:flex-row items-center gap-2">
            <div class="relative flex-1 w-full">
                <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                </div>
                <input type="text" 
                       name="search" 
                       value="{{ $search }}" 
                       placeholder="Cari nama, username, email, atau unit kerja..." 
                       class="form-input text-xs py-2.5 pl-10 pr-4 rounded-xl w-full border-slate-200">
            </div>

            <!-- Dropdown Filter Unit Kerja -->
            <div class="w-full sm:w-60">
                <select name="work_unit" class="form-input text-xs py-2.5 px-3 rounded-xl w-full border-slate-200" onchange="this.form.submit()">
                    <option value="">Semua Seksi / Unit Kerja</option>
                    @foreach($distinctUnits as $unit)
                        <option value="{{ $unit }}" {{ $workUnitFilter === $unit ? 'selected' : '' }}>{{ $unit }}</option>
                    @endforeach
                </select>
            </div>

            <div class="flex items-center gap-2 w-full sm:w-auto">
                <button type="submit" class="btn-primary py-2.5 px-4 text-xs font-bold rounded-xl w-full sm:w-auto">
                    Cari
                </button>
                @if($search || $workUnitFilter)
                    <a href="{{ route('super-admin.users.index') }}" class="btn-secondary py-2.5 px-3 text-xs font-bold rounded-xl text-center">
                        Reset
                    </a>
                @endif
            </div>
        </form>
    </div>

    <!-- Tabel Daftar Pengguna -->
    <div class="bg-white rounded-2xl md:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-600">
                <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                        <th scope="col" class="py-3.5 px-4 sm:px-6">Pengguna & Akun</th>
                        <th scope="col" class="py-3.5 px-4 sm:px-6">Seksi / Unit Kerja</th>
                        <th scope="col" class="py-3.5 px-4 sm:px-6">Email / Kontak</th>
                        <th scope="col" class="py-3.5 px-4 sm:px-6 text-center">Agenda Dibuat</th>
                        <th scope="col" class="py-3.5 px-4 sm:px-6">Terdaftar Sejak</th>
                        <th scope="col" class="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($users as $user)
                        <tr class="hover:bg-slate-50/70 transition-colors">
                            <td class="py-3.5 px-4 sm:px-6">
                                <div class="flex items-center gap-3">
                                    <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-emerald-400 text-white font-extrabold flex items-center justify-center text-xs shrink-0 shadow-xs">
                                        {{ strtoupper(substr($user->name, 0, 2)) }}
                                    </div>
                                    <div>
                                        <div class="font-extrabold text-slate-900 text-sm">{{ $user->name }}</div>
                                        <div class="text-[11px] font-mono text-slate-500 font-medium">{{ '@' . $user->username }}</div>
                                    </div>
                                </div>
                            </td>
                            <td class="py-3.5 px-4 sm:px-6">
                                <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                                    {{ $user->work_unit ?: 'Umum / Staf' }}
                                </span>
                            </td>
                            <td class="py-3.5 px-4 sm:px-6">
                                @if($user->email)
                                    <div class="text-xs text-slate-700 font-medium">{{ $user->email }}</div>
                                @else
                                    <span class="text-slate-400 italic text-[11px]">Belum diatur</span>
                                @endif
                            </td>
                            <td class="py-3.5 px-4 sm:px-6 text-center">
                                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold {{ $user->events_count > 0 ? 'bg-slate-100 text-slate-800' : 'bg-slate-50 text-slate-400' }}">
                                    <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                    {{ $user->events_count }} Agenda
                                </span>
                            </td>
                            <td class="py-3.5 px-4 sm:px-6 text-slate-500 text-[11px]">
                                {{ $user->created_at ? $user->created_at->format('d M Y, H:i') : '-' }}
                            </td>
                            <td class="py-3.5 px-4 sm:px-6 text-right">
                                <div class="flex items-center justify-end gap-1.5">
                                    <!-- Tombol Edit -->
                                    <button type="button" 
                                            @click="openEditModal({{ json_encode($user) }})" 
                                            class="p-2 rounded-xl text-slate-600 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                                            title="Perbarui Data Akun">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                    </button>

                                    <!-- Tombol Hapus -->
                                    <button type="button" 
                                            @click="openDeleteModal({{ json_encode($user) }})" 
                                            class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                            title="Hapus Akun">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="py-12 text-center">
                                <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
                                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                                </div>
                                <h3 class="text-sm font-bold text-slate-800">Tidak ada akun Admin Tim Kerja ditemukan</h3>
                                <p class="text-xs text-slate-500 mt-1">Coba sesuaikan kata kunci pencarian atau tambahkan akun tim kerja baru.</p>
                                <div class="mt-4">
                                    <button type="button" @click="createModalOpen = true" class="btn-primary py-2 px-3 text-xs font-bold rounded-xl inline-flex items-center gap-1.5">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                                        <span>Tambah Akun Pertama</span>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        @if($users->hasPages())
            <div class="p-4 border-t border-slate-100">
                {{ $users->links() }}
            </div>
        @endif
    </div>

    <!-- Modal Tambah Akun Tim Kerja (Create) -->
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
        <div class="bg-white rounded-3xl max-w-lg w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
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
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
                    </div>
                    <div>
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Tambah Akun Admin Tim Kerja</h2>
                        <p class="text-xs text-slate-500">Buat akun login baru untuk penanggung jawab kegiatan</p>
                    </div>
                </div>
                <button type="button" @click="createModalOpen = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" action="{{ route('super-admin.users.store') }}" class="space-y-4 pt-4">
                @csrf

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Penanggung Jawab <span class="text-rose-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           required 
                           maxlength="100" 
                           placeholder="Contoh: dr. Ahmad Fauzi / Tim Kerja Kesprev" 
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Username Login <span class="text-rose-500">*</span></label>
                        <input type="text" 
                               name="username" 
                               required 
                               maxlength="50" 
                               placeholder="Contoh: adm_kesprev" 
                               class="form-input text-xs py-2.5 rounded-xl w-full font-mono">
                        <p class="text-[10px] text-slate-400 mt-1">Huruf, angka, strip, garis bawah.</p>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Seksi / Tim Kerja <span class="text-rose-500">*</span></label>
                        <input type="text" 
                               name="work_unit" 
                               required 
                               maxlength="100" 
                               placeholder="Contoh: Seksi Pengendalian Karantina" 
                               class="form-input text-xs py-2.5 rounded-xl w-full">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Alamat Email <span class="text-slate-400 font-normal">(Opsional)</span></label>
                    <input type="email" 
                           name="email" 
                           maxlength="150" 
                           placeholder="nama@bbkkpriok.go.id" 
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Password Login <span class="text-rose-500">*</span></label>
                        <input type="password" 
                               name="password" 
                               required 
                               minlength="8" 
                               placeholder="Minimal 8 karakter" 
                               class="form-input text-xs py-2.5 rounded-xl w-full">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Konfirmasi Password <span class="text-rose-500">*</span></label>
                        <input type="password" 
                               name="password_confirmation" 
                               required 
                               minlength="8" 
                               placeholder="Ulangi password" 
                               class="form-input text-xs py-2.5 rounded-xl w-full">
                    </div>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="createModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                        Batal
                    </button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Buat Akun Tim Kerja
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal Edit Akun Tim Kerja (Update) -->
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
        <div class="bg-white rounded-3xl max-w-lg w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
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
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Perbarui Akun Tim Kerja</h2>
                        <p class="text-xs text-slate-500">Ubah informasi nama, username, unit, atau reset password</p>
                    </div>
                </div>
                <button type="button" @click="editModalOpen = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" :action="'{{ url('super-admin/users') }}/' + editData.id" class="space-y-4 pt-4">
                @csrf
                @method('PUT')

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Penanggung Jawab <span class="text-rose-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           required 
                           maxlength="100" 
                           x-model="editData.name"
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Username Login <span class="text-rose-500">*</span></label>
                        <input type="text" 
                               name="username" 
                               required 
                               maxlength="50" 
                               x-model="editData.username"
                               class="form-input text-xs py-2.5 rounded-xl w-full font-mono">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Seksi / Tim Kerja <span class="text-rose-500">*</span></label>
                        <input type="text" 
                               name="work_unit" 
                               required 
                               maxlength="100" 
                               x-model="editData.work_unit"
                               class="form-input text-xs py-2.5 rounded-xl w-full">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Alamat Email <span class="text-slate-400 font-normal">(Opsional)</span></label>
                    <input type="email" 
                           name="email" 
                           maxlength="150" 
                           x-model="editData.email"
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <!-- Bagian Reset Password (Opsional) -->
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div class="flex items-center gap-2">
                        <div class="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                        </div>
                        <span class="text-xs font-bold text-slate-800">Ganti Password Akun (Opsional)</span>
                    </div>
                    <p class="text-[11px] text-slate-500 leading-relaxed">
                        Kosongkan bagian ini jika tidak ingin mengubah password akun. Jika diisi password baru, password lama otomatis tidak dapat digunakan lagi.
                    </p>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-1">Password Baru</label>
                            <input type="password" 
                                   name="password" 
                                   minlength="8" 
                                   placeholder="Minimal 8 karakter" 
                                   class="form-input text-xs py-2 rounded-xl w-full bg-white">
                        </div>

                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-1">Konfirmasi Password Baru</label>
                            <input type="password" 
                                   name="password_confirmation" 
                                   minlength="8" 
                                   placeholder="Ulangi password baru" 
                                   class="form-input text-xs py-2 rounded-xl w-full bg-white">
                        </div>
                    </div>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="editModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                        Batal
                    </button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Simpan Perubahan
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal Hapus Akun Tim Kerja (Delete) -->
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
            
            <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </div>

            <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Hapus Akun Admin Tim Kerja?</h2>
            
            <!-- Peringatan jika akun memiliki agenda kegiatan -->
            <template x-if="deleteData.events_count > 0">
                <div class="mt-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    <div class="font-bold mb-1 flex items-center gap-1.5">
                        <svg class="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                        <span>Proteksi Integritas Data Sistem</span>
                    </div>
                    <p>Akun <strong x-text="deleteData.name"></strong> telah memiliki <strong x-text="deleteData.events_count"></strong> agenda kegiatan yang tersimpan di sistem. Sistem menolak penghapusan akun ini agar riwayat kegiatan tetap utuh. Anda dapat mengganti nama/password akun jika diperlukan.</p>
                </div>
            </template>

            <!-- Informasi normal jika belum ada kegiatan -->
            <template x-if="deleteData.events_count === 0">
                <p class="text-xs text-slate-500 mt-2">
                    Apakah Anda yakin ingin menghapus akun <strong class="text-slate-800" x-text="deleteData.name"></strong> (@<span class="font-mono" x-text="deleteData.username"></span>)? Tindakan ini akan menghapus akses login akun secara permanen.
                </p>
            </template>

            <div class="pt-5 flex items-center justify-end gap-2 border-t border-slate-100 mt-4">
                <button type="button" @click="deleteModalOpen = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">
                    Batal
                </button>
                <template x-if="deleteData.events_count === 0">
                    <form method="POST" :action="'{{ url('super-admin/users') }}/' + deleteData.id">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="py-2.5 px-4 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-all">
                            Ya, Hapus Akun
                        </button>
                    </form>
                </template>
            </div>
        </div>
    </div>
</div>
@endsection
