@extends('layouts.app')

@section('content')
<div class="space-y-6" x-data="signatoryManager()">
    <!-- Header -->
    <div>
        <div class="flex items-center gap-2 flex-wrap">
            <h1 class="text-xl md:text-2xl font-black tracking-tight text-slate-900">Profil Penandatangan</h1>
            @if(auth()->user()->isSuperAdmin())
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider">
                    Semua Tim Kerja
                </span>
            @else
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider">
                    {{ auth()->user()->work_unit ?: 'Tim Kerja Anda' }}
                </span>
            @endif
        </div>
        <p class="text-xs text-slate-500 mt-1">
            Simpan daftar pimpinan/penandatangan beserta tanda tangan PNG agar bisa langsung dipilih pada pengesahan agenda SPJ PDF & Excel.
        </p>
    </div>

    <!-- Form Tambah Penandatangan (Sesuai Tampilan Profil Pimpinan Kedinasan) -->
    <div class="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm max-w-4xl">
        <h2 class="text-base font-extrabold text-slate-900 tracking-tight mb-1">Tambah Profil Penandatangan</h2>
        <p class="text-xs text-slate-500 mb-6">Data ini dapat dipilih saat mengatur pengesahan di lembar rekapitulasi kehadiran resmi (SPJ PDF / Excel).</p>

        <form method="POST" action="{{ route('admin-tim-kerja.signatories.store') }}" enctype="multipart/form-data" class="space-y-5">
            @csrf

            <div>
                <label for="create_name" class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Nama Lengkap & Gelar Pimpinan <span class="text-rose-500">*</span>
                </label>
                <input type="text"
                       id="create_name"
                       name="name"
                       value="{{ old('name') }}"
                       required
                       placeholder="Contoh: dr. Resi Arisandi, M.H."
                       class="form-input py-2.5 text-xs rounded-xl w-full">
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label for="create_nip" class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        NIP Pimpinan <span class="text-rose-500">*</span>
                    </label>
                    <input type="text"
                           id="create_nip"
                           name="nip"
                           value="{{ old('nip') }}"
                           required
                           placeholder="197505122002121002"
                           class="form-input py-2.5 text-xs rounded-xl font-mono w-full">
                </div>

                <div>
                    <label for="create_position" class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Jabatan Kedinasan <span class="text-rose-500">*</span>
                    </label>
                    <input type="text"
                           id="create_position"
                           name="position"
                           value="{{ old('position', auth()->user()->work_unit ? 'Ketua ' . auth()->user()->work_unit : '') }}"
                           required
                           placeholder="Ketua Tim Kerja / Kepala Balai"
                           class="form-input py-2.5 text-xs rounded-xl w-full">
                </div>
            </div>

            <div>
                <label for="create_signature_file" class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Aset Tanda Tangan / Cap Pimpinan (Gambar Transparan PNG)
                </label>
                <input type="file"
                       id="create_signature_file"
                       name="signature_file"
                       accept="image/png,image/jpeg"
                       @change="previewFile($event, 'create')"
                       class="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer">
                <p class="text-[11px] text-slate-400 mt-1">Format PNG/JPG, maksimal 2 MB. Disarankan PNG transparan.</p>

                <template x-if="createPreview">
                    <div class="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 inline-block">
                        <div class="text-[10px] font-bold text-slate-400 uppercase mb-1">Pratinjau TTD Pimpinan:</div>
                        <img :src="createPreview" alt="Pratinjau TTD" class="h-16 object-contain">
                    </div>
                </template>
            </div>

            <label class="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input type="checkbox"
                       name="is_default"
                       value="1"
                       {{ old('is_default', $signatories->isEmpty()) ? 'checked' : '' }}
                       class="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500">
                <span class="text-xs font-medium text-slate-700">Jadikan penandatangan default untuk agenda tim kerja saya</span>
            </label>

            <div class="pt-2">
                <button type="submit" class="btn-primary py-3 px-6 text-xs font-bold rounded-xl shadow-lg shadow-brand-500/20">
                    Simpan Penandatangan
                </button>
            </div>
        </form>
    </div>

    <!-- Daftar Penandatangan Tersimpan -->
    <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden max-w-5xl">
        <div class="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
                <h2 class="text-base font-extrabold text-slate-900 tracking-tight">Daftar Penandatangan Tersimpan</h2>
                <p class="text-xs text-slate-500 mt-0.5">Total {{ $signatories->count() }} penandatangan siap dipilih pada pengesahan agenda.</p>
            </div>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead>
                    <tr class="bg-slate-50/80 border-b border-slate-200 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th class="py-3 px-4">Nama & Jabatan</th>
                        <th class="py-3 px-4">NIP</th>
                        @if(auth()->user()->isSuperAdmin())
                            <th class="py-3 px-4">Pemilik / Tim Kerja</th>
                        @endif
                        <th class="py-3 px-4 text-center">Pratinjau TTD</th>
                        <th class="py-3 px-4 text-center">Status</th>
                        <th class="py-3 px-4 text-right">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($signatories as $signatory)
                        <tr class="hover:bg-slate-50/70 transition-colors">
                            <td class="py-3.5 px-4">
                                <div class="font-bold text-slate-900">{{ $signatory->name }}</div>
                                <div class="text-[11px] text-slate-500 mt-0.5">{{ $signatory->position }}</div>
                            </td>
                            <td class="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                                {{ $signatory->nip }}
                            </td>
                            @if(auth()->user()->isSuperAdmin())
                                <td class="py-3.5 px-4">
                                    <div class="font-semibold text-slate-800">{{ $signatory->user?->work_unit ?: '-' }}</div>
                                    <div class="text-[11px] text-slate-400">{{ $signatory->user?->name ?? '-' }}</div>
                                </td>
                            @endif
                            <td class="py-3.5 px-4 text-center">
                                @if($signatory->signature_data)
                                    <div class="inline-flex items-center justify-center p-1.5 rounded-xl bg-slate-50 border border-slate-200">
                                        <img src="{{ $signatory->signature_data }}" alt="TTD {{ $signatory->name }}" class="h-10 max-w-[110px] object-contain">
                                    </div>
                                @else
                                    <span class="text-[11px] text-slate-400 italic">Belum ada TTD</span>
                                @endif
                            </td>
                            <td class="py-3.5 px-4 text-center whitespace-nowrap">
                                @if($signatory->is_default)
                                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                        Default
                                    </span>
                                @else
                                    <form method="POST" action="{{ route('admin-tim-kerja.signatories.default', $signatory) }}" class="inline">
                                        @csrf
                                        <button type="submit" class="px-2.5 py-1 rounded-xl text-[10px] font-bold text-slate-600 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 transition-colors cursor-pointer">
                                            Jadikan Default
                                        </button>
                                    </form>
                                @endif
                            </td>
                            <td class="py-3.5 px-4 text-right whitespace-nowrap">
                                <div class="inline-flex items-center gap-1.5">
                                    <button type="button"
                                            @click="openEditModal(@js([
                                                'id' => (string) $signatory->id,
                                                'name' => $signatory->name,
                                                'nip' => $signatory->nip,
                                                'position' => $signatory->position,
                                                'signature_data' => $signatory->signature_data,
                                                'is_default' => (bool) $signatory->is_default,
                                            ]))"
                                            title="Edit Penandatangan"
                                            class="p-2 rounded-xl border border-slate-200 hover:bg-brand-50 hover:border-brand-300 text-slate-600 hover:text-brand-700 transition-colors">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                    </button>

                                    <button type="button"
                                            @click="openDeleteModal(@js([
                                                'id' => (string) $signatory->id,
                                                'name' => $signatory->name,
                                                'position' => $signatory->position,
                                            ]))"
                                            title="Hapus Penandatangan"
                                            class="p-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 transition-colors">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="{{ auth()->user()->isSuperAdmin() ? 6 : 5 }}" class="py-10 px-4 text-center text-slate-400 text-xs">
                                Belum ada penandatangan tersimpan. Gunakan formulir di atas untuk menambahkan penandatangan pertama Anda.
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    <!-- Modal Edit Penandatangan -->
    <div x-show="editModalOpen"
         x-cloak
         @keydown.escape.window="editModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-lg w-full p-6 md:p-7 shadow-2xl border border-slate-200 overflow-y-auto max-h-[92vh]" @click.away="editModalOpen = false">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                    <h3 class="text-base font-extrabold text-slate-900">Edit Profil Penandatangan</h3>
                    <p class="text-xs text-slate-500">Perbarui identitas atau ganti berkas tanda tangan.</p>
                </div>
                <button type="button" @click="editModalOpen = false" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>

            <form method="POST" :action="'{{ url('admin-tim-kerja/signatories') }}/' + editData.id" enctype="multipart/form-data" class="space-y-4 pt-4">
                @csrf
                @method('PUT')

                <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Nama Lengkap & Gelar <span class="text-rose-500">*</span>
                    </label>
                    <input type="text" name="name" x-model="editData.name" required class="form-input py-2.5 text-xs rounded-xl w-full">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                        <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                            NIP <span class="text-rose-500">*</span>
                        </label>
                        <input type="text" name="nip" x-model="editData.nip" required class="form-input py-2.5 text-xs rounded-xl font-mono w-full">
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                            Jabatan Kedinasan <span class="text-rose-500">*</span>
                        </label>
                        <input type="text" name="position" x-model="editData.position" required class="form-input py-2.5 text-xs rounded-xl w-full">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Ganti Tanda Tangan (Opsional)
                    </label>
                    <input type="file"
                           name="signature_file"
                           accept="image/png,image/jpeg"
                           @change="previewFile($event, 'edit')"
                           class="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer">

                    <template x-if="editPreview || editData.signature_data">
                        <div class="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 inline-block">
                            <div class="text-[10px] font-bold text-slate-400 uppercase mb-1">Pratinjau TTD:</div>
                            <img :src="editPreview || editData.signature_data" alt="Pratinjau TTD" class="h-16 object-contain">
                        </div>
                    </template>
                </div>

                <label class="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input type="checkbox" name="is_default" value="1" :checked="editData.is_default" class="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500">
                    <span class="text-xs font-medium text-slate-700">Jadikan penandatangan default</span>
                </label>

                <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="editModalOpen = false" class="btn-secondary py-2 px-4 text-xs font-bold rounded-xl">Batal</button>
                    <button type="submit" class="btn-primary py-2 px-5 text-xs font-bold rounded-xl">Simpan Perubahan</button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal Hapus Penandatangan -->
    <div x-show="deleteModalOpen"
         x-cloak
         @keydown.escape.window="deleteModalOpen = false"
         class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
         style="display: none;">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200" @click.away="deleteModalOpen = false">
            <h3 class="text-base font-extrabold text-slate-900">Hapus Penandatangan?</h3>
            <p class="text-xs text-slate-600 mt-2">
                Apakah Anda yakin ingin menghapus <strong class="text-slate-900" x-text="deleteData.name"></strong>
                (<span x-text="deleteData.position"></span>)? Agenda yang sudah menyimpan pengesahan sebelumnya tidak akan terpengaruh.
            </p>

            <form method="POST" :action="'{{ url('admin-tim-kerja/signatories') }}/' + deleteData.id" class="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-slate-100">
                @csrf
                @method('DELETE')
                <button type="button" @click="deleteModalOpen = false" class="btn-secondary py-2 px-4 text-xs font-bold rounded-xl">Batal</button>
                <button type="submit" class="py-2 px-5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-colors">Ya, Hapus</button>
            </form>
        </div>
    </div>
</div>

<script>
function signatoryManager() {
    return {
        createPreview: null,
        editPreview: null,
        editModalOpen: false,
        deleteModalOpen: false,
        editData: {
            id: '',
            name: '',
            nip: '',
            position: '',
            signature_data: '',
            is_default: false
        },
        deleteData: {
            id: '',
            name: '',
            position: ''
        },

        previewFile(event, target) {
            const file = event.target.files && event.target.files[0];
            if (!file) {
                if (target === 'create') this.createPreview = null;
                if (target === 'edit') this.editPreview = null;
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                if (target === 'create') this.createPreview = e.target.result;
                if (target === 'edit') this.editPreview = e.target.result;
            };
            reader.readAsDataURL(file);
        },

        openEditModal(item) {
            this.editData = { ...item };
            this.editPreview = null;
            this.editModalOpen = true;
        },

        openDeleteModal(item) {
            this.deleteData = { ...item };
            this.deleteModalOpen = true;
        }
    };
}
</script>
@endsection