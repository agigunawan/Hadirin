import { useState } from 'react';
import {
  Download,
  Edit,
  ExternalLink,
  FileText,
  Monitor,
  PenTool,
  Plus,
  QrCode,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  PimpinanModal,
  type PimpinanModalTarget,
  type SignatoryOption,
} from '@/components/PimpinanModal';
import {
  EVENT_STATUS_BADGE_CLASSES,
  EVENT_STATUS_LABELS,
  type EventStatus,
} from '@/lib/enums';

export interface TimKerjaEventRow {
  id: string;
  title: string;
  roomName: string;
  eventDate: string;
  timeRange: string;
  workUnit: string;
  status: EventStatus;
  rejectionNote: string | null;
  qrToken: string;
  attendeeCount: number;
  pimpinanName: string | null;
  pimpinanNip: string | null;
  pimpinanPosition: string | null;
  pimpinanDateText: string | null;
  pimpinanSignature: string | null;
}

interface TimKerjaEventsManagerProps {
  events: TimKerjaEventRow[];
  signatories: SignatoryOption[];
  isSuperAdmin: boolean;
  workUnits: string[];
  filters: {
    search: string;
    status: string;
    workUnit: string;
  };
  page: number;
  totalPages: number;
}

export function TimKerjaEventsManager({
  events,
  signatories,
  isSuperAdmin,
  workUnits,
  filters,
  page,
  totalPages,
}: TimKerjaEventsManagerProps) {
  const [pimpinanTarget, setPimpinanTarget] = useState<PimpinanModalTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TimKerjaEventRow | null>(null);

  const buildPageUrl = (targetPage: number) => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.status) params.set('status', filters.status);
    if (filters.workUnit) params.set('work_unit', filters.workUnit);
    params.set('page', String(targetPage));
    return `/admin-tim-kerja/events?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
            Daftar Kegiatan
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Ajukan jadwal rapat, tayangkan QR Display Mode, dan pantau kehadiran Peserta.
          </p>
        </div>
        <a
          href="/admin-tim-kerja/events/create"
          className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-lg bg-primary hover:bg-[#065f46] text-primary-foreground text-sm font-semibold transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Ajukan Kegiatan Baru
        </a>
      </div>

      <Card className="py-0">
        <CardContent className="p-4">
          <form method="GET" action="/admin-tim-kerja/events" className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                name="search"
                defaultValue={filters.search}
                placeholder="Cari judul kegiatan, tim kerja, atau ruang rapat..."
                className="pl-10"
              />
            </div>

            <select
              name="status"
              defaultValue={filters.status}
              className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            >
              <option value="">Semua Status</option>
              <option value="PENDING">Menunggu Persetujuan</option>
              <option value="APPROVED">Disetujui (Dibuka)</option>
              <option value="REJECTED">Ditolak</option>
              <option value="CLOSED">Ditutup</option>
            </select>

            {isSuperAdmin && workUnits.length > 0 && (
              <select
                name="work_unit"
                defaultValue={filters.workUnit}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">Semua Tim Kerja</option>
                {workUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            )}

            <Button type="submit" variant="outline" className="cursor-pointer">
              Filter
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="md:hidden space-y-3">
        {events.length === 0 ? (
          <Card className="py-0">
            <div className="py-10 px-4 text-center text-sm text-muted-foreground">
              Belum ada kegiatan yang sesuai dengan filter.
            </div>
          </Card>
        ) : (
          events.map((ev) => {
            const canDelete = isSuperAdmin || ev.status === 'PENDING' || ev.status === 'REJECTED';
            return (
              <Card key={ev.id} className="py-0">
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-foreground">{ev.title}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {ev.roomName} — <span className="font-mono">{ev.eventDate}</span> ({ev.timeRange})
                      </div>
                      <div className="text-xs font-medium text-primary mt-1">{ev.workUnit}</div>
                    </div>
                    <Badge variant="outline" className={EVENT_STATUS_BADGE_CLASSES[ev.status]}>
                      {EVENT_STATUS_LABELS[ev.status]}
                    </Badge>
                  </div>

                  {ev.status === 'REJECTED' && ev.rejectionNote && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200">
                      <strong>Alasan ditolak:</strong> {ev.rejectionNote}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                    {ev.status === 'APPROVED' && (
                      <>
                        <a
                          href={`/display/${encodeURIComponent(ev.qrToken)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md bg-foreground text-background text-xs font-medium"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Display
                        </a>
                        <a
                          href={`/presensi/${encodeURIComponent(ev.qrToken)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-border bg-card text-xs font-medium"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Form
                        </a>
                      </>
                    )}

                    <a
                      href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-border bg-card text-xs font-medium"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      Monitor ({ev.attendeeCount})
                    </a>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPimpinanTarget(ev)}
                      className="text-xs cursor-pointer"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      Pimpinan
                    </Button>

                    <a
                      href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/edit`}
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-border bg-card text-xs font-medium"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Ubah
                    </a>

                    <a
                      href={`/api/events/${encodeURIComponent(ev.id)}/export-excel`}
                      data-astro-reload
                      data-astro-prefetch="false"
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-primary/20 text-primary bg-accent text-xs font-medium"
                    >
                      <Download className="w-3.5 h-3.5" />
                      XLSX
                    </a>

                    <a
                      href={`/api/events/${encodeURIComponent(ev.id)}/export-pdf`}
                      data-astro-reload
                      data-astro-prefetch="false"
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-destructive/20 text-destructive bg-red-50 text-xs font-medium dark:bg-red-950/40"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      PDF
                    </a>

                    {canDelete && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(ev)}
                        aria-label={`Hapus ${ev.title}`}
                        className="text-destructive border-destructive/20 hover:bg-destructive/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <Card className="hidden md:block overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60">
              <TableHead>Kegiatan &amp; Jadwal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Peserta</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground text-sm">
                  Belum ada kegiatan yang sesuai dengan filter.
                </TableCell>
              </TableRow>
            ) : (
              events.map((ev) => {
                const canDelete = isSuperAdmin || ev.status === 'PENDING' || ev.status === 'REJECTED';
                return (
                  <TableRow key={ev.id}>
                    <TableCell className="align-top max-w-md whitespace-normal">
                      <div className="font-semibold text-foreground">{ev.title}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {ev.roomName} — <span className="font-mono">{ev.eventDate}</span> ({ev.timeRange})
                      </div>
                      <div className="text-xs font-medium text-primary mt-1">
                        {ev.workUnit}
                      </div>
                      {ev.status === 'REJECTED' && ev.rejectionNote && (
                        <div className="mt-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200">
                          <strong>Alasan ditolak:</strong> {ev.rejectionNote}
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="align-top">
                      <Badge
                        variant="outline"
                        className={EVENT_STATUS_BADGE_CLASSES[ev.status]}
                      >
                        {EVENT_STATUS_LABELS[ev.status]}
                      </Badge>
                    </TableCell>

                    <TableCell className="align-top text-center">
                      <a
                        href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted hover:bg-accent text-foreground text-xs font-semibold font-mono"
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        {ev.attendeeCount}
                      </a>
                    </TableCell>

                    <TableCell className="align-top text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {ev.status === 'APPROVED' && (
                          <>
                            <a
                              href={`/display/${encodeURIComponent(ev.qrToken)}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Display Mode Proyektor"
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md bg-foreground text-background text-xs font-medium hover:opacity-90"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              Display
                            </a>
                            <a
                              href={`/presensi/${encodeURIComponent(ev.qrToken)}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Buka Form Presensi"
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-border bg-card text-xs font-medium hover:bg-muted"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Form
                            </a>
                          </>
                        )}

                        <a
                          href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-border bg-card text-xs font-medium hover:bg-muted"
                        >
                          <Monitor className="w-3.5 h-3.5" />
                          Monitor
                        </a>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPimpinanTarget(ev)}
                          className="text-xs cursor-pointer"
                        >
                          <PenTool className="w-3.5 h-3.5" />
                          Pimpinan
                        </Button>

                        <a
                          href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/edit`}
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-border bg-card text-xs font-medium hover:bg-muted"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Ubah
                        </a>

                        <a
                          href={`/api/events/${encodeURIComponent(ev.id)}/export-excel`}
                          data-astro-reload
                          data-astro-prefetch="false"
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-primary/20 text-primary bg-accent text-xs font-medium hover:bg-accent/70"
                        >
                          <Download className="w-3.5 h-3.5" />
                          XLSX
                        </a>

                        <a
                          href={`/api/events/${encodeURIComponent(ev.id)}/export-pdf`}
                          data-astro-reload
                          data-astro-prefetch="false"
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-destructive/20 text-destructive bg-red-50 text-xs font-medium hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/60"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PDF
                        </a>

                        {canDelete && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteTarget(ev)}
                            aria-label={`Hapus ${ev.title}`}
                            className="text-destructive border-destructive/20 hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {totalPages > 1 && (
        <div className="px-4 py-3 rounded-xl border border-border bg-card flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <a
                href={buildPageUrl(page - 1)}
                className="px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-medium"
              >
                Sebelumnya
              </a>
            )}
            {page < totalPages && (
              <a
                href={buildPageUrl(page + 1)}
                className="px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-medium"
              >
                Berikutnya
              </a>
            )}
          </div>
        </div>
      )}

      <PimpinanModal
        event={pimpinanTarget}
        signatories={signatories}
        onClose={() => setPimpinanTarget(null)}
        onSaved={() => {
          setPimpinanTarget(null);
          const url = new URL(window.location.href);
          url.searchParams.set('success', 'Pengesahan pimpinan kegiatan berhasil disimpan.');
          window.location.assign(url.toString());
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Kegiatan"
        description={`Kegiatan "${deleteTarget?.title ?? ''}" akan dihapus. Lanjutkan?`}
        actionUrl="/admin-tim-kerja/events"
        hiddenFields={{
          _action: 'delete',
          event_id: deleteTarget?.id ?? '',
        }}
      />
    </div>
  );
}
