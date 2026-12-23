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
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
          Dasbor Utama Super Admin
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Ringkasan presensi, antrean verifikasi kegiatan, dan okupansi ruang rapat hari ini.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="py-0">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-accent border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">Total Kegiatan</div>
              <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-0.5">
                {stats.totalEvents}
              </div>
              <div className="text-xs text-primary font-medium mt-0.5">
                {stats.approvedEvents} aktif dibuka
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 dark:bg-amber-950/50 dark:border-amber-800/60 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">Menunggu Verifikasi</div>
              <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-0.5">
                {stats.pendingEvents}
              </div>
              <a
                href="/super-admin/events?status=PENDING"
                className="text-xs text-amber-700 dark:text-amber-300 font-medium hover:underline mt-0.5 inline-block"
              >
                Buka antrean
              </a>
            </div>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-muted border border-border text-foreground flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">Total Peserta Hadir</div>
              <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-0.5">
                {stats.totalAttendees.toLocaleString('id-ID')}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Tercatat terpusat</div>
            </div>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <Smile className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">Evaluasi Kegiatan</div>
              <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-0.5">
                {stats.totalEvaluations}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Masukan peserta tercatat
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="py-0 gap-0">
        <CardHeader className="px-5 py-4 border-b border-border flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base font-bold">
              Okupansi Ruang Rapat Hari Ini
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Pilih ruang rapat untuk melihat jadwal dan rincian kegiatan hari ini.
            </p>
          </div>
          <a
            href="/super-admin/rooms"
            className="text-xs font-semibold text-primary hover:underline shrink-0"
          >
            Kelola Ruang Rapat
          </a>
        </CardHeader>
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {roomsData.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => setSelectedRoom(room)}
              className="text-left p-4 rounded-lg border border-border bg-card hover:border-primary/50 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-foreground min-w-0">
                  <Building2 className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">{room.name}</span>
                </div>
                <Badge
                  variant="outline"
                  className={
                    room.events.length > 0
                      ? 'bg-accent text-accent-foreground border-primary/20'
                      : 'bg-muted text-muted-foreground'
                  }
                >
                  {room.events.length} Kegiatan
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground mt-1.5">
                Kapasitas: {room.capacity ?? '-'} orang
              </div>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card className="py-0 gap-0 overflow-hidden">
        <CardHeader className="px-5 py-4 border-b border-border flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base font-bold">10 Kegiatan Terkini</CardTitle>
          <a
            href="/super-admin/events"
            className="text-xs font-semibold text-primary hover:underline shrink-0"
          >
            Lihat Semua
          </a>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-border">
          {recentEvents.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              Belum ada kegiatan tercatat.
            </div>
          ) : (
            recentEvents.map((ev) => (
              <div
                key={ev.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-semibold text-foreground truncate">{ev.title}</div>
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{ev.roomName}</span>
                    <span className="font-mono">{ev.eventDate}</span>
                    <span className="font-mono">{ev.formattedTime}</span>
                    <span>{ev.workUnit}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <Badge variant="outline" className={EVENT_STATUS_BADGE_CLASSES[ev.status]}>
                    {EVENT_STATUS_LABELS[ev.status]}
                  </Badge>
                  <span className="text-xs font-medium text-foreground px-2.5 py-1 rounded-md bg-muted border border-border font-mono">
                    {ev.attendeesCount} hadir
                  </span>
                  <a
                    href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                    className="p-2 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground"
                    title="Monitor Peserta"
                    aria-label={`Monitor peserta ${ev.title}`}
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              {selectedRoom?.name}
            </DialogTitle>
          </DialogHeader>
          {selectedRoom && (
            <div className="space-y-3">
              {selectedRoom.events.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  Tidak ada jadwal kegiatan di ruang rapat ini hari ini.
                </p>
              ) : (
                selectedRoom.events.map((ev) => (
                  <div key={ev.id} className="p-3.5 rounded-lg bg-muted/50 border border-border space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-foreground">{ev.title}</span>
                      <Badge variant="outline" className={EVENT_STATUS_BADGE_CLASSES[ev.status]}>
                        {EVENT_STATUS_LABELS[ev.status]}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      <span className="font-mono">{ev.formattedTime}</span> — {ev.workUnit} ({ev.creatorName})
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-primary">
                        {ev.attendeesCount} peserta hadir
                      </span>
                      <a
                        href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                        className="text-xs font-semibold text-foreground hover:underline"
                      >
                        Buka Monitor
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
