import { useCallback, useState } from 'react';
import {
  Camera,
  Download,
  Edit,
  Eye,
  FileText,
  Loader2,
  Plus,
  QrCode,
  Trash2,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SignatureCanvas } from '@/components/SignatureCanvas';
import { SwafotoCapture } from '@/components/SwafotoCapture';
import type { ResolvedConfigFields } from '@/lib/config-fields';
import { IKM_RATING_META, type EventStatus, type IkmRating } from '@/lib/enums';
import { toast } from '@/lib/toast';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

export interface AttendeeRow {
  id: string;
  fullName: string | null;
  agency: string | null;
  isInternal: boolean;
  gender: string | null;
  nipOrId: string | null;
  position: string | null;
  phone: string | null;
  address: string | null;
  bankName: string | null;
  bankAccountNo: string | null;
  bankAccountName: string | null;
  coordinates: string | null;
  swafotoData: string | null;
  signatureData: string;
  createdAt: string;
  evaluationRating: IkmRating | null;
  evaluationFeedback: string | null;
}

interface AttendeeMonitorManagerProps {
  event: {
    id: string;
    title: string;
    roomName: string;
    eventDate: string;
    timeRange: string;
    workUnit: string;
    status: EventStatus;
    qrToken: string;
  };
  configFields: ResolvedConfigFields;
  attendees: AttendeeRow[];
  totalCount: number;
  page: number;
  totalPages: number;
}

