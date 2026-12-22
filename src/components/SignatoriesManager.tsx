import { useCallback, useState } from 'react';
import { Edit, Loader2, Plus, Star, Trash2, Upload } from 'lucide-react';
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
import { usePageshowReset } from '@/lib/use-pageshow-reset';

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
  const [deleteTarget, setDeleteTarget] = useState<SignatoryRow | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [defaultingId, setDefaultingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [position, setPosition] = useState('');
  const [signatureData, setSignatureData] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const resetSubmitting = useCallback(() => {
    setSubmittingModal(false);
    setDefaultingId(null);
  }, []);
  usePageshowReset(resetSubmitting);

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
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
            Profil Penandatangan
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Master data pejabat penandatangan untuk templat SPJ Excel &amp; PDF.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Profil
        </Button>
      </div>

      <div className="md:hidden space-y-3">
        {signatories.length === 0 ? (
          <Card className="py-0">
            <div className="py-10 px-4 text-center text-sm text-muted-foreground">
              Belum ada profil penandatangan tersimpan.
            </div>
          </Card>
        ) : (
          signatories.map((row) => (
            <Card key={row.id} className="py-0">
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-foreground">{row.name}</div>
                    <div className="text-xs font-mono text-muted-foreground mt-0.5">{row.nip}</div>
                    <div className="text-xs text-muted-foreground mt-1">{row.position}</div>
                  </div>
                  {row.isDefault ? (
                    <Badge className="bg-accent text-accent-foreground border-primary/20">
                      Default
                    </Badge>
                  ) : null}
                </div>

                {row.signatureData && (
                  <div className="p-2 rounded-lg border border-border bg-muted/40">
                    <img
                      src={row.signatureData}
                      alt={`TTD ${row.name}`}
                      className="h-12 mx-auto object-contain"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                  {!row.isDefault && (
                    <form
                      method="POST"
                      action="/admin-tim-kerja/signatories"
                      onSubmit={() => setDefaultingId(row.id)}
                    >
                      <input type="hidden" name="_action" value="set_default" />
                      <input type="hidden" name="signatory_id" value={row.id} />
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        disabled={defaultingId === row.id}
                        className="min-h-10 text-xs cursor-pointer"
                      >
                        {defaultingId === row.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Star className="w-3.5 h-3.5" />
                        )}
                        {defaultingId === row.id ? 'Menyetel...' : 'Jadikan Default'}
                      </Button>
                    </form>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(row)}
                    className="flex-1 min-h-10 text-xs cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(row)}
                    aria-label={`Hapus ${row.name}`}
                    className="min-h-10 text-destructive border-destructive/20 hover:bg-destructive/10 cursor-pointer"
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
              <TableHead>Nama &amp; NIP</TableHead>
              <TableHead>Jabatan</TableHead>
              <TableHead>Tanda Tangan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {signatories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-muted-foreground">
                  Belum ada profil penandatangan tersimpan.
                </TableCell>
              </TableRow>
            ) : (
              signatories.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="font-semibold text-foreground">{row.name}</div>
                    <div className="text-xs font-mono text-muted-foreground">{row.nip}</div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-normal">{row.position}</TableCell>
                  <TableCell>
                    {row.signatureData ? (
                      <img
                        src={row.signatureData}
                        alt={`TTD ${row.name}`}
                        className="h-12 max-w-32 object-contain rounded border border-border bg-card p-1"
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">Belum ada gambar</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {row.isDefault ? (
                      <Badge className="bg-accent text-accent-foreground border-primary/20">
                        Default
                      </Badge>
                    ) : (
                      <form
                        method="POST"
                        action="/admin-tim-kerja/signatories"
                        onSubmit={() => setDefaultingId(row.id)}
                      >
                        <input type="hidden" name="_action" value="set_default" />
                        <input type="hidden" name="signatory_id" value={row.id} />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          disabled={defaultingId === row.id}
                          className="text-xs cursor-pointer"
                        >
                          {defaultingId === row.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Star className="w-3 h-3" />
                          )}
                          {defaultingId === row.id ? 'Menyetel...' : 'Jadikan Default'}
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
                        className="text-xs cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        aria-label={`Hapus ${row.name}`}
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

      <Dialog open={modalMode !== null} onOpenChange={(o) => !submittingModal && !o && setModalMode(null)}>
        <DialogContent className="max-w-lg" showCloseButton={!submittingModal}>
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {modalMode === 'edit' ? 'Ubah Profil Penandatangan' : 'Tambah Profil Penandatangan'}
            </DialogTitle>
          </DialogHeader>

          <form
            method="POST"
            action="/admin-tim-kerja/signatories"
            onSubmit={() => setSubmittingModal(true)}
            className="space-y-4"
          >
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update' : 'create'}
            />
            {editing && <input type="hidden" name="signatory_id" value={editing.id} />}
            <input type="hidden" name="signature_data" value={signatureData} />

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Nama &amp; gelar *</Label>
              <Input
                name="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">NIP / NIK *</Label>
              <Input
                name="nip"
                required
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Jabatan *</Label>
              <Input
                name="position"
                required
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              />
            </div>

            <div className="space-y-2.5 p-3.5 rounded-lg bg-muted/40 border border-border">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-sm font-medium">Unggah gambar TTD (PNG/JPG)</Label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-card border border-border text-xs font-medium cursor-pointer hover:bg-muted">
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
                  className="h-16 mx-auto object-contain bg-card rounded-md p-1 border border-border"
                />
              )}
              <SignatureCanvas
                value={signatureData}
                onChange={setSignatureData}
                height={140}
                label="Atau goreskan langsung"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                name="is_default"
                value="1"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded border-input accent-primary"
              />
              <span>Jadikan penandatangan default</span>
            </label>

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
                {submittingModal ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Profil Penandatangan"
        description={`Profil penandatangan "${deleteTarget?.name ?? ''}" akan dihapus. Lanjutkan?`}
        actionUrl="/admin-tim-kerja/signatories"
        hiddenFields={{
          _action: 'delete',
          signatory_id: deleteTarget?.id ?? '',
        }}
      />
    </div>
  );
}
