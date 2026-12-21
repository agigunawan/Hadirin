<div wire:poll.5s @if($showList) wire:keydown.escape.window="closeList" @endif>
    <button type="button"
            wire:click="openList"
            title="Klik untuk melihat daftar peserta yang sudah hadir"
            class="bg-white/10 hover:bg-white/15 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:border-brand-400/50 text-white shadow-2xl flex items-center gap-6 text-left transition-all cursor-pointer group focus:outline-none focus:ring-2 focus:ring-brand-400">
        <div class="w-16 h-16 rounded-2xl bg-brand-500/30 group-hover:bg-brand-500/40 flex items-center justify-center border border-brand-400/30 shadow-inner transition-colors">
            <svg class="w-9 h-9 text-brand-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
        </div>
        <div>
            <div class="text-xs uppercase tracking-widest text-slate-300 font-semibold mb-1">Peserta Terdaftar</div>
            <div class="text-4xl font-extrabold tracking-tight text-white flex items-baseline gap-2">
                <span>{{ number_format($count) }}</span>
                <span class="text-lg font-normal text-slate-300">Orang</span>
            </div>
            <div class="text-[11px] text-brand-300/90 group-hover:text-brand-200 font-medium mt-1 flex items-center gap-1 transition-colors">
                <span>Lihat daftar hadir</span>
                <svg class="w-3 h-3 transform group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7" />
                </svg>
            </div>
        </div>
    </button>

    @if($showList)
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-sm select-text"
             wire:click.self="closeList">
            <div class="bg-slate-900 border border-white/15 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden text-white">
                <!-- Modal Header -->
                <div class="px-6 py-5 border-b border-white/10 flex items-start justify-between gap-4 bg-white/[0.03]">
                    <div class="min-w-0">
                        <div class="flex items-center gap-2 flex-wrap">
                            <h3 class="text-lg font-extrabold tracking-tight text-white">Daftar Peserta Hadir</h3>
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                {{ number_format($count) }} Orang
                            </span>
                        </div>
                        <p class="text-xs text-slate-400 mt-1 truncate">{{ $event->title }}</p>
                    </div>

                    <button type="button"
                            wire:click="closeList"
                            aria-label="Tutup daftar peserta"
                            class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <!-- Attendee List -->
                <div class="flex-1 overflow-y-auto px-6 py-4">
                    @if($attendees->isEmpty())
                        <div class="py-12 text-center space-y-2">
                            <div class="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 text-slate-400 mx-auto flex items-center justify-center">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </div>
                            <p class="text-sm font-semibold text-slate-300">Belum ada peserta yang mengisi presensi</p>
                            <p class="text-xs text-slate-500">Daftar akan terisi otomatis secara real-time saat peserta memindai QR.</p>
                        </div>
                    @else
                        <div class="divide-y divide-white/10">
                            @foreach($attendees as $index => $attendee)
                                <div class="py-3 flex items-center justify-between gap-4">
                                    <div class="flex items-center gap-3.5 min-w-0">
                                        <span class="w-7 h-7 rounded-lg bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs font-bold flex items-center justify-center shrink-0">
                                            {{ $attendees->count() - $index }}
                                        </span>
                                        <div class="min-w-0">
                                            <div class="text-sm font-bold text-white truncate">{{ $attendee->full_name ?: '-' }}</div>
                                            <div class="text-xs text-slate-400 truncate">
                                                {{ $attendee->agency ?: 'Instansi tidak diisi' }}
                                                @if(!empty($attendee->position))
                                                    <span class="text-slate-600">•</span> {{ $attendee->position }}
                                                @endif
                                            </div>
                                        </div>
                                    </div>

                                    <div class="text-right shrink-0">
                                        <div class="text-xs font-mono font-semibold text-emerald-300">
                                            {{ $attendee->created_at ? $attendee->created_at->format('H:i') : '-' }} WIB
                                        </div>
                                        <div class="text-[10px] text-slate-500">
                                            {{ $attendee->created_at ? $attendee->created_at->translatedFormat('d M Y') : '' }}
                                        </div>
                                    </div>
                                </div>
                            @endforeach
                        </div>
                    @endif
                </div>

                <!-- Modal Footer -->
                <div class="px-6 py-3.5 border-t border-white/10 bg-white/[0.03] flex items-center justify-between gap-3 text-[11px] text-slate-400">
                    <span>Memperbarui otomatis setiap 5 detik (data sensitif disembunyikan)</span>
                    <button type="button"
                            wire:click="closeList"
                            class="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors cursor-pointer">
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    @endif
</div>