export function AttendeeMonitorManager({
  event,
  configFields,
  attendees,
  totalCount,
  page,
  totalPages,
}: AttendeeMonitorManagerProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<AttendeeRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttendeeRow | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [modalError, setModalError] = useState('');
  const [previewSig, setPreviewSig] = useState<AttendeeRow | null>(null);
  const [previewSwafoto, setPreviewSwafoto] = useState<AttendeeRow | null>(null);

  const resetSubmitting = useCallback(() => setSubmittingModal(false), []);
  usePageshowReset(resetSubmitting);

  const [fullName, setFullName] = useState('');
  const [nipOrId, setNipOrId] = useState('');
  const [isInternal, setIsInternal] = useState(true);
  const [gender, setGender] = useState('LAKI_LAKI');
  const [agency, setAgency] = useState('');
  const [position, setPosition] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [coordinates, setCoordinates] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [swafotoData, setSwafotoData] = useState('');
  const [signatureData, setSignatureData] = useState('');

  const openCreate = () => {
    setModalError('');
    setEditing(null);
    setFullName('');
    setNipOrId('');
    setIsInternal(true);
    setGender('LAKI_LAKI');
    setAgency('BBKK Tanjung Priok');
    setPosition('');
    setPhone('');
    setAddress('');
    setCoordinates('');
    setBankName('');
    setBankAccountNo('');
    setBankAccountName('');
    setSwafotoData('');
    setSignatureData('');
    setModalMode('create');
  };

  const openEdit = (row: AttendeeRow) => {
    setModalError('');
    setEditing(row);
    setFullName(row.fullName ?? '');
    setNipOrId(row.nipOrId ?? '');
    setIsInternal(row.isInternal);
    setGender(row.gender ?? 'LAKI_LAKI');
    setAgency(row.agency ?? '');
    setPosition(row.position ?? '');
    setPhone(row.phone ?? '');
    setAddress(row.address ?? '');
    setCoordinates(row.coordinates ?? '');
    setBankName(row.bankName ?? '');
    setBankAccountNo(row.bankAccountNo ?? '');
    setBankAccountName(row.bankAccountName ?? '');
    setSwafotoData(row.swafotoData ?? '');
    setSignatureData('');
    setModalMode('edit');
  };

  const actionUrl = `/admin-tim-kerja/events/${encodeURIComponent(event.id)}/monitor`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium text-primary mb-1">
            <a href="/admin-tim-kerja/events" className="hover:underline">
              Daftar Kegiatan
            </a>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground">Monitor Peserta</span>
          </div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
            {event.title}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {event.roomName} — <span className="font-mono">{event.eventDate}</span> ({event.timeRange}) — Total:{' '}
            <strong className="text-foreground font-mono">{totalCount}</strong> peserta
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {event.status === 'APPROVED' && (
            <a
              href={`/display/${encodeURIComponent(event.qrToken)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90"
            >
              <QrCode className="w-4 h-4" />
              Display QR
            </a>
          )}
          <a
            href={`/api/events/${encodeURIComponent(event.id)}/export-excel`}
            data-astro-reload
            data-astro-prefetch="false"
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-lg bg-accent text-accent-foreground border border-primary/20 text-xs font-semibold hover:bg-accent/70"
          >
            <Download className="w-4 h-4" />
            Export Excel SPJ
          </a>
          <a
            href={`/api/events/${encodeURIComponent(event.id)}/export-pdf`}
            data-astro-reload
            data-astro-prefetch="false"
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-lg bg-red-50 text-destructive border border-destructive/20 text-xs font-semibold hover:bg-red-100"
          >
            <FileText className="w-4 h-4" />
            Export PDF SPJ
          </a>
          <Button
            type="button"
            onClick={openCreate}
            className="text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Peserta
          </Button>
        </div>
      </div>

      <div className="md:hidden space-y-3">
        {attendees.length === 0 ? (
          <Card className="py-0">
            <div className="py-10 px-4 text-center text-sm text-muted-foreground">
              Belum ada peserta yang mengisi daftar hadir pada kegiatan ini.
            </div>
          </Card>
        ) : (
          attendees.map((row) => (
            <Card key={row.id} className="py-0">
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground">{row.fullName || '-'}</div>
                    <div className="text-xs font-mono text-muted-foreground mt-0.5">
                      {row.nipOrId || '-'}
                    </div>
                  </div>
                  <Badge variant="outline">
                    {row.isInternal ? 'Internal' : 'Eksternal'}
                  </Badge>
                </div>

                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div className="font-medium text-foreground">{row.agency || '-'}</div>
                  <div>{row.position || '-'}</div>
                  {row.phone && <div className="font-mono">{row.phone}</div>}
                  <div className="font-mono pt-1">Hadir: {row.createdAt}</div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {row.bankAccountNo && (
                    <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                      Transport: {row.bankName || 'Rekening'}
                    </Badge>
                  )}
                  {row.evaluationRating && (
                    <Badge variant="outline" className="bg-accent text-accent-foreground border-primary/20">
                      IKM: {IKM_RATING_META[row.evaluationRating]?.label ?? row.evaluationRating}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewSig(row)}
                    className="text-xs cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    TTD
                  </Button>
                  {row.swafotoData && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewSwafoto(row)}
                      className="text-xs cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Swafoto
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(row)}
                    className="ml-auto text-xs cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(row)}
                    aria-label={`Hapus ${row.fullName || 'peserta'}`}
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
              <TableHead>Peserta</TableHead>
              <TableHead>Instansi &amp; Jabatan</TableHead>
              <TableHead>Bukti &amp; IKM</TableHead>
              <TableHead>Waktu Hadir</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {attendees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-muted-foreground">
                  Belum ada peserta yang mengisi daftar hadir pada kegiatan ini.
                </TableCell>
              </TableRow>
            ) : (
              attendees.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="align-top">
                    <div className="font-semibold text-foreground">{row.fullName || '-'}</div>
                    <div className="text-xs font-mono text-muted-foreground mt-0.5">
                      {row.nipOrId || '-'}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <Badge variant="outline">
                        {row.isInternal ? 'Internal' : 'Eksternal'}
                      </Badge>
                      {row.bankAccountNo && (
                        <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                          Transport: {row.bankName || 'Rekening'}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="align-top text-xs whitespace-normal">
                    <div className="font-semibold text-foreground">{row.agency || '-'}</div>
                    <div className="text-muted-foreground">{row.position || '-'}</div>
                    {row.phone && <div className="text-muted-foreground font-mono mt-0.5">{row.phone}</div>}
                  </TableCell>

                  <TableCell className="align-top">
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewSig(row)}
                        className="text-xs cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        TTD
                      </Button>
                      {row.swafotoData && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewSwafoto(row)}
                          className="text-xs cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                          Swafoto
                        </Button>
                      )}
                      {row.evaluationRating && (
                        <Badge variant="outline" className="bg-accent text-accent-foreground border-primary/20">
                          IKM: {IKM_RATING_META[row.evaluationRating]?.label ?? row.evaluationRating}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="align-top text-xs font-mono text-muted-foreground">
                    {row.createdAt}
                  </TableCell>

                  <TableCell className="align-top text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(row)}
                        className="text-xs cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        aria-label={`Hapus ${row.fullName || 'peserta'}`}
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

      {totalPages > 1 && (
        <div className="px-4 py-3 rounded-xl border border-border bg-card flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <a
                href={`${actionUrl}?page=${page - 1}`}
                className="px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-medium"
              >
                Sebelumnya
              </a>
            )}
            {page < totalPages && (
              <a
                href={`${actionUrl}?page=${page + 1}`}
                className="px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-medium"
              >
                Berikutnya
              </a>
            )}
          </div>
        </div>
      )}

      <Dialog
        open={modalMode !== null}
        onOpenChange={(open) => {
          if (!submittingModal && !open) {
            setModalError('');
            setModalMode(null);
          }
        }}
      >
        <DialogContent className="max-w-xl" showCloseButton={!submittingModal}>
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {modalMode === 'edit' ? 'Ubah Data Peserta' : 'Tambah Peserta Manual'}
            </DialogTitle>
          </DialogHeader>

          <form
            method="POST"
            action={actionUrl}
            data-astro-reload
            onSubmit={(e) => {
              setModalError('');
              if (modalMode === 'create' && !signatureData) {
                e.preventDefault();
                const msg = 'Tanda tangan digital peserta wajib digoreskan.';
                setModalError(msg);
                toast.error(msg);
                return;
              }
              setSubmittingModal(true);
            }}
            className="space-y-4"
          >
            {modalError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs font-medium">
                {modalError}
              </div>
            )}
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update_attendee' : 'create_attendee'}
            />
            {editing && <input type="hidden" name="attendee_id" value={editing.id} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Nama Lengkap</Label>
                <Input
                  name="full_name"
                  required={configFields.full_name.required}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">NIP / NIK</Label>
                <Input
                  name="nip_or_id"
                  required={configFields.nip_or_id.required}
                  value={nipOrId}
                  onChange={(e) => setNipOrId(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Kategori</Label>
                <select
                  name="is_internal"
                  value={isInternal ? '1' : '0'}
                  onChange={(e) => setIsInternal(e.target.value === '1')}
                  className="w-full h-10 rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="1">Internal BBKK</option>
                  <option value="0">Eksternal</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Jenis Kelamin</Label>
                <select
                  name="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-10 rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="LAKI_LAKI">Laki-laki</option>
                  <option value="PEREMPUAN">Perempuan</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Instansi / Bagian</Label>
                <Input
                  name="agency"
                  required={configFields.agency.required}
                  value={agency}
                  onChange={(e) => setAgency(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Jabatan</Label>
                <Input
                  name="position"
                  required={configFields.position.required}
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">No. HP / WhatsApp</Label>
                <Input
                  name="phone"
                  required={configFields.phone.required}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Koordinat GPS (Opsional)</Label>
                <Input
                  name="coordinates"
                  value={coordinates}
                  onChange={(e) => setCoordinates(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Alamat</Label>
              <Input
                name="address"
                required={configFields.address.required}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-medium">Nama Bank</Label>
                <Input
                  name="bank_name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">No. Rekening</Label>
                <Input
                  name="bank_account_no"
                  value={bankAccountNo}
                  onChange={(e) => setBankAccountNo(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Pemilik Rekening</Label>
                <Input
                  name="bank_account_name"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                />
              </div>
            </div>

            {configFields.swafoto.enabled && (
              <div>
                <input type="hidden" name="swafoto_data" value={swafotoData} />
                <SwafotoCapture value={swafotoData} onChange={setSwafotoData} />
              </div>
            )}

            <div>
              <input type="hidden" name="signature_data" value={signatureData} />
              <SignatureCanvas
                value={signatureData}
                onChange={setSignatureData}
                height={150}
                label={
                  modalMode === 'edit'
                    ? 'Tanda tangan baru (kosongkan jika tidak diubah)'
                    : 'Tanda tangan digital'
                }
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submittingModal}
                onClick={() => setModalMode(null)}
                className="cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={submittingModal}
                className="cursor-pointer"
              >
                {submittingModal && <Loader2 className="w-4 h-4 animate-spin" />}
                {submittingModal
                  ? 'Menyimpan...'
                  : modalMode === 'edit'
                    ? 'Simpan Perubahan'
                    : 'Tambahkan Peserta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Peserta"
        description={`Data kehadiran "${deleteTarget?.fullName || '-'}" akan dihapus dari kegiatan ini. Lanjutkan?`}
        actionUrl={actionUrl}
        hiddenFields={{
          _action: 'delete_attendee',
          attendee_id: deleteTarget?.id ?? '',
        }}
      />

      <Dialog open={previewSig !== null} onOpenChange={(o) => !o && setPreviewSig(null)}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader>
            <DialogTitle>Tanda Tangan: {previewSig?.fullName || '-'}</DialogTitle>
          </DialogHeader>
          {previewSig && (
            <div className="p-4 bg-muted/40 rounded-lg border border-border">
              <img
                src={previewSig.signatureData}
                alt="Tanda tangan"
                className="max-h-56 mx-auto object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={previewSwafoto !== null} onOpenChange={(o) => !o && setPreviewSwafoto(null)}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader>
            <DialogTitle>Swafoto: {previewSwafoto?.fullName || '-'}</DialogTitle>
          </DialogHeader>
          {previewSwafoto?.swafotoData && (
            <div className="p-3 bg-muted/40 rounded-lg border border-border">
              <img
                src={previewSwafoto.swafotoData}
                alt="Swafoto"
                className="max-h-72 mx-auto rounded-md object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
