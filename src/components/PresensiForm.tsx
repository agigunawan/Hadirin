import { useCallback, useState } from 'react';
import { Calendar, Clock, Loader2, LocateFixed, MapPin, Building2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { SignatureCanvas } from '@/components/SignatureCanvas';
import { SwafotoCapture } from '@/components/SwafotoCapture';
import type { ResolvedConfigFields } from '@/lib/config-fields';
import { toast } from '@/lib/toast';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

interface PresensiFormProps {
  token: string;
  eventTitle: string;
  roomName: string;
  formattedDate: string;
  formattedTime: string;
  workUnit: string;
  configFields: ResolvedConfigFields;
  isGeofenceEnforced: boolean;
  isGeofenceStrictMode: boolean;
  defaultOfficeCoords: string | null;
  errors: string[];
  oldValues?: Record<string, string>;
}

function getBrowserCoordinates(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Browser tidak mendukung Geolocation.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
      },
      () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            resolve(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
          },
          (err) => {
            reject(new Error(err.message || 'Gagal mendapatkan koordinat GPS.'));
          },
          { enableHighAccuracy: false, timeout: 3500, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 4500, maximumAge: 10000 }
    );
  });
}

export function PresensiForm({
  token,
  eventTitle,
  roomName,
  formattedDate,
  formattedTime,
  workUnit,
  configFields,
  isGeofenceEnforced,
  isGeofenceStrictMode,
  defaultOfficeCoords,
  errors,
  oldValues = {},
}: PresensiFormProps) {
  const [isInternal, setIsInternal] = useState(oldValues.is_internal !== '0');
  const [hasTransport, setHasTransport] = useState(oldValues.has_transport === '1');
  const [coordinates, setCoordinates] = useState(oldValues.coordinates ?? '');
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [gpsMessage, setGpsMessage] = useState('');
  const [swafotoData, setSwafotoData] = useState(oldValues.swafoto_data ?? '');
  const [signatureData, setSignatureData] = useState(oldValues.signature_data ?? '');
  const [clientError, setClientError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetSubmitting = useCallback(() => setSubmitting(false), []);
  usePageshowReset(resetSubmitting);

  const handleDetectGps = async () => {
    setGpsStatus('loading');
    setGpsMessage('Mengambil sinyal GPS...');
    try {
      const coords = await getBrowserCoordinates();
      setCoordinates(coords);
      setGpsStatus('success');
      setGpsMessage('Titik lokasi berhasil dideteksi.');
      toast.success('Titik lokasi GPS berhasil dideteksi.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mendeteksi lokasi.';
      setGpsStatus('error');
      setGpsMessage(msg);
      toast.error(msg);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setClientError('');
    if (!signatureData) {
      e.preventDefault();
      const msg = 'Tanda tangan digital wajib dibubuhkan pada kanvas.';
      setClientError(msg);
      toast.error(msg);
      return;
    }
    if (configFields.swafoto.enabled && configFields.swafoto.required && !swafotoData) {
      e.preventDefault();
      const msg = 'Foto swafoto wajib diambil terlebih dahulu.';
      setClientError(msg);
      toast.error(msg);
      return;
    }
    setSubmitting(true);
  };

  return (
    <div className="space-y-5">
      <div className="bg-card rounded-xl p-5 sm:p-6 border border-border space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-accent text-accent-foreground border border-primary/20 text-xs font-semibold">
            Langkah 1 dari 2 — Daftar Hadir
          </span>
          <span className="text-xs text-muted-foreground">{workUnit}</span>
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-foreground leading-snug tracking-tight">
          {eventTitle}
        </h1>

        <div className="pt-3 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary shrink-0" />
            <span className="truncate text-foreground font-medium">{roomName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary shrink-0" />
            <span className="truncate">{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <span className="font-mono text-xs sm:text-sm truncate">{formattedTime}</span>
          </div>
        </div>
      </div>

      {(errors.length > 0 || clientError) && (
        <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 text-sm font-medium">
              {clientError && <li>{clientError}</li>}
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card className="rounded-xl border-border bg-card py-0">
        <CardContent className="p-5 sm:p-7">
          <form
            method="POST"
            action={`/presensi/${encodeURIComponent(token)}`}
            onSubmit={handleSubmit}
            className="divide-y divide-border"
          >
            <div className="pb-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Kategori Peserta
                </Label>
                <input type="hidden" name="is_internal" value={isInternal ? '1' : '0'} />
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsInternal(true)}
                    className={`min-h-12 px-3 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                      isInternal
                        ? 'border-primary bg-accent text-accent-foreground ring-1 ring-primary'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    Internal BBKK
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsInternal(false)}
                    className={`min-h-12 px-3 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                      !isInternal
                        ? 'border-primary bg-accent text-accent-foreground ring-1 ring-primary'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    Eksternal
                  </button>
                </div>
              </div>

              {configFields.full_name.enabled && (
                <div className="space-y-1.5">
                  <Label htmlFor="full_name" className="text-sm font-medium text-foreground">
                    Nama lengkap &amp; gelar {configFields.full_name.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    id="full_name"
                    name="full_name"
                    required={configFields.full_name.required}
                    defaultValue={oldValues.full_name ?? ''}
                    placeholder="Contoh: dr. Andi Wijaya, M.Kes"
                    className="h-12 text-base"
                  />
                </div>
              )}

              {configFields.nip_or_id.enabled && (
                <div className="space-y-1.5">
                  <Label htmlFor="nip_or_id" className="text-sm font-medium text-foreground">
                    NIP / NIK / ID pegawai {configFields.nip_or_id.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    id="nip_or_id"
                    name="nip_or_id"
                    required={configFields.nip_or_id.required}
                    defaultValue={oldValues.nip_or_id ?? ''}
                    placeholder="18 digit NIP atau NIK"
                    className="h-12 text-base font-mono"
                  />
                </div>
              )}

              {configFields.gender.enabled && (
                <div className="space-y-1.5">
                  <Label htmlFor="gender" className="text-sm font-medium text-foreground">
                    Jenis kelamin {configFields.gender.required && <span className="text-destructive">*</span>}
                  </Label>
                  <select
                    id="gender"
                    name="gender"
                    required={configFields.gender.required}
                    defaultValue={oldValues.gender ?? 'LAKI_LAKI'}
                    className="w-full h-12 rounded-lg border border-input bg-card px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                  >
                    <option value="LAKI_LAKI">Laki-laki</option>
                    <option value="PEREMPUAN">Perempuan</option>
                  </select>
                </div>
              )}

              {configFields.agency.enabled && (
                <div className="space-y-1.5">
                  <Label htmlFor="agency" className="text-sm font-medium text-foreground">
                    Instansi / tim kerja asal {configFields.agency.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    id="agency"
                    name="agency"
                    required={configFields.agency.required}
                    defaultValue={oldValues.agency ?? (isInternal ? 'BBKK Tanjung Priok' : '')}
                    placeholder="Nama instansi atau tim kerja"
                    className="h-12 text-base"
                  />
                </div>
              )}

              {configFields.position.enabled && (
                <div className="space-y-1.5">
                  <Label htmlFor="position" className="text-sm font-medium text-foreground">
                    Jabatan kedinasan {configFields.position.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    id="position"
                    name="position"
                    required={configFields.position.required}
                    defaultValue={oldValues.position ?? ''}
                    placeholder="Contoh: Epidemiolog Kesehatan Ahli Muda"
                    className="h-12 text-base"
                  />
                </div>
              )}

              {configFields.phone.enabled && (
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-sm font-medium text-foreground">
                    Nomor HP / WhatsApp {configFields.phone.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    required={configFields.phone.required}
                    defaultValue={oldValues.phone ?? ''}
                    placeholder="08xxxxxxxxxx"
                    className="h-12 text-base font-mono"
                  />
                </div>
              )}

              {configFields.address.enabled && (
                <div className="space-y-1.5">
                  <Label htmlFor="address" className="text-sm font-medium text-foreground">
                    Alamat instansi / domisili {configFields.address.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    id="address"
                    name="address"
                    required={configFields.address.required}
                    defaultValue={oldValues.address ?? ''}
                    placeholder="Alamat lengkap"
                    className="h-12 text-base"
                  />
                </div>
              )}
            </div>

            {(configFields.coordinates.enabled || isGeofenceEnforced) && (
              <div className="py-6 space-y-2.5">
                <Label htmlFor="coordinates" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    Koordinat lokasi GPS{' '}
                    {(configFields.coordinates.required || (isGeofenceEnforced && isGeofenceStrictMode)) && (
                      <span className="text-destructive">*</span>
                    )}
                  </span>
                </Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="coordinates"
                    name="coordinates"
                    readOnly={isGeofenceEnforced}
                    required={configFields.coordinates.required || (isGeofenceEnforced && isGeofenceStrictMode)}
                    value={coordinates}
                    onChange={(e) => setCoordinates(e.target.value)}
                    placeholder="-6.106600, 106.883200"
                    className="h-12 text-base font-mono"
                  />
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleDetectGps}
                    disabled={gpsStatus === 'loading'}
                    className="shrink-0 cursor-pointer"
                  >
                    {gpsStatus === 'loading' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <LocateFixed className="w-4 h-4" />
                    )}
                    {gpsStatus === 'loading' ? 'Mendeteksi...' : 'Deteksi GPS'}
                  </Button>
                </div>
                {gpsStatus === 'loading' && (
                  <div className="space-y-1.5 pt-1">
                    <Skeleton className="h-3.5 w-48" />
                  </div>
                )}
                {!isGeofenceEnforced && defaultOfficeCoords && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoordinates(defaultOfficeCoords);
                      setGpsStatus('success');
                      setGpsMessage('Titik Kantor Induk BBKK Tanjung Priok disetel.');
                    }}
                    className="inline-flex items-center min-h-12 px-3 rounded-lg text-xs font-semibold text-primary hover:bg-accent/60 cursor-pointer"
                  >
                    Gunakan titik Kantor Induk BBKK Tanjung Priok
                  </button>
                )}
                {gpsMessage && (
                  <p className={`text-xs font-medium ${gpsStatus === 'error' ? 'text-destructive' : 'text-primary'}`}>
                    {gpsMessage}
                  </p>
                )}
              </div>
            )}

            {configFields.transport.enabled && (
              <div className="py-6 space-y-4">
                <label className="flex items-center gap-3 cursor-pointer min-h-12">
                  <input
                    type="checkbox"
                    name="has_transport"
                    value="1"
                    checked={hasTransport}
                    onChange={(e) => setHasTransport(e.target.checked)}
                    className="w-5 h-5 rounded border-input accent-primary"
                  />
                  <span className="text-sm font-semibold text-foreground">
                    Ada biaya penggantian transport
                  </span>
                </label>

                {hasTransport && (
                  <div className="space-y-3 pt-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="bank_name" className="text-sm font-medium text-foreground">
                        Nama bank <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="bank_name"
                        name="bank_name"
                        required
                        defaultValue={oldValues.bank_name ?? ''}
                        placeholder="BRI / Mandiri / BNI / BCA"
                        className="h-12 text-base"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bank_account_no" className="text-sm font-medium text-foreground">
                        Nomor rekening <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="bank_account_no"
                        name="bank_account_no"
                        required
                        defaultValue={oldValues.bank_account_no ?? ''}
                        placeholder="Nomor rekening tanpa spasi"
                        className="h-12 text-base font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bank_account_name" className="text-sm font-medium text-foreground">
                        Nama pemilik rekening <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="bank_account_name"
                        name="bank_account_name"
                        required
                        defaultValue={oldValues.bank_account_name ?? ''}
                        placeholder="Sesuai buku tabungan"
                        className="h-12 text-base"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {configFields.swafoto.enabled && (
              <div className="py-6">
                <input type="hidden" name="swafoto_data" value={swafotoData} />
                <SwafotoCapture
                  value={swafotoData}
                  onChange={setSwafotoData}
                  required={configFields.swafoto.required}
                />
              </div>
            )}

            <div className="py-6">
              <input type="hidden" name="signature_data" value={signatureData} />
              <SignatureCanvas
                value={signatureData}
                onChange={setSignatureData}
                height={200}
              />
            </div>

            <div className="pt-6">
              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="w-full min-h-13 text-base font-semibold cursor-pointer"
              >
                {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                {submitting
                  ? 'Mengirim Presensi...'
                  : 'Kirim Presensi & Lanjut Evaluasi IKM'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
