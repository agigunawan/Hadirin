import { useCallback, useState } from 'react';
import {
  Check,
  Download,
  FileText,
  Loader2,
  Monitor,
  PenTool,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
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
import { toast } from '@/lib/toast';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

export interface SuperAdminEventRow extends PimpinanModalTarget {
  roomName: string;
  eventDate: string;
  timeRange: string;
  workUnit: string;
  creatorName: string;
  status: EventStatus;
  rejectionNote: string | null;
  qrToken: string;
  attendeeCount: number;
}

interface SuperAdminEventsManagerProps {
  events: SuperAdminEventRow[];
  signatories: SignatoryOption[];
  statusFilter: string;
}

const TABS = [
  { key: '', label: 'Semua' },
  { key: 'PENDING', label: 'Menunggu' },
  { key: 'APPROVED', label: 'Disetujui' },
  { key: 'REJECTED', label: 'Ditolak' },
  { key: 'CLOSED', label: 'Ditutup' },
];

export function SuperAdminEventsManager({
  events: initialEvents,
  signatories,
  statusFilter,
}: SuperAdminEventsManagerProps) {
  const [rows, setRows] = useState(initialEvents);
  const [rejectTarget, setRejectTarget] = useState<SuperAdminEventRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SuperAdminEventRow | null>(null);
  const [rejectionNote, setRejectionNote] = useState('');
  const [pimpinanTarget, setPimpinanTarget] = useState<PimpinanModalTarget | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const resetSubmitting = useCallback(() => {
    setApprovingId(null);
    setRejecting(false);
  }, []);
  usePageshowReset(resetSubmitting);

  const handleToggleStatus = async (ev: SuperAdminEventRow) => {
    setTogglingId(ev.id);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(ev.id)}/toggle-status`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
      });
      const json = (await res.json()) as {
        success?: boolean;
        status?: EventStatus;
        message?: string;
      };
      if (res.ok && json.success && json.status) {
        setRows((prev) =>
          prev.map((item) =>
            item.id === ev.id ? { ...item, status: json.status! } : item
          )
        );
        toast.success(
          json.status === 'APPROVED'
            ? 'Sesi presensi berhasil dibuka.'
            : 'Sesi presensi berhasil ditutup.'
        );
      } else {
        toast.error(json.message ?? 'Gagal mengubah status kegiatan.');
      }
    } catch {
      toast.error('Kesalahan jaringan saat mengubah status.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
          Verifikasi &amp; Kelola Kegiatan
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Persetujuan pengajuan ruang rapat, kontrol buka/tutup presensi, dan pengesahan SPJ.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = statusFilter === tab.key;
          const href = tab.key
            ? `/super-admin/events?status=${encodeURIComponent(tab.key)}`
            : '/super-admin/events';
          return (
            <a
              key={tab.key || 'all'}
              href={href}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
              }`}
            >
              {tab.label}
            </a>
          );
        })}
      </div>

      <div className="md:hidden space-y-3">
        {rows.length === 0 ? (
          <Card className="py-0">
            <div className="py-10 px-4 text-center text-sm text-muted-foreground">
              Tidak ada kegiatan pada kategori ini.
            </div>
          </Card>
        ) : (
          rows.map((ev) => (
            <Card key={ev.id} className="py-0">
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground">{ev.title}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {ev.roomName} — <span className="font-mono">{ev.eventDate}</span> ({ev.timeRange})
                    </div>
                    <div className="text-xs font-medium text-primary mt-1">
                      {ev.workUnit} ({ev.creatorName})
                    </div>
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                  {(ev.status === 'APPROVED' || ev.status === 'CLOSED') ? (
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={ev.status === 'APPROVED'}
                        disabled={togglingId === ev.id}
                        onCheckedChange={() => handleToggleStatus(ev)}
                      />
                      <span className="text-xs font-medium text-muted-foreground">
                        {ev.status === 'APPROVED' ? 'Dibuka' : 'Ditutup'}
                      </span>
                    </div>
                  ) : (
                    <span />
                  )}

                  <a
                    href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-muted text-foreground text-xs font-semibold"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    {ev.attendeeCount} Peserta
                  </a>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                  {ev.status === 'PENDING' && (
                    <>
                      <form
                        method="POST"
                        action="/super-admin/events"
                        onSubmit={() => setApprovingId(ev.id)}
                      >
                        <input type="hidden" name="_action" value="approve" />
                        <input type="hidden" name="event_id" value={ev.id} />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={approvingId === ev.id}
                          className="cursor-pointer"
                        >
                          {approvingId === ev.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          {approvingId === ev.id ? 'Menyetujui...' : 'Setujui'}
                        </Button>
                      </form>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRejectionNote('');
                          setRejectTarget(ev);
                        }}
                        className="text-destructive border-destructive/20 hover:bg-destructive/10 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Tolak
                      </Button>
                    </>
                  )}
                  {ev.status === 'APPROVED' && (
                    <a
                      href={`/display/${encodeURIComponent(ev.qrToken)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md bg-foreground text-background text-xs font-medium"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Display
                    </a>
                  )}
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
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Card className="hidden md:block overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60">
              <TableHead>Kegiatan &amp; Pengaju</TableHead>
              <TableHead>Status &amp; Sesi</TableHead>
              <TableHead className="text-center">Peserta</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-sm text-muted-foreground">
                  Tidak ada kegiatan pada kategori ini.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell className="align-top max-w-md whitespace-normal">
                    <div className="font-semibold text-foreground">{ev.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {ev.roomName} — <span className="font-mono">{ev.eventDate}</span> ({ev.timeRange})
                    </div>
                    <div className="text-xs font-medium text-primary mt-1">
                      {ev.workUnit} ({ev.creatorName})
                    </div>
                    {ev.status === 'REJECTED' && ev.rejectionNote && (
                      <div className="mt-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200">
                        <strong>Alasan ditolak:</strong> {ev.rejectionNote}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="align-top space-y-2">
                    <Badge variant="outline" className={EVENT_STATUS_BADGE_CLASSES[ev.status]}>
                      {EVENT_STATUS_LABELS[ev.status]}
                    </Badge>

                    {(ev.status === 'APPROVED' || ev.status === 'CLOSED') && (
                      <div className="flex items-center gap-2 pt-1">
                        <Switch
                          checked={ev.status === 'APPROVED'}
                          disabled={togglingId === ev.id}
                          onCheckedChange={() => handleToggleStatus(ev)}
                        />
                        <span className="text-xs font-medium text-muted-foreground">
                          {ev.status === 'APPROVED' ? 'Dibuka' : 'Ditutup'}
                        </span>
                      </div>
                    )}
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
                      {ev.status === 'PENDING' && (
                        <>
                          <form
                            method="POST"
                            action="/super-admin/events"
                            onSubmit={() => setApprovingId(ev.id)}
                          >
                            <input type="hidden" name="_action" value="approve" />
                            <input type="hidden" name="event_id" value={ev.id} />
                            <Button
                              type="submit"
                              size="sm"
                              disabled={approvingId === ev.id}
                              className="text-xs cursor-pointer"
                            >
                              {approvingId === ev.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              {approvingId === ev.id ? 'Menyetujui...' : 'Setujui'}
                            </Button>
                          </form>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRejectionNote('');
                              setRejectTarget(ev);
                            }}
                            className="text-destructive border-destructive/20 hover:bg-destructive/10 text-xs cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            Tolak
                          </Button>
                        </>
                      )}

                      {ev.status === 'APPROVED' && (
                        <a
                          href={`/display/${encodeURIComponent(ev.qrToken)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md bg-foreground text-background text-xs font-medium"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Display
                        </a>
                      )}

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
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={rejectTarget !== null} onOpenChange={(o) => !rejecting && !o && setRejectTarget(null)}>
        <DialogContent className="max-w-md" showCloseButton={!rejecting}>
          <DialogHeader>
            <DialogTitle>Tolak Pengajuan Kegiatan</DialogTitle>
          </DialogHeader>
          <form
            method="POST"
            action="/super-admin/events"
            onSubmit={() => setRejecting(true)}
            className="space-y-4"
          >
            <input type="hidden" name="_action" value="reject" />
            <input type="hidden" name="event_id" value={rejectTarget?.id ?? ''} />
            <p className="text-sm text-muted-foreground">
              Tuliskan alasan penolakan untuk <strong className="text-foreground">{rejectTarget?.title}</strong>:
            </p>
            <Textarea
              name="rejection_note"
              required
              rows={3}
              value={rejectionNote}
              onChange={(e) => setRejectionNote(e.target.value)}
              placeholder="Contoh: Ruang rapat bentrok dengan rapat pimpinan"
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={rejecting}
                onClick={() => setRejectTarget(null)}
                className="cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={rejecting}
                className="cursor-pointer"
              >
                {rejecting && <Loader2 className="w-4 h-4 animate-spin" />}
                {rejecting ? 'Memproses...' : 'Konfirmasi Tolak'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Kegiatan Permanen"
        description={`Kegiatan "${deleteTarget?.title ?? ''}" beserta daftar hadirnya akan dihapus permanen. Lanjutkan?`}
        actionUrl="/super-admin/events"
        hiddenFields={{
          _action: 'delete',
          event_id: deleteTarget?.id ?? '',
        }}
      />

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
    </div>
  );
}
