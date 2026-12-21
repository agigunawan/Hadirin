import { useState } from 'react';
import { Edit, Plus, Star, Trash2, Upload } from 'lucide-react';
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

export interface SignatoryRow {
  id: string;
  name: string;
  nip: string;
  position: string;
  signatureData: string | null;
  isDefault: boolean;
}

interface SignatoriesManagerProps {
  signatories: SignatoryRow[];
}

export function SignatoriesManager({ signatories }: SignatoriesManagerProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<SignatoryRow | null>(null);
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [position, setPosition] = useState('');
  const [signatureData, setSignatureData] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setNip('');
    setPosition('');
    setSignatureData('');
    setIsDefault(signatories.length === 0);
    setModalMode('create');
  };

  const openEdit = (row: SignatoryRow) => {
    setEditing(row);
    setName(row.name);
    setNip(row.nip);
    setPosition(row.position);
    setSignatureData(row.signatureData ?? '');
    setIsDefault(row.isDefault);
    setModalMode('edit');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 600;
        const scale = Math.min(1, maxWidth / (img.width || maxWidth));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const mime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
          setSignatureData(canvas.toDataURL(mime, 0.85));
        }
      };
      img.src = String(ev.target?.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Profil Penandatangan
          </h1>
          <p className="text-sm text-slate-500">
            Master data pejabat penandatangan untuk templat SPJ Excel & PDF.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4 mr-2" />
          Tambah Profil
        </Button>
      </div>

      <Card className="rounded-3xl border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="font-bold">Nama & NIP</TableHead>
              <TableHead className="font-bold">Jabatan</TableHead>
              <TableHead className="font-bold">Tanda Tangan</TableHead>
              <TableHead className="font-bold">Status</TableHead>
              <TableHead className="font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {signatories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-slate-500">
                  Belum ada profil penandatangan tersimpan.
                </TableCell>
              </TableRow>
            ) : (
              signatories.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="font-bold text-slate-900">{row.name}</div>
                    <div className="text-xs font-mono text-slate-500">{row.nip}</div>
                  </TableCell>
                  <TableCell className="text-xs text-slate-700">{row.position}</TableCell>
                  <TableCell>
                    {row.signatureData ? (
                      <img
                        src={row.signatureData}
                        alt={`TTD ${row.name}`}
                        className="h-12 max-w-32 object-contain rounded border border-slate-200 bg-white p-1"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">Belum ada gambar</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {row.isDefault ? (
                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
                        Default
                      </Badge>
                    ) : (
                      <form method="POST" action="/admin-tim-kerja/signatories">
                        <input type="hidden" name="_action" value="set_default" />
                        <input type="hidden" name="signatory_id" value={row.id} />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 rounded-lg text-[11px] cursor-pointer"
                        >
                          <Star className="w-3 h-3 mr-1" />
                          Jadikan Default
                        </Button>
                      </form>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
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
                        action="/admin-tim-kerja/signatories"
                        onSubmit={(e) => {
                          if (!window.confirm(`Hapus penandatangan "${row.name}"?`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="signatory_id" value={row.id} />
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

      <Dialog open={modalMode !== null} onOpenChange={(o) => !o && setModalMode(null)}>
        <DialogContent className="max-w-lg rounded-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">
              {modalMode === 'edit' ? 'Ubah Profil Penandatangan' : 'Tambah Profil Penandatangan'}
            </DialogTitle>
          </DialogHeader>

          <form method="POST" action="/admin-tim-kerja/signatories" className="space-y-4">
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update' : 'create'}
            />
            {editing && <input type="hidden" name="signatory_id" value={editing.id} />}
            <input type="hidden" name="signature_data" value={signatureData} />

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">Nama & Gelar *</Label>
              <Input
                name="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">NIP / NIK *</Label>
              <Input
                name="nip"
                required
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">Jabatan *</Label>
              <Input
                name="position"
                required
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold uppercase">Upload Gambar TTD (PNG/JPG)</Label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih File
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              {signatureData && (
                <img
                  src={signatureData}
                  alt="Preview"
                  className="h-16 mx-auto object-contain bg-white rounded-lg p-1 border border-slate-200"
                />
              )}
              <SignatureCanvas
                value={signatureData}
                onChange={setSignatureData}
                height={140}
                label="Atau Goreskan Langsung"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                name="is_default"
                value="1"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600"
              />
              <span>Jadikan penandatangan default</span>
            </label>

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
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
