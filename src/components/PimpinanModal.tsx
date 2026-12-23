import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SignatureCanvas } from '@/components/SignatureCanvas';

export interface SignatoryOption {
  id: string;
  name: string;
  nip: string;
  position: string;
  signatureData: string | null;
  isDefault: boolean;
}

export interface PimpinanModalTarget {
  id: string;
  title: string;
  pimpinanName: string | null;
  pimpinanNip: string | null;
  pimpinanPosition: string | null;
  pimpinanDateText: string | null;
  pimpinanSignature: string | null;
}

interface PimpinanModalProps {
  event: PimpinanModalTarget | null;
  signatories: SignatoryOption[];
  onClose: () => void;
  onSaved: () => void;
}

export function PimpinanModal({
  event,
  signatories,
  onClose,
  onSaved,
}: PimpinanModalProps) {
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [position, setPosition] = useState('');
  const [dateText, setDateText] = useState('');
  const [signature, setSignature] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!event) return;
    setError('');
    setName(event.pimpinanName ?? '');
    setNip(event.pimpinanNip ?? '');
    setPosition(event.pimpinanPosition ?? '');
    setDateText(event.pimpinanDateText ?? '');
    setSignature(event.pimpinanSignature ?? '');
  }, [event]);

  const applySignatory = (id: string) => {
    const found = signatories.find((s) => s.id === id);
    if (!found) return;
    setName(found.name);
    setNip(found.nip);
    setPosition(found.position);
    if (found.signatureData) {
      setSignature(found.signatureData);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    if (!signature) {
      setError('Tanda tangan pimpinan wajib diisi atau pilih profil penandatangan yang memiliki tanda tangan.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(event.id)}/pimpinan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pimpinan_name: name,
          pimpinan_nip: nip,
          pimpinan_position: position,
          pimpinan_date_text: dateText,
          pimpinan_signature: signature,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        const msg = json.error ?? 'Gagal menyimpan data pimpinan.';
        setError(msg);
        toast.error(msg);
        return;
      }
      onSaved();
    } catch {
      const msg = 'Terjadi kesalahan jaringan saat menyimpan.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={event !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            Pengesahan Pimpinan Kegiatan
          </DialogTitle>
          {event && (
            <p className="text-xs text-muted-foreground truncate">{event.title}</p>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {signatories.length > 0 && (
            <div className="space-y-1.5 p-3 rounded-lg bg-muted/50 border border-border">
              <Label className="text-xs font-semibold text-foreground">
                Isi Cepat dari Profil Penandatangan
              </Label>
              <select
                defaultValue=""
                onChange={(e) => applySignatory(e.target.value)}
                className="w-full h-10 rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">-- Pilih Profil Tersimpan --</option>
                {signatories.map((sig) => (
                  <option key={sig.id} value={sig.id}>
                    {sig.name} ({sig.position}){sig.isDefault ? ' (Default)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pimpinan_name" className="text-sm font-medium">
              Nama pimpinan &amp; gelar *
            </Label>
            <Input
              id="pimpinan_name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: dr. Budi Santoso, M.Kes"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pimpinan_nip" className="text-sm font-medium">
                NIP / NIK *
              </Label>
              <Input
                id="pimpinan_nip"
                required
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pimpinan_date_text" className="text-sm font-medium">
                Tempat &amp; tanggal (opsional)
              </Label>
              <Input
                id="pimpinan_date_text"
                value={dateText}
                onChange={(e) => setDateText(e.target.value)}
                placeholder="Jakarta, 21 Desember 2026"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pimpinan_position" className="text-sm font-medium">
              Jabatan penandatangan *
            </Label>
            <Input
              id="pimpinan_position"
              required
              value={position}
              onChange={(e) => setPosition(e.target.value)}
            />
          </div>

          {signature && (
            <div className="p-2.5 rounded-lg border border-border bg-white text-center">
              <div className="text-xs font-medium text-slate-600 mb-1">
                Pratinjau Tanda Tangan Aktif
              </div>
              <img
                src={signature}
                alt="TTD Pimpinan"
                className="h-16 mx-auto object-contain"
              />
            </div>
          )}

          <SignatureCanvas
            value={signature}
            onChange={setSignature}
            height={160}
            label="Goreskan atau ubah tanda tangan pimpinan"
          />

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="cursor-pointer">
              Batal
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Menyimpan...' : 'Simpan Pengesahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
