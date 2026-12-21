import { useState } from 'react';
import {
  Camera,
  Download,
  Edit,
  Eye,
  FileText,
  Plus,
  QrCode,
  Trash2,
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
  const [previewSig, setPreviewSig] = useState<AttendeeRow | null>(null);
  const [previewSwafoto, setPreviewSwafoto] = useState<AttendeeRow | null>(null);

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
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <a href="/admin-tim-kerja/events" className="hover:underline">
              Daftar Kegiatan
            </a>
            <span>/</span>
            <span>Monitor Peserta</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {event.title}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {event.roomName} • {event.eventDate} • {event.timeRange} • Total:{' '}
            <strong className="text-slate-900">{totalCount} peserta</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {event.status === 'APPROVED' && (
            <a
              href={`/display/${encodeURIComponent(event.qrToken)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              <QrCode className="w-4 h-4" />
              Display QR
            </a>
          )}
          <a
            href={`/api/events/${encodeURIComponent(event.id)}/export-excel`}
            data-astro-reload
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100"
          >
            <Download className="w-4 h-4" />
            Export Excel SPJ
          </a>
          <a
            href={`/api/events/${encodeURIComponent(event.id)}/export-pdf`}
            data-astro-reload
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100"
          >
            <FileText className="w-4 h-4" />
            Export PDF SPJ
          </a>
          <Button
            type="button"
            onClick={openCreate}
            className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Tambah Peserta
          </Button>
        </div>
      </div>

      <Card className="rounded-3xl border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="font-bold">Peserta</TableHead>
              <TableHead className="font-bold">Instansi & Jabatan</TableHead>
              <TableHead className="font-bold">Bukti & IKM</TableHead>
              <TableHead className="font-bold">Waktu Hadir</TableHead>
              <TableHead className="font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {attendees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-slate-500">
                  Belum ada peserta yang mengisi daftar hadir pada kegiatan ini.
                </TableCell>
              </TableRow>
            ) : (
              attendees.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="align-top">
                    <div className="font-bold text-slate-900">{row.fullName || '-'}</div>
                    <div className="text-xs font-mono text-slate-500 mt-0.5">
                      {row.nipOrId || '-'}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {row.isInternal ? 'Internal' : 'Eksternal'}
                      </Badge>
                      {row.bankAccountNo && (
                        <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-800 border-amber-200">
                          Transport: {row.bankName}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="align-top text-xs">
                    <div className="font-semibold text-slate-800">{row.agency || '-'}</div>
                    <div className="text-slate-500">{row.position || '-'}</div>
                    {row.phone && <div className="text-slate-500 mt-0.5">{row.phone}</div>}
                  </TableCell>

                  <TableCell className="align-top">
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewSig(row)}
                        className="h-7 px-2 rounded-lg text-[11px] cursor-pointer"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        TTD
                      </Button>
                      {row.swafotoData && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewSwafoto(row)}
                          className="h-7 px-2 rounded-lg text-[11px] cursor-pointer"
                        >
                          <Camera className="w-3 h-3 mr-1" />
                          Swafoto
                        </Button>
                      )}
                      {row.evaluationRating && (
                        <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">
                          IKM: {IKM_RATING_META[row.evaluationRating]?.label ?? row.evaluationRating}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="align-top text-xs font-mono text-slate-600">
                    {row.createdAt}
                  </TableCell>

                  <TableCell className="align-top text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(row)}
                        className="h-8 px-2.5 rounded-lg text-xs cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <form
                        method="POST"
                        action={actionUrl}
                        onSubmit={(e) => {
                          if (!window.confirm(`Hapus peserta "${row.fullName || '-'}"?`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="_action" value="delete_attendee" />
                        <input type="hidden" name="attendee_id" value={row.id} />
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

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span>
              Halaman {page} dari {totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <a
                  href={`${actionUrl}?page=${page - 1}`}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold"
                >
                  Sebelumnya
                </a>
              )}
              {page < totalPages && (
                <a
                  href={`${actionUrl}?page=${page + 1}`}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold"
                >
                  Berikutnya
                </a>
              )}
            </div>
          </div>
        )}
      </Card>

      <Dialog open={modalMode !== null} onOpenChange={(open) => !open && setModalMode(null)}>
        <DialogContent className="max-w-xl rounded-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              {modalMode === 'edit' ? 'Ubah Data Peserta' : 'Tambah Peserta Manual'}
            </DialogTitle>
          </DialogHeader>

          <form
            method="POST"
            action={actionUrl}
            onSubmit={(e) => {
              if (modalMode === 'create' && !signatureData) {
                e.preventDefault();
                window.alert('Tanda tangan digital peserta wajib digoreskan.');
              }
            }}
            className="space-y-4"
          >
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update_attendee' : 'create_attendee'}
            />
            {editing && <input type="hidden" name="attendee_id" value={editing.id} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Nama Lengkap</Label>
                <Input
                  name="full_name"
                  required={configFields.full_name.required}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">NIP / NIK</Label>
                <Input
                  name="nip_or_id"
                  required={configFields.nip_or_id.required}
                  value={nipOrId}
                  onChange={(e) => setNipOrId(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Kategori</Label>
                <select
                  name="is_internal"
                  value={isInternal ? '1' : '0'}
                  onChange={(e) => setIsInternal(e.target.value === '1')}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="1">Internal BBKK</option>
                  <option value="0">Eksternal</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Jenis Kelamin</Label>
                <select
                  name="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="LAKI_LAKI">Laki-laki</option>
                  <option value="PEREMPUAN">Perempuan</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Instansi / Bagian</Label>
                <Input
                  name="agency"
                  required={configFields.agency.required}
                  value={agency}
                  onChange={(e) => setAgency(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Jabatan</Label>
                <Input
                  name="position"
                  required={configFields.position.required}
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">No. HP / WhatsApp</Label>
                <Input
                  name="phone"
                  required={configFields.phone.required}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Koordinat GPS (Opsional)</Label>
                <Input
                  name="coordinates"
                  value={coordinates}
                  onChange={(e) => setCoordinates(e.target.value)}
                  className="rounded-xl font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Alamat</Label>
              <Input
                name="address"
                required={configFields.address.required}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Nama Bank</Label>
                <Input
                  name="bank_name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">No. Rekening</Label>
                <Input
                  name="bank_account_no"
                  value={bankAccountNo}
                  onChange={(e) => setBankAccountNo(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Pemilik Rekening</Label>
                <Input
                  name="bank_account_name"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                  className="rounded-xl"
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
                    ? 'Tanda Tangan Baru (Kosongkan jika tidak diubah)'
                    : 'Tanda Tangan Digital'
                }
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalMode(null)}
                className="rounded-xl cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                {modalMode === 'edit' ? 'Simpan Perubahan' : 'Tambahkan Peserta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={previewSig !== null} onOpenChange={(o) => !o && setPreviewSig(null)}>
        <DialogContent className="max-w-md rounded-3xl text-center">
          <DialogHeader>
            <DialogTitle>Tanda Tangan: {previewSig?.fullName || '-'}</DialogTitle>
          </DialogHeader>
          {previewSig && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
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
        <DialogContent className="max-w-md rounded-3xl text-center">
          <DialogHeader>
            <DialogTitle>Swafoto: {previewSwafoto?.fullName || '-'}</DialogTitle>
          </DialogHeader>
          {previewSwafoto?.swafotoData && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <img
                src={previewSwafoto.swafotoData}
                alt="Swafoto"
                className="max-h-72 mx-auto rounded-xl object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
