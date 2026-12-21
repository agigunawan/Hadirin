import { useState } from 'react';
import {
  Check,
  Download,
  FileText,
  Monitor,
  PenTool,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
  const [rejectionNote, setRejectionNote] = useState('');
  const [pimpinanTarget, setPimpinanTarget] = useState<PimpinanModalTarget | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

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
      } else {
        window.alert(json.message ?? 'Gagal mengubah status kegiatan.');
      }
    } catch {
      window.alert('Kesalahan jaringan saat mengubah status.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Verifikasi & Kelola Kegiatan
        </h1>
        <p className="text-sm text-slate-500">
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
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </a>
          );
        })}
      </div>

      <Card className="rounded-3xl border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="font-bold">Kegiatan & Pengaju</TableHead>
              <TableHead className="font-bold">Status & Sesi</TableHead>
              <TableHead className="font-bold text-center">Peserta</TableHead>
              <TableHead className="font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-sm text-slate-500">
                  Tidak ada kegiatan pada kategori ini.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell className="align-top max-w-md">
                    <div className="font-bold text-slate-900">{ev.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {ev.roomName} • {ev.eventDate} • {ev.timeRange}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                      {ev.workUnit} ({ev.creatorName})
                    </div>
                    {ev.status === 'REJECTED' && ev.rejectionNote && (
                      <div className="mt-2 p-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                        <strong>Alasan Ditolak:</strong> {ev.rejectionNote}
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
                        <span className="text-xs font-medium text-slate-600">
                          {ev.status === 'APPROVED' ? 'Dibuka' : 'Ditutup'}
                        </span>
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="align-top text-center">
                    <a
                      href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-800 text-xs font-bold"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      {ev.attendeeCount}
                    </a>
                  </TableCell>

                  <TableCell className="align-top text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {ev.status === 'PENDING' && (
                        <>
                          <form method="POST" action="/super-admin/events">
                            <input type="hidden" name="_action" value="approve" />
                            <input type="hidden" name="event_id" value={ev.id} />
                            <Button
                              type="submit"
                              size="sm"
                              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 mr-1" />
                              Setujui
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
                            className="h-8 px-3 rounded-lg text-rose-600 border-rose-200 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5 mr-1" />
                            Tolak
                          </Button>
                        </>
                      )}

                      {ev.status === 'APPROVED' && (
                        <a
                          href={`/display/${encodeURIComponent(ev.qrToken)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-slate-900 text-white text-xs font-semibold"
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
                        className="h-8 px-2.5 rounded-lg text-xs cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5 mr-1" />
                        Pimpinan
                      </Button>

                      <a
                        href={`/api/events/${encodeURIComponent(ev.id)}/export-excel`}
                        data-astro-reload
                        className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50 text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        XLSX
                      </a>

                      <a
                        href={`/api/events/${encodeURIComponent(ev.id)}/export-pdf`}
                        data-astro-reload
                        className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-rose-200 text-rose-700 bg-rose-50 text-xs font-semibold"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        PDF
                      </a>

                      <form
                        method="POST"
                        action="/super-admin/events"
                        onSubmit={(e) => {
                          if (!window.confirm(`Hapus permanen kegiatan "${ev.title}"?`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="event_id" value={ev.id} />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 rounded-lg text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={rejectTarget !== null} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Tolak Pengajuan Kegiatan</DialogTitle>
          </DialogHeader>
          <form method="POST" action="/super-admin/events" className="space-y-4">
            <input type="hidden" name="_action" value="reject" />
            <input type="hidden" name="event_id" value={rejectTarget?.id ?? ''} />
            <p className="text-xs text-slate-600">
              Tuliskan alasan penolakan untuk <strong>{rejectTarget?.title}</strong>:
            </p>
            <Textarea
              name="rejection_note"
              required
              rows={3}
              value={rejectionNote}
              onChange={(e) => setRejectionNote(e.target.value)}
              placeholder="Contoh: Ruang rapat bentrok dengan rapat pimpinan..."
              className="rounded-xl"
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                className="rounded-xl font-bold cursor-pointer"
              >
                Konfirmasi Tolak
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <PimpinanModal
        event={pimpinanTarget}
        signatories={signatories}
        onClose={() => setPimpinanTarget(null)}
        onSaved={() => {
          setPimpinanTarget(null);
          window.location.reload();
        }}
      />
    </div>
  );
}
