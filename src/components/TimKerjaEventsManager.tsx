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
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Daftar Kegiatan
          </h1>
          <p className="text-sm text-slate-500">
            Ajukan jadwal rapat, tayangkan QR Display Mode, dan pantau kehadiran peserta.
          </p>
        </div>
        <a
          href="/admin-tim-kerja/events/create"
          className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajukan Kegiatan Baru
        </a>
      </div>

      <Card className="rounded-3xl border-slate-200">
        <CardContent className="p-4">
          <form method="GET" action="/admin-tim-kerja/events" className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                name="search"
                defaultValue={filters.search}
                placeholder="Cari judul kegiatan, tim kerja, atau ruang rapat..."
                className="pl-10 h-10 rounded-xl"
              />
            </div>

            <select
              name="status"
              defaultValue={filters.status}
              className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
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
                className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">Semua Tim Kerja</option>
                {workUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            )}

            <Button type="submit" variant="outline" className="h-10 rounded-xl cursor-pointer">
              Filter
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="font-bold">Kegiatan & Jadwal</TableHead>
              <TableHead className="font-bold">Status</TableHead>
              <TableHead className="font-bold text-center">Peserta</TableHead>
              <TableHead className="font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-slate-500 text-sm">
                  Belum ada kegiatan yang sesuai dengan filter.
                </TableCell>
              </TableRow>
            ) : (
              events.map((ev) => {
                const canDelete = isSuperAdmin || ev.status === 'PENDING' || ev.status === 'REJECTED';
                return (
                  <TableRow key={ev.id}>
                    <TableCell className="align-top max-w-md">
                      <div className="font-bold text-slate-900">{ev.title}</div>
                      <div className="text-xs text-slate-500 mt-1">
                        {ev.roomName} • {ev.eventDate} • {ev.timeRange}
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                        {ev.workUnit}
                      </div>
                      {ev.status === 'REJECTED' && ev.rejectionNote && (
                        <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                          <strong>Alasan Ditolak:</strong> {ev.rejectionNote}
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="align-top">
                      <Badge
                        variant="outline"
                        className={`rounded-full font-semibold ${EVENT_STATUS_BADGE_CLASSES[ev.status]}`}
                      >
                        {EVENT_STATUS_LABELS[ev.status]}
                      </Badge>
                    </TableCell>

                    <TableCell className="align-top text-center">
                      <a
                        href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 text-xs font-bold"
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
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              Display
                            </a>
                            <a
                              href={`/presensi/${encodeURIComponent(ev.qrToken)}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Buka Form Presensi"
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Form
                            </a>
                          </>
                        )}

                        <a
                          href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/monitor`}
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                        >
                          <Monitor className="w-3.5 h-3.5" />
                          Monitor
                        </a>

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
                          href={`/admin-tim-kerja/events/${encodeURIComponent(ev.id)}/edit`}
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Ubah
                        </a>

                        <a
                          href={`/api/events/${encodeURIComponent(ev.id)}/export-excel`}
                          data-astro-reload
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50 text-xs font-semibold hover:bg-emerald-100"
                        >
                          <Download className="w-3.5 h-3.5" />
                          XLSX
                        </a>

                        <a
                          href={`/api/events/${encodeURIComponent(ev.id)}/export-pdf`}
                          data-astro-reload
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-rose-200 text-rose-700 bg-rose-50 text-xs font-semibold hover:bg-rose-100"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PDF
                        </a>

                        {canDelete && (
                          <form
                            method="POST"
                            action="/admin-tim-kerja/events"
                            onSubmit={(e) => {
                              if (!window.confirm(`Hapus kegiatan "${ev.title}"?`)) {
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
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Halaman {page} dari {totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <a
                  href={buildPageUrl(page - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold"
                >
                  Sebelumnya
                </a>
              )}
              {page < totalPages && (
                <a
                  href={buildPageUrl(page + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold"
                >
                  Berikutnya
                </a>
              )}
            </div>
          </div>
        )}
      </Card>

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
