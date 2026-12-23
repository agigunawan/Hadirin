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
  geofenceHint?: string | null;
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
  geofenceHint,
  defaultOfficeCoords,
  errors,
  oldValues = {},
}: PresensiFormProps) {
  const [transportChecked, setTransportChecked] = useState(oldValues.has_transport === '1');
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
    if (isGeofenceEnforced && isGeofenceStrictMode && !coordinates.trim()) {
      e.preventDefault();
      const msg = 'Tekan tombol Deteksi GPS terlebih dahulu karena kegiatan ini mengaktifkan kunci lokasi.';
      setClientError(msg);
      toast.error(msg);
      return;
    }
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

  const hasIdentityRowPair1 = configFields.nip_or_id.enabled && configFields.gender.enabled;
  const hasIdentityRowPair2 = configFields.agency.enabled && configFields.position.enabled;
  const hasTransport = configFields.transport.enabled && transportChecked;

  return (
    <div className="space-y-5">
      <div className="bg-card rounded-xl border border-border border-t-2 border-t-primary overflow-hidden">
        <div className="p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-accent text-accent-foreground border border-primary/20 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
              1. Daftar Hadir
            </span>
            <span className="text-muted-foreground/60" aria-hidden="true">/</span>
            <span className="text-muted-foreground font-medium">2. Evaluasi Kegiatan</span>
          </div>

          <div className="space-y-1">
            <p className="text-xs sm:text-[13px] font-medium text-muted-foreground">
              Unit penyelenggara:{' '}
              <span className="font-bold text-primary">{workUnit}</span>
            </p>
            <h1 className="text-xl sm:text-[26px] font-extrabold text-foreground leading-[1.2] tracking-[-0.02em] text-balance">
              {eventTitle}
            </h1>
          </div>
        </div>

        <div className="bg-accent/50 border-t border-border grid grid-cols-1 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)_minmax(0,1fr)] divide-y sm:divide-y-0 sm:divide-x divide-primary/15">
          <div className="flex items-center gap-3 px-5 py-3.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-card border border-primary/20 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-muted-foreground leading-none">
                Ruang Rapat
              </div>
              <div className="text-[13.5px] font-bold text-foreground leading-snug mt-1 truncate first-letter:uppercase">
                {roomName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 px-5 py-3.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-card border border-primary/20 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-muted-foreground leading-none">
                Tanggal
              </div>
              <div className="text-[13.5px] font-bold text-foreground leading-snug mt-1 whitespace-nowrap truncate">
                {formattedDate}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 px-5 py-3.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-card border border-primary/20 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-muted-foreground leading-none">
                Waktu
              </div>
              <div className="text-[13.5px] font-bold tabular-nums text-foreground leading-snug mt-1 whitespace-nowrap">
                {formattedTime}
              </div>
            </div>
          </div>
        </div>
      </div>

      {(errors.length > 0 || clientError) && (
        <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200">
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
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-foreground">Data Peserta</h2>
                <p className="text-xs text-muted-foreground">
                  Lengkapi identitas sesuai data kedinasan untuk daftar hadir resmi.
                </p>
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
                    className="h-11 sm:h-12 text-base"
                  />
                </div>
              )}

              {(configFields.nip_or_id.enabled || configFields.gender.enabled) && (
                <div className={hasIdentityRowPair1 ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'space-y-4'}>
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
                        className="h-11 sm:h-12 text-base font-mono"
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
                        className="w-full h-11 sm:h-12 rounded-lg border border-input bg-card px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                      >
                        <option value="LAKI_LAKI">Laki-laki</option>
                        <option value="PEREMPUAN">Perempuan</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {(configFields.agency.enabled || configFields.position.enabled) && (
                <div className={hasIdentityRowPair2 ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'space-y-4'}>
                  {configFields.agency.enabled && (
                    <div className="space-y-1.5">
                      <Label htmlFor="agency" className="text-sm font-medium text-foreground">
                        Instansi / tim kerja asal {configFields.agency.required && <span className="text-destructive">*</span>}
                      </Label>
                      <Input
                        id="agency"
                        name="agency"
                        required={configFields.agency.required}
                        defaultValue={oldValues.agency ?? ''}
                        placeholder="Nama instansi atau tim kerja"
                        className="h-11 sm:h-12 text-base"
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
                        placeholder="Contoh: Epidemiolog Kesehatan"
                        className="h-11 sm:h-12 text-base"
                      />
                    </div>
                  )}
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
                    className="h-11 sm:h-12 text-base font-mono"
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
                    className="h-11 sm:h-12 text-base"
                  />
                </div>
              )}
            </div>

            {(configFields.coordinates.enabled || isGeofenceEnforced) && (
              <div className="py-6 space-y-3">
                <div className="space-y-0.5">
                  <Label htmlFor="coordinates" className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      Lokasi Kehadiran (GPS){' '}
                      {(configFields.coordinates.required || (isGeofenceEnforced && isGeofenceStrictMode)) && (
                        <span className="text-destructive">*</span>
                      )}
                    </span>
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {geofenceHint ??
                      'Deteksi titik koordinat perangkat untuk verifikasi kehadiran di lokasi kegiatan.'}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="coordinates"
                    name="coordinates"
                    readOnly={isGeofenceEnforced}
                    required={configFields.coordinates.required || (isGeofenceEnforced && isGeofenceStrictMode)}
                    value={coordinates}
                    onChange={(e) => setCoordinates(e.target.value)}
                    placeholder="-6.106600, 106.883200"
                    className="h-11 sm:h-12 text-base font-mono"
                  />
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleDetectGps}
                    disabled={gpsStatus === 'loading'}
                    className="shrink-0 h-11 sm:h-12 cursor-pointer"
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
                    className="inline-flex items-center min-h-10 px-2.5 -ml-2.5 rounded-lg text-xs font-semibold text-primary hover:bg-accent/60 cursor-pointer"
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
                <label className={`flex items-center gap-3 cursor-pointer min-h-12 px-4 rounded-lg border transition-colors ${hasTransport ? 'border-primary/40 bg-accent/50' : 'border-border bg-muted/30 hover:bg-muted/60'}`}>
                  <input
                    type="checkbox"
                    name="has_transport"
                    value="1"
                    checked={hasTransport}
                    onChange={(e) => setTransportChecked(e.target.checked)}
                    className="w-4 h-4 rounded border-input accent-primary"
                  />
                  <span className="text-sm font-semibold text-foreground">
                    Ada biaya penggantian transport
                  </span>
                </label>

                {hasTransport && (
                  <div className="space-y-4 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                          className="h-11 sm:h-12 text-base"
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
                          className="h-11 sm:h-12 text-base font-mono"
                        />
                      </div>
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
                        className="h-11 sm:h-12 text-base"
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
                className="w-full min-h-12 sm:min-h-13 text-base font-semibold cursor-pointer"
              >
                {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                {submitting
                  ? 'Mengirim Presensi...'
                  : 'Kirim Presensi & Lanjut Evaluasi Kegiatan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
