import { useState } from 'react';
import { Calendar, Clock, MapPin, Building2, LocateFixed } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SignatureCanvas } from '@/components/SignatureCanvas';
import { SwafotoCapture } from '@/components/SwafotoCapture';
import type { ResolvedConfigFields } from '@/lib/config-fields';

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

  const handleDetectGps = async () => {
    setGpsStatus('loading');
    setGpsMessage('Mengambil sinyal GPS...');
    try {
      const coords = await getBrowserCoordinates();
      setCoordinates(coords);
      setGpsStatus('success');
      setGpsMessage('Titik lokasi berhasil dideteksi.');
    } catch (err) {
      setGpsStatus('error');
      setGpsMessage(err instanceof Error ? err.message : 'Gagal mendeteksi lokasi.');
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setClientError('');
    if (!signatureData) {
      e.preventDefault();
      setClientError('Tanda tangan digital wajib dibubuhkan pada kanvas.');
      return;
    }
    if (configFields.swafoto.enabled && configFields.swafoto.required && !swafotoData) {
      e.preventDefault();
      setClientError('Foto swafoto (selfie) wajib diambil terlebih dahulu.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white rounded-3xl p-6 shadow-xl border border-white/10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold uppercase tracking-wider mb-3">
          Daftar Hadir Kegiatan
        </div>
        <h2 className="text-xl font-extrabold leading-snug">{eventTitle}</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{roomName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{formattedTime}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{workUnit}</span>
          </div>
        </div>
      </div>

      {(errors.length > 0 || clientError) && (
        <Alert variant="destructive" className="rounded-2xl bg-rose-50 border-rose-200 text-rose-800">
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 text-xs font-medium">
              {clientError && <li>{clientError}</li>}
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card className="rounded-3xl shadow-xl border-slate-200/80">
        <CardContent className="p-6 md:p-8">
          <form
            method="POST"
            action={`/presensi/${encodeURIComponent(token)}`}
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Kategori Peserta
              </Label>
              <input type="hidden" name="is_internal" value={isInternal ? '1' : '0'} />
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsInternal(true)}
                  className={`h-12 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                    isInternal
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Internal BBKK
                </button>
                <button
                  type="button"
                  onClick={() => setIsInternal(false)}
                  className={`h-12 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                    !isInternal
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Eksternal
                </button>
              </div>
            </div>

            {configFields.full_name.enabled && (
              <div className="space-y-2">
                <Label htmlFor="full_name" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Nama Lengkap & Gelar {configFields.full_name.required && <span className="text-rose-500">*</span>}
                </Label>
                <Input
                  id="full_name"
                  name="full_name"
                  required={configFields.full_name.required}
                  defaultValue={oldValues.full_name ?? ''}
                  placeholder="Contoh: dr. Andi Wijaya, M.Kes"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            )}

            {configFields.nip_or_id.enabled && (
              <div className="space-y-2">
                <Label htmlFor="nip_or_id" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  NIP / NIK / ID Pegawai {configFields.nip_or_id.required && <span className="text-rose-500">*</span>}
                </Label>
                <Input
                  id="nip_or_id"
                  name="nip_or_id"
                  required={configFields.nip_or_id.required}
                  defaultValue={oldValues.nip_or_id ?? ''}
                  placeholder="18 digit NIP atau NIK/ID"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            )}

            {configFields.gender.enabled && (
              <div className="space-y-2">
                <Label htmlFor="gender" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Jenis Kelamin {configFields.gender.required && <span className="text-rose-500">*</span>}
                </Label>
                <select
                  id="gender"
                  name="gender"
                  required={configFields.gender.required}
                  defaultValue={oldValues.gender ?? 'LAKI_LAKI'}
                  className="w-full h-12 rounded-xl border border-input bg-background px-3 text-base"
                >
                  <option value="LAKI_LAKI">Laki-laki</option>
                  <option value="PEREMPUAN">Perempuan</option>
                </select>
              </div>
            )}

            {configFields.agency.enabled && (
              <div className="space-y-2">
                <Label htmlFor="agency" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Instansi / Tim Kerja Asal {configFields.agency.required && <span className="text-rose-500">*</span>}
                </Label>
                <Input
                  id="agency"
                  name="agency"
                  required={configFields.agency.required}
                  defaultValue={oldValues.agency ?? (isInternal ? 'BBKK Tanjung Priok' : '')}
                  placeholder="Nama instansi atau tim kerja"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            )}

            {configFields.position.enabled && (
              <div className="space-y-2">
                <Label htmlFor="position" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Jabatan Kedinasan {configFields.position.required && <span className="text-rose-500">*</span>}
                </Label>
                <Input
                  id="position"
                  name="position"
                  required={configFields.position.required}
                  defaultValue={oldValues.position ?? ''}
                  placeholder="Contoh: Epidemiolog Kesehatan Ahli Muda"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            )}

            {configFields.phone.enabled && (
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Nomor HP / WhatsApp {configFields.phone.required && <span className="text-rose-500">*</span>}
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  required={configFields.phone.required}
                  defaultValue={oldValues.phone ?? ''}
                  placeholder="08xxxxxxxxxx"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            )}

            {configFields.address.enabled && (
              <div className="space-y-2">
                <Label htmlFor="address" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Alamat Instansi / Domisili {configFields.address.required && <span className="text-rose-500">*</span>}
                </Label>
                <Input
                  id="address"
                  name="address"
                  required={configFields.address.required}
                  defaultValue={oldValues.address ?? ''}
                  placeholder="Alamat lengkap"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            )}

            {(configFields.coordinates.enabled || isGeofenceEnforced) && (
              <div className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <Label htmlFor="coordinates" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Koordinat Lokasi GPS{' '}
                  {(configFields.coordinates.required || (isGeofenceEnforced && isGeofenceStrictMode)) && (
                    <span className="text-rose-500">*</span>
                  )}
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
                    className="h-12 rounded-xl text-base font-mono bg-white"
                  />
                  <Button
                    type="button"
                    onClick={handleDetectGps}
                    disabled={gpsStatus === 'loading'}
                    className="h-12 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shrink-0 cursor-pointer"
                  >
                    <LocateFixed className="w-4 h-4 mr-2" />
                    {gpsStatus === 'loading' ? 'Mendeteksi...' : 'Deteksi GPS'}
                  </Button>
                </div>
                {!isGeofenceEnforced && defaultOfficeCoords && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoordinates(defaultOfficeCoords);
                      setGpsStatus('success');
                      setGpsMessage('Titik kantor BBKK Tanjung Priok disetel.');
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Gunakan Titik Kantor BBKK Tanjung Priok
                  </button>
                )}
                {gpsMessage && (
                  <p className={`text-xs font-medium ${gpsStatus === 'error' ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {gpsMessage}
                  </p>
                )}
              </div>
            )}

            {configFields.transport.enabled && (
              <div className="space-y-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <label className="flex items-center gap-3 cursor-pointer min-h-12">
                  <input
                    type="checkbox"
                    name="has_transport"
                    value="1"
                    checked={hasTransport}
                    onChange={(e) => setHasTransport(e.target.checked)}
                    className="w-5 h-5 rounded border-slate-300 text-emerald-600"
                  />
                  <span className="text-sm font-bold text-slate-800">
                    Ada biaya penggantian transport
                  </span>
                </label>

                {hasTransport && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <div className="space-y-1.5">
                      <Label htmlFor="bank_name" className="text-xs font-bold uppercase text-slate-700">
                        Nama Bank *
                      </Label>
                      <Input
                        id="bank_name"
                        name="bank_name"
                        required
                        defaultValue={oldValues.bank_name ?? ''}
                        placeholder="BRI / Mandiri / BNI / BCA"
                        className="h-12 rounded-xl text-base bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bank_account_no" className="text-xs font-bold uppercase text-slate-700">
                        Nomor Rekening *
                      </Label>
                      <Input
                        id="bank_account_no"
                        name="bank_account_no"
                        required
                        defaultValue={oldValues.bank_account_no ?? ''}
                        placeholder="Nomor rekening tanpa spasi"
                        className="h-12 rounded-xl text-base bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bank_account_name" className="text-xs font-bold uppercase text-slate-700">
                        Nama Pemilik Rekening *
                      </Label>
                      <Input
                        id="bank_account_name"
                        name="bank_account_name"
                        required
                        defaultValue={oldValues.bank_account_name ?? ''}
                        placeholder="Sesuai buku tabungan"
                        className="h-12 rounded-xl text-base bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {configFields.swafoto.enabled && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <input type="hidden" name="swafoto_data" value={swafotoData} />
                <SwafotoCapture
                  value={swafotoData}
                  onChange={setSwafotoData}
                  required={configFields.swafoto.required}
                />
              </div>
            )}

            <input type="hidden" name="signature_data" value={signatureData} />
            <SignatureCanvas
              value={signatureData}
              onChange={setSignatureData}
              height={200}
            />

            <Button
              type="submit"
              className="w-full h-14 rounded-2xl text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/25 cursor-pointer"
            >
              Kirim Presensi & Lanjut Survei IKM
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
