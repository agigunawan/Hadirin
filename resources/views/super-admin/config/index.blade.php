@extends('layouts.app')

@section('content')
<div class="space-y-6" x-data="{
    createLocationModal: false,
    editLocationModal: false,
    deleteLocationModal: false,
    editData: {
        id: '',
        name: '',
        type: 'WILKER',
        latitude: '',
        longitude: '',
        radius_meters: 50,
        address: '',
        is_active: true
    },
    deleteData: {
        id: '',
        name: ''
    },
    testLat: '',
    testLng: '',
    testLoading: false,
    testResult: null,

    openEditLocation(loc) {
        this.editData = {
            id: loc.id,
            name: loc.name,
            type: loc.type || 'WILKER',
            latitude: loc.latitude,
            longitude: loc.longitude,
            radius_meters: loc.radius_meters || 50,
            address: loc.address || '',
            is_active: Boolean(loc.is_active)
        };
        this.editLocationModal = true;
    },

    openDeleteLocation(loc) {
        this.deleteData = {
            id: loc.id,
            name: loc.name
        };
        this.deleteLocationModal = true;
    },

    detectCurrentGps(target = 'create') {
        if (!navigator.geolocation) {
            alert('Geolocation tidak didukung oleh browser Anda.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude.toFixed(7);
                const lng = pos.coords.longitude.toFixed(7);
                if (target === 'create') {
                    this.$refs.createLat.value = lat;
                    this.$refs.createLng.value = lng;
                } else if (target === 'edit') {
                    this.editData.latitude = lat;
                    this.editData.longitude = lng;
                } else if (target === 'test') {
                    this.testLat = lat;
                    this.testLng = lng;
                    this.runTestCoordinate();
                }
            },
            (err) => {
                alert('Gagal mendeteksi lokasi GPS: ' + (err.message || 'Izin ditolak'));
            },
            { enableHighAccuracy: true, timeout: 6000 }
        );
    },

    async runTestCoordinate() {
        if (!this.testLat || !this.testLng) {
            alert('Mohon masukkan koordinat Latitude dan Longitude terlebih dahulu.');
            return;
        }

        this.testLoading = true;
        this.testResult = null;

        try {
            const res = await fetch('{{ route('super-admin.config.test-coordinate') }}', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': '{{ csrf_token() }}',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    latitude: this.testLat,
                    longitude: this.testLng
                })
            });

            const data = await res.json();
            this.testResult = data;
        } catch (e) {
            alert('Terjadi kesalahan saat menguji koordinat: ' + e.message);
        } finally {
            this.testLoading = false;
        }
    }
}">
    <!-- Header Page -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
            <div class="flex items-center gap-2">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 text-brand-700 border border-brand-200">
                    <span class="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse"></span>
                    Pengaturan Sistem
                </span>
            </div>
            <h1 class="text-2xl font-black tracking-tight text-slate-900 mt-1">Geofencing & Lokasi Kerja</h1>
            <p class="text-xs text-slate-500 mt-0.5">Tata kelola multi-lokasi kerja (kantor induk & pos wilker) dan radius toleransi presensi (50 meter).</p>
        </div>
    </div>

    <!-- ========================================== -->
    <!-- GEOFENCING & MULTI-LOKASI KERJA            -->
    <!-- ========================================== -->
    <div class="space-y-6">
        <!-- Stat Metric Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <!-- Total Lokasi -->
            <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                    <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Titik Pelayanan</div>
                    <div class="text-2xl font-black text-slate-900 mt-1">{{ number_format($totalLocations) }}</div>
                    <div class="text-[10px] text-slate-500 mt-0.5">Kantor induk & wilker</div>
                </div>
                <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                </div>
            </div>

            <!-- Lokasi Aktif -->
            <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                    <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Titik Aktif Geofence</div>
                    <div class="text-2xl font-black text-emerald-600 mt-1">{{ number_format($activeLocations) }}</div>
                    <div class="text-[10px] text-emerald-600 font-medium mt-0.5">Siap validasi clock-in</div>
                </div>
                <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
            </div>

            <!-- Radius Toleransi Standar -->
            <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                    <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Radius Toleransi</div>
                    <div class="text-2xl font-black text-brand-600 mt-1">{{ $geofenceConfig['default_radius_meters'] ?? 50 }} M</div>
                    <div class="text-[10px] text-slate-500 mt-0.5">Toleransi presensi pegawai</div>
                </div>
                <div class="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
            </div>

            <!-- Status Sistem -->
            <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                    <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Status Validasi</div>
                    <div class="text-lg font-black mt-1 {{ ($geofenceConfig['is_enabled'] ?? true) ? 'text-emerald-700' : 'text-slate-500' }}">
                        {{ ($geofenceConfig['is_enabled'] ?? true) ? 'Aktif Berjalan' : 'Dinonaktifkan' }}
                    </div>
                    <div class="text-[10px] text-slate-400 mt-0.5">Geofencing multi-lokasi</div>
                </div>
                <div class="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                    <span class="w-3 h-3 rounded-full {{ ($geofenceConfig['is_enabled'] ?? true) ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400' }}"></span>
                </div>
            </div>
        </div>

        <!-- Global Settings & Live Coordinate Tester -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <!-- Global Configuration Form (7 Cols) -->
            <div class="lg:col-span-7 bg-white rounded-3xl p-6 md:p-7 border border-slate-200 shadow-sm space-y-5">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/></svg>
                        </div>
                        <div>
                            <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Konfigurasi Aturan Geofencing</h2>
                            <p class="text-xs text-slate-500">Parameter batasan radius jarak clock-in pegawai BBKK</p>
                        </div>
                    </div>
                </div>

                <form method="POST" action="{{ route('super-admin.config.geofence') }}" class="space-y-4">
                    @csrf

                    <div>
                        <label for="office_center_name" class="block text-xs font-bold text-slate-700 mb-1">
                            Nama Titik Pusat Kantor Induk
                        </label>
                        <input type="text" 
                               id="office_center_name" 
                               name="office_center_name" 
                               value="{{ old('office_center_name', $geofenceConfig['office_center_name'] ?? 'Gedung Kantor Utama BBKK Tanjung Priok') }}" 
                               required 
                               class="form-input text-xs py-2.5 rounded-xl w-full border-slate-300">
                    </div>

                    <div>
                        <label for="default_radius_meters" class="block text-xs font-bold text-slate-700 mb-1">
                            Radius Toleransi Presensi (dalam Meter) <span class="text-rose-500">*</span>
                        </label>
                        <div class="relative">
                            <input type="number" 
                                   id="default_radius_meters" 
                                   name="default_radius_meters" 
                                   value="{{ old('default_radius_meters', $geofenceConfig['default_radius_meters'] ?? 50) }}" 
                                   required 
                                   min="10" 
                                   max="5000" 
                                   class="form-input text-xs py-2.5 rounded-xl w-full pr-16 font-mono font-bold text-slate-800">
                            <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs text-slate-400 font-semibold">
                                Meter
                            </div>
                        </div>
                        <p class="text-[10px] text-slate-400 mt-1">Jarak toleransi maksimal pegawai bisa melakukan presensi / clock-in dari titik koordinat pusat (standar: 50 meter).</p>
                    </div>

                    <div class="space-y-2.5 pt-2">
                        <label class="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                            <input type="checkbox" 
                                   name="is_enabled" 
                                   value="1" 
                                   {{ ($geofenceConfig['is_enabled'] ?? true) ? 'checked' : '' }} 
                                   class="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500 mt-0.5">
                            <div>
                                <div class="text-xs font-bold text-slate-800">Aktifkan Fitur Geofencing Presensi</div>
                                <div class="text-[10px] text-slate-500 mt-0.5">Saat aktif, sistem mendeteksi GPS perangkat peserta dan memvalidasi terhadap titik kantor induk maupun pos wilker.</div>
                            </div>
                        </label>

                        <label class="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                            <input type="checkbox" 
                                   name="enforce_restriction" 
                                   value="1" 
                                   {{ ($geofenceConfig['enforce_restriction'] ?? false) ? 'checked' : '' }} 
                                   class="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 mt-0.5">
                            <div>
                                <div class="text-xs font-bold text-slate-800">Pembatasan Ketat (*Strict Geofence Enforcement*)</div>
                                <div class="text-[10px] text-slate-500 mt-0.5">Tolak pengisian daftar hadir secara otomatis jika koordinat gawai peserta berada di luar radius 50 meter dari titik mana pun.</div>
                            </div>
                        </label>

                        <label class="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                            <input type="checkbox" 
                                   name="strict_mode" 
                                   value="1" 
                                   {{ ($geofenceConfig['strict_mode'] ?? false) ? 'checked' : '' }} 
                                   class="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 mt-0.5">
                            <div>
                                <div class="text-xs font-bold text-slate-800">Wajibkan GPS (*Strict Mode*)</div>
                                <div class="text-[10px] text-slate-500 mt-0.5">Tolak presensi apabila peserta tidak mengirimkan koordinat GPS saat pembatasan radius aktif.</div>
                            </div>
                        </label>
                    </div>

                    <div class="pt-3 flex justify-end">
                        <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                            Simpan Aturan Geofencing
                        </button>
                    </div>
                </form>
            </div>

            <!-- Live Distance & Coordinate Tester (5 Cols) -->
            <div class="lg:col-span-5 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-6 md:p-7 shadow-xl border border-white/10 space-y-4 flex flex-col justify-between">
                <div>
                    <div class="flex items-center justify-between">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                            Simulator Radius
                        </span>
                        <button type="button" 
                                @click="detectCurrentGps('test')"
                                class="text-[11px] font-semibold text-emerald-300 hover:text-white flex items-center gap-1 underline underline-offset-2">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/></svg>
                            <span>Gunakan GPS Saya</span>
                        </button>
                    </div>

                    <h3 class="text-base font-extrabold text-white tracking-tight mt-2">Uji Koordinat & Jarak Presensi</h3>
                    <p class="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        Simulasikan posisi pegawai untuk memverifikasi apakah berada di dalam radius toleransi 50m dari kantor induk atau pos wilker.
                    </p>

                    <div class="grid grid-cols-2 gap-2.5 mt-4">
                        <div>
                            <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-1">Latitude</label>
                            <input type="text" 
                                   x-model="testLat" 
                                   placeholder="-6.1058291" 
                                   class="w-full py-2 px-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-400">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-1">Longitude</label>
                            <input type="text" 
                                   x-model="testLng" 
                                   placeholder="106.8837125" 
                                   class="w-full py-2 px-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-400">
                        </div>
                    </div>

                    <button type="button" 
                            @click="runTestCoordinate()"
                            :disabled="testLoading"
                            class="mt-3 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-500 to-emerald-400 text-slate-950 font-bold text-xs shadow-md transition-all hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
                        <template x-if="testLoading">
                            <svg class="animate-spin h-4 w-4 text-slate-950" fill="none" viewBox="0 0 24 24">
                                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                            </svg>
                        </template>
                        <span>Hitung Jarak & Verifikasi Radius</span>
                    </button>

                    <!-- Test Result Display -->
                    <template x-if="testResult">
                        <div class="mt-4 p-3.5 rounded-2xl border text-xs space-y-1.5 transition-all"
                             :class="testResult.is_in_range ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' : 'bg-rose-500/20 border-rose-400/40 text-rose-200'">
                            <div class="font-bold flex items-center gap-1.5"
                                 :class="testResult.is_in_range ? 'text-emerald-300' : 'text-rose-300'">
                                <span class="w-2 h-2 rounded-full" :class="testResult.is_in_range ? 'bg-emerald-400' : 'bg-rose-400'"></span>
                                <span x-text="testResult.is_in_range ? 'Status: DALAM RADIUS PRESENSI (VALID)' : 'Status: DI LUAR RADIUS (DITOLAK)'"></span>
                            </div>
                            <div class="text-[11px] text-slate-200" x-text="testResult.message"></div>
                            <div class="text-[10px] text-slate-400 pt-1 border-t border-white/10 flex justify-between">
                                <span>Lokasi Terdekat: <strong class="text-white" x-text="testResult.nearest_name"></strong></span>
                                <span>Jarak: <strong class="text-white" x-text="testResult.nearest_distance + ' m'"></strong></span>
                            </div>
                        </div>
                    </template>
                </div>

                <div class="text-[10px] text-slate-400 pt-2 border-t border-white/10 flex items-center gap-1">
                    <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    <span>Sistem menggunakan formula Haversine untuk kalkulasi presisi bumi geodetik.</span>
                </div>
            </div>
        </div>

        <!-- Daftar Titik Koordinat Lokasi Table & Cards -->
        <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-0">
            <div class="p-5 md:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h3 class="text-base font-extrabold text-slate-900 tracking-tight">Daftar Titik Koordinat Lokasi Kerja & Wilker</h3>
                    <p class="text-xs text-slate-500">Titik pusat gedung kantor utama BBKK Tanjung Priok dan pos pelayanan pelabuhan / wilker.</p>
                </div>
                <button type="button" 
                        @click="createLocationModal = true"
                        class="btn-primary py-2.5 px-4 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20 flex items-center gap-2 self-start sm:self-auto cursor-pointer">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                    <span>Tambah Titik Lokasi Baru</span>
                </button>
            </div>

            <div class="overflow-x-auto w-full">
                <table class="w-full text-left text-xs table-auto">
                    <thead>
                        <tr class="bg-slate-50/80 border-b border-slate-200 text-slate-400 uppercase tracking-wider text-[10px]">
                            <th class="py-3 px-5 w-[28%] min-w-[200px]">Nama Lokasi Kerja</th>
                            <th class="py-3 px-3 w-[15%] min-w-[120px]">Kategori Tipe</th>
                            <th class="py-3 px-4 w-[22%] min-w-[170px]">Titik Koordinat (Lat, Lng)</th>
                            <th class="py-3 px-3 text-center w-[12%] min-w-[110px]">Radius Presensi</th>
                            <th class="py-3 px-3 text-center w-[11%] min-w-[90px]">Status</th>
                            <th class="py-3 px-5 text-right w-[12%] min-w-[110px]">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @forelse($locations as $loc)
                            <tr class="hover:bg-slate-50/70 transition-colors">
                                <!-- Name & Address -->
                                <td class="py-4 px-5">
                                    <div class="font-bold text-slate-900 text-sm leading-snug flex items-center gap-2">
                                        <span>{{ $loc->name }}</span>
                                        @if($loc->type === 'KANTOR_INDUK')
                                            <span class="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-extrabold bg-emerald-100 text-emerald-800">
                                                PUSAT
                                            </span>
                                        @endif
                                    </div>
                                    <div class="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                                        {{ $loc->address ?: 'Alamat belum ditentukan' }}
                                    </div>
                                </td>

                                <!-- Type -->
                                <td class="py-4 px-3">
                                    <span class="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border {{ $loc->typeBadgeClass() }}">
                                        {{ $loc->typeLabel() }}
                                    </span>
                                </td>

                                <!-- Coordinates -->
                                <td class="py-4 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                                    <div class="flex items-center gap-2">
                                        <div class="p-1 rounded-md bg-slate-100 text-slate-500 shrink-0">
                                            <svg class="w-3.5 h-3.5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                                        </div>
                                        <div>
                                            <div>{{ number_format($loc->latitude, 7) }},</div>
                                            <div>{{ number_format($loc->longitude, 7) }}</div>
                                        </div>
                                        <a href="{{ $loc->googleMapsUrl() }}" 
                                           target="_blank" 
                                           title="Buka Titik Pin di Google Maps" 
                                           class="p-1 text-slate-400 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors">
                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                                        </a>
                                    </div>
                                </td>

                                <!-- Radius -->
                                <td class="py-4 px-3 text-center whitespace-nowrap">
                                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-mono font-bold bg-brand-50 text-brand-800 border border-brand-200">
                                        <svg class="w-3 h-3 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                                        <span>{{ $loc->radius_meters }} Meter</span>
                                    </span>
                                </td>

                                <!-- Status Toggle -->
                                <td class="py-4 px-3 text-center whitespace-nowrap">
                                    <form method="POST" action="{{ route('super-admin.config.locations.toggle', $loc->id) }}" class="inline-block">
                                        @csrf
                                        @if($loc->is_active)
                                            <button type="submit" 
                                                    title="Klik untuk menonaktifkan lokasi"
                                                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors shadow-2xs">
                                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                <span>Aktif</span>
                                            </button>
                                        @else
                                            <button type="submit" 
                                                    title="Klik untuk mengaktifkan lokasi"
                                                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200 transition-colors shadow-2xs">
                                                <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                                <span>Nonaktif</span>
                                            </button>
                                        @endif
                                    </form>
                                </td>

                                <!-- Actions -->
                                <td class="py-4 px-5 text-right whitespace-nowrap">
                                    <div class="flex items-center justify-end gap-1.5">
                                        <button type="button" 
                                                @click="openEditLocation(@js($loc))"
                                                title="Edit Titik Koordinat & Radius" 
                                                class="p-2 rounded-xl text-slate-600 hover:text-brand-600 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 transition-colors">
                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                        </button>

                                        <button type="button" 
                                                @click="openDeleteLocation(@js($loc))"
                                                title="Hapus Titik Lokasi" 
                                                class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors">
                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="6" class="py-12 text-center text-slate-400 text-xs">
                                    Belum ada titik koordinat lokasi kerja yang didaftarkan.
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- ========================================== -->
    <!-- MODAL TAMBAH TITIK LOKASI KERJA            -->
    <!-- ========================================== -->
    <div x-show="createLocationModal" 
         x-cloak 
         @keydown.escape.window="createLocationModal = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        
        <div class="bg-white rounded-3xl max-w-lg w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="createLocationModal = false"
             x-transition:enter="transition ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="transition ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95">
            
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                    </div>
                    <div>
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Tambah Titik Lokasi Kerja</h2>
                        <p class="text-xs text-slate-500">Daftarkan koordinat pusat kantor atau pos pelayanan pelabuhan</p>
                    </div>
                </div>
                <button type="button" @click="createLocationModal = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" action="{{ route('super-admin.config.locations.store') }}" class="space-y-4 pt-4">
                @csrf

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Lokasi Kerja / Wilker <span class="text-rose-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           required 
                           placeholder="Contoh: Wilker Pelabuhan Muara Angke" 
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Tipe Lokasi <span class="text-rose-500">*</span></label>
                        <select name="type" required class="form-input text-xs py-2.5 rounded-xl w-full">
                            <option value="WILKER">Wilayah Kerja (Wilker)</option>
                            <option value="POS_PELAYANAN">Pos Pelayanan Pelabuhan</option>
                            <option value="KANTOR_INDUK">Kantor Induk Utama</option>
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Radius Toleransi (Meter) <span class="text-rose-500">*</span></label>
                        <div class="relative">
                            <input type="number" 
                                   name="radius_meters" 
                                   value="50" 
                                   required 
                                   min="10" 
                                   max="5000" 
                                   class="form-input text-xs py-2.5 rounded-xl w-full pr-14 font-mono font-bold">
                            <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs text-slate-400 font-semibold">
                                Meter
                            </div>
                        </div>
                    </div>
                </div>

                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <label class="block text-xs font-bold text-slate-700">Titik Koordinat (Latitude & Longitude) <span class="text-rose-500">*</span></label>
                        <button type="button" 
                                @click="detectCurrentGps('create')"
                                class="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/></svg>
                            <span>Ambil Koordinat Saya</span>
                        </button>
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                        <input type="text" 
                               name="latitude" 
                               x-ref="createLat"
                               required 
                               placeholder="Latitude (-6.1058291)" 
                               class="form-input text-xs py-2.5 rounded-xl font-mono">
                        <input type="text" 
                               name="longitude" 
                               x-ref="createLng"
                               required 
                               placeholder="Longitude (106.8837125)" 
                               class="form-input text-xs py-2.5 rounded-xl font-mono">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Alamat / Keterangan Area</label>
                    <textarea name="address" 
                              rows="2" 
                              placeholder="Kawasan Dermaga Pelabuhan, Jakarta Utara..." 
                              class="form-input text-xs py-2 rounded-xl w-full"></textarea>
                </div>

                <div class="pt-1">
                    <label class="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                        <input type="checkbox" name="is_active" value="1" checked class="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500">
                        <div>
                            <div class="text-xs font-bold text-slate-800">Status Aktif Operasional</div>
                            <div class="text-[10px] text-slate-500">Titik lokasi langsung aktif dan dapat digunakan untuk memvalidasi clock-in pegawai.</div>
                        </div>
                    </label>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="createLocationModal = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">Batal</button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Simpan Titik Lokasi
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ========================================== -->
    <!-- MODAL EDIT TITIK LOKASI KERJA              -->
    <!-- ========================================== -->
    <div x-show="editLocationModal" 
         x-cloak 
         @keydown.escape.window="editLocationModal = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0"
         x-transition:enter-end="opacity-100"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100"
         x-transition:leave-end="opacity-0"
         style="display: none;">
        
        <div class="bg-white rounded-3xl max-w-lg w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-hidden"
             @click.away="editLocationModal = false"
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
                        <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Perbarui Titik Lokasi Kerja</h2>
                        <p class="text-xs text-slate-500">Ubah koordinat, radius toleransi, atau status operasional</p>
                    </div>
                </div>
                <button type="button" @click="editLocationModal = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" :action="'{{ url('super-admin/config/locations') }}/' + editData.id" class="space-y-4 pt-4">
                @csrf
                @method('PUT')

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Lokasi Kerja / Wilker <span class="text-rose-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           x-model="editData.name"
                           required 
                           class="form-input text-xs py-2.5 rounded-xl w-full">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Tipe Lokasi <span class="text-rose-500">*</span></label>
                        <select name="type" x-model="editData.type" required class="form-input text-xs py-2.5 rounded-xl w-full">
                            <option value="WILKER">Wilayah Kerja (Wilker)</option>
                            <option value="POS_PELAYANAN">Pos Pelayanan Pelabuhan</option>
                            <option value="KANTOR_INDUK">Kantor Induk Utama</option>
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Radius Toleransi (Meter) <span class="text-rose-500">*</span></label>
                        <div class="relative">
                            <input type="number" 
                                   name="radius_meters" 
                                   x-model="editData.radius_meters"
                                   required 
                                   min="10" 
                                   max="5000" 
                                   class="form-input text-xs py-2.5 rounded-xl w-full pr-14 font-mono font-bold">
                            <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs text-slate-400 font-semibold">
                                Meter
                            </div>
                        </div>
                    </div>
                </div>

                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <label class="block text-xs font-bold text-slate-700">Titik Koordinat (Latitude & Longitude) <span class="text-rose-500">*</span></label>
                        <button type="button" 
                                @click="detectCurrentGps('edit')"
                                class="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/></svg>
                            <span>Ambil Koordinat Saya</span>
                        </button>
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                        <input type="text" 
                               name="latitude" 
                               x-model="editData.latitude"
                               required 
                               placeholder="Latitude" 
                               class="form-input text-xs py-2.5 rounded-xl font-mono">
                        <input type="text" 
                               name="longitude" 
                               x-model="editData.longitude"
                               required 
                               placeholder="Longitude" 
                               class="form-input text-xs py-2.5 rounded-xl font-mono">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Alamat / Keterangan Area</label>
                    <textarea name="address" 
                              x-model="editData.address"
                              rows="2" 
                              class="form-input text-xs py-2 rounded-xl w-full"></textarea>
                </div>

                <div class="pt-1">
                    <label class="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                        <input type="checkbox" name="is_active" value="1" :checked="editData.is_active" class="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500">
                        <div>
                            <div class="text-xs font-bold text-slate-800">Status Aktif Operasional</div>
                            <div class="text-[10px] text-slate-500">Hilangkan centang untuk menonaktifkan titik ini sementara.</div>
                        </div>
                    </label>
                </div>

                <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button type="button" @click="editLocationModal = false" class="btn-secondary py-2.5 px-4 text-xs font-bold rounded-xl">Batal</button>
                    <button type="submit" class="btn-primary py-2.5 px-5 text-xs font-bold rounded-xl shadow-md shadow-brand-500/20">
                        Simpan Perubahan
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ========================================== -->
    <!-- MODAL HAPUS TITIK LOKASI KERJA             -->
    <!-- ========================================== -->
    <div x-show="deleteLocationModal" 
         x-cloak 
         @keydown.escape.window="deleteLocationModal = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         style="display: none;">
        
        <div class="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-slate-200" @click.away="deleteLocationModal = false">
            <div class="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                <div class="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <div>
                    <h3 class="text-base font-extrabold text-slate-900">Hapus Titik Lokasi Kerja?</h3>
                    <p class="text-xs text-slate-500">Konfirmasi penghapusan koordinat geofence</p>
                </div>
            </div>

            <div class="py-4 space-y-2">
                <p class="text-xs text-slate-600 leading-relaxed">
                    Apakah Anda yakin ingin menghapus lokasi <strong class="text-slate-900 font-bold" x-text="deleteData.name"></strong>?
                </p>
                <p class="text-[11px] text-slate-400">
                    Pegawai tidak akan lagi dapat melakukan presensi berbasis radius pada titik ini setelah dihapus.
                </p>
            </div>

            <form :action="'{{ url('super-admin/config/locations') }}/' + deleteData.id" method="POST" class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                @csrf
                @method('DELETE')
                <button type="button" @click="deleteLocationModal = false" class="btn-secondary py-2 px-4 text-xs font-bold rounded-xl">Batal</button>
                <button type="submit" class="py-2 px-5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-600/20 transition-colors">Ya, Hapus Lokasi</button>
            </form>
        </div>
    </div>
</div>
@endsection
