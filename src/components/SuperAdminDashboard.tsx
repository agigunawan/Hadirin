import { useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Smile,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  EVENT_STATUS_BADGE_CLASSES,
  EVENT_STATUS_LABELS,
  type EventStatus,
} from '@/lib/enums';

export interface DashboardRoomEvent {
  id: string;
  title: string;
  workUnit: string;
  creatorName: string;
  formattedTime: string;
  status: EventStatus;
  attendeesCount: number;
}

export interface DashboardRoomData {
  id: string;
  name: string;
  capacity: number | null;
  events: DashboardRoomEvent[];
}

export interface DashboardRecentEvent {
  id: string;
  title: string;
  roomName: string;
  eventDate: string;
  formattedTime: string;
  workUnit: string;
  status: EventStatus;
  attendeesCount: number;
}

interface SuperAdminDashboardProps {
  stats: {
    totalEvents: number;
    pendingEvents: number;
    approvedEvents: number;
    totalAttendees: number;
    totalEvaluations: number;
    ikmPercentage: number;
  };
  recentEvents: DashboardRecentEvent[];
  roomsData: DashboardRoomData[];
}

export function SuperAdminDashboard({
  stats,
  recentEvents,
  roomsData,
}: SuperAdminDashboardProps) {
  const [selectedRoom, setSelectedRoom] = useState<DashboardRoomData | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Dasbor Utama Super Admin
        </h1>
        <p className="text-sm text-slate-500">
          Ringkasan presensi, antrean verifikasi kegiatan, dan okupansi ruang rapat hari ini.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">Total Kegiatan</div>
              <div className="text-2xl font-black text-slate-900">{stats.totalEvents}</div>
              <div className="text-[11px] text-emerald-700 font-semibold">
                {stats.approvedEvents} aktif dibuka
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">Menunggu Verifikasi</div>
              <div className="text-2xl font-black text-slate-900">{stats.pendingEvents}</div>
              <a
                href="/super-admin/events?status=PENDING"
                className="text-[11px] text-amber-700 font-semibold hover:underline"
              >
                Buka antrean →
              </a>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">Total Peserta Hadir</div>
              <div className="text-2xl font-black text-slate-900">
                {stats.totalAttendees.toLocaleString('id-ID')}
              </div>
              <div className="text-[11px] text-slate-500">Tercatat terpusat</div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Smile className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">Indeks Kepuasan (IKM)</div>
              <div className="text-2xl font-black text-slate-900">{stats.ikmPercentage}%</div>
              <div className="text-[11px] text-slate-500">
                Dari {stats.totalEvaluations} responden
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-slate-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg font-extrabold">
              Okupansi Ruang Rapat Hari Ini
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik ruangan untuk melihat jadwal dan rincian kegiatan hari ini.
            </p>
          </div>
          <a
            href="/super-admin/rooms"
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Kelola Ruang Rapat →
          </a>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {roomsData.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => setSelectedRoom(room)}
              className="text-left p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{room.name}</span>
                </div>
                <Badge
                  variant="outline"
                  className={
                    room.events.length > 0
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }
                >
                  {room.events.length} Kegiatan
                </Badge>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Kapasitas: {room.capacity ?? '-'} orang
              </div>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card className="rounded-3xl border-slate-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-extrabold">10 Kegiatan Terkini</CardTitle>
          <a
            href="/super-admin/events"
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Lihat Semua →
          </a>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentEvents.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500">
              Belum ada kegiatan tercatat.
            </div>
          ) : (
            recentEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-4 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{ev.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {ev.roomName} • {ev.eventDate} • {ev.formattedTime} • {ev.workUnit}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className={EVENT_STATUS_BADGE_CLASSES[ev.status]}>
                    {EVENT_STATUS_LABELS[ev.status]}
                  </Badge>
                  <span className="text-xs font-bold text-slate-700 px-2.5 py-1 rounded-full bg-slate-100">
                    {ev.attendeesCount} hadir
                  </span>
                  <a
                    href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                    title="Monitor Peserta"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={selectedRoom !== null} onOpenChange={(o) => !o && setSelectedRoom(null)}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {selectedRoom?.name}
            </DialogTitle>
          </DialogHeader>
          {selectedRoom && (
            <div className="space-y-3">
              {selectedRoom.events.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  Tidak ada jadwal kegiatan di ruangan ini hari ini.
                </p>
              ) : (
                selectedRoom.events.map((ev) => (
                  <div key={ev.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900">{ev.title}</span>
                      <Badge variant="outline" className={EVENT_STATUS_BADGE_CLASSES[ev.status]}>
                        {EVENT_STATUS_LABELS[ev.status]}
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-500">
                      {ev.formattedTime} • {ev.workUnit} ({ev.creatorName})
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-emerald-700">
                        {ev.attendeesCount} peserta hadir
                      </span>
                      <a
                        href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                        className="text-xs font-bold text-slate-700 hover:underline"
                      >
                        Buka Monitor →
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
