import { useEffect, useState } from 'react';
import { Users, X } from 'lucide-react';

interface AttendeeItem {
  id: string;
  fullName: string | null;
  agency: string | null;
  position: string | null;
  createdAt: string;
}

interface LiveCounterProps {
  token: string;
  eventTitle: string;
  initialCount: number;
  initialAttendees: AttendeeItem[];
}

export function LiveCounter({
  token,
  eventTitle,
  initialCount,
  initialAttendees,
}: LiveCounterProps) {
  const [count, setCount] = useState(initialCount);
  const [attendees, setAttendees] = useState<AttendeeItem[]>(initialAttendees);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/display/${encodeURIComponent(token)}/stats`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          count: number;
          attendees?: AttendeeItem[];
        };
        setCount(data.count);
        if (Array.isArray(data.attendees)) {
          setAttendees(data.attendees);
        }
      } catch {
        // Ignore transient network drops during projector polling
      }
    }, 5000);

    return () => window.clearInterval(timer);
  }, [token]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-white/10 hover:bg-white/15 backdrop-blur-md rounded-2xl px-6 py-3.5 border border-white/20 text-left transition-all cursor-pointer flex items-center gap-4 group"
      >
        <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center group-hover:scale-105 transition-transform">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-widest text-slate-300 font-semibold flex items-center gap-2">
            <span>Peserta Hadir</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="text-3xl font-black text-white tabular-nums leading-none mt-1">
            {count.toLocaleString('id-ID')}{' '}
            <span className="text-sm font-semibold text-emerald-300">Orang</span>
          </div>
        </div>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[82vh] bg-slate-900 border border-white/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-extrabold">Daftar Peserta Hadir</h3>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {count.toLocaleString('id-ID')} Orang
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 truncate">{eventTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup daftar peserta"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {attendees.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 text-slate-400 mx-auto flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-300">
                    Belum ada peserta yang mengisi presensi
                  </p>
                  <p className="text-xs text-slate-500">
                    Daftar akan terisi otomatis secara real-time saat peserta memindai QR.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {attendees.map((attendee, index) => {
                    const dt = new Date(attendee.createdAt);
                    const timeLabel = Number.isNaN(dt.getTime())
                      ? '-'
                      : dt.toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: 'Asia/Jakarta',
                        });
                    return (
                      <div
                        key={attendee.id}
                        className="py-3 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0">
                            {attendees.length - index}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">
                              {attendee.fullName || '-'}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {attendee.agency || 'Instansi tidak diisi'}
                              {attendee.position ? ` • ${attendee.position}` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-xs font-mono font-semibold text-emerald-300 shrink-0">
                          {timeLabel} WIB
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-white/10 bg-white/[0.03] flex items-center justify-between gap-3 text-[11px] text-slate-400">
              <span>Memperbarui otomatis setiap 5 detik (data sensitif disembunyikan)</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
