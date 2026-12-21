import { useState } from 'react';
import { Edit, LocateFixed, MapPin, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  LOCATION_TYPE_LABELS,
  type LocationType,
} from '@/lib/enums';
import type { GeofenceSettings } from '@/lib/geofence';

export interface WorkLocationRow {
  id: string;
  name: string;
  code: string | null;
  type: LocationType;
  latitude: string;
  longitude: string;
  radiusMeters: number;
  address: string | null;
  isActive: boolean;
}

interface SuperAdminConfigManagerProps {
  geofence: GeofenceSettings;
  locations: WorkLocationRow[];
}

export function SuperAdminConfigManager({
  geofence,
  locations,
}: SuperAdminConfigManagerProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<WorkLocationRow | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState<LocationType>('WILKER');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(String(geofence.default_radius_meters));
  const [address, setAddress] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [testLat, setTestLat] = useState('');
  const [testLng, setTestLng] = useState('');
  const [testResult, setTestResult] = useState<{
    isValid: boolean;
    message: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCode('');
    setType('WILKER');
    setLatitude('');
    setLongitude('');
    setRadiusMeters(String(geofence.default_radius_meters));
    setAddress('');
    setIsActive(true);
    setModalMode('create');
  };

  const openEdit = (loc: WorkLocationRow) => {
    setEditing(loc);
    setName(loc.name);
    setCode(loc.code ?? '');
    setType(loc.type);
    setLatitude(loc.latitude);
    setLongitude(loc.longitude);
    setRadiusMeters(String(loc.radiusMeters));
    setAddress(loc.address ?? '');
    setIsActive(loc.isActive);
    setModalMode('edit');
  };

  const detectCurrentForForm = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLatitude(pos.coords.latitude.toFixed(7));
      setLongitude(pos.coords.longitude.toFixed(7));
    });
  };

  const runCoordinateTest = async (latVal: string, lngVal: string) => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/super-admin/test-coordinate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: Number(latVal),
          longitude: Number(lngVal),
        }),
      });
      const json = (await res.json()) as {
        is_valid?: boolean;
        message?: string;
        error?: string;
      };
      setTestResult({
        isValid: Boolean(json.is_valid),
        message: json.message ?? json.error ?? 'Gagal memeriksa koordinat.',
      });
    } catch {
      setTestResult({ isValid: false, message: 'Terjadi kesalahan jaringan.' });
    } finally {
      setTesting(false);
    }
  };

  const detectAndTest = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const latStr = pos.coords.latitude.toFixed(7);
      const lngStr = pos.coords.longitude.toFixed(7);
      setTestLat(latStr);
      setTestLng(lngStr);
      runCoordinateTest(latStr, lngStr);
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Geofencing & Lokasi Kerja
        </h1>
        <p className="text-sm text-slate-500">
          Atur kebijakan radius presensi GPS dan daftar titik lokasi kerja BBKK Tanjung Priok.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="rounded-3xl border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg font-extrabold">Pengaturan Kebijakan Geofence</CardTitle>
          </CardHeader>
          <CardContent>
            <form method="POST" action="/super-admin/config" className="space-y-4">
              <input type="hidden" name="_action" value="update_geofence" />

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Nama Kantor Pusat</Label>
                <Input
                  name="office_center_name"
                  required
                  defaultValue={geofence.office_center_name}
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Radius Default (Meter)</Label>
                <Input
                  name="default_radius_meters"
                  type="number"
                  min={10}
                  max={5000}
                  required
                  defaultValue={geofence.default_radius_meters}
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-2.5 pt-2">
                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    name="is_enabled"
                    value="1"
                    defaultChecked={geofence.is_enabled}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Aktifkan modul geofencing</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    name="enforce_restriction"
                    value="1"
                    defaultChecked={geofence.enforce_restriction}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Tolak presensi di luar radius lokasi kerja aktif</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    name="strict_mode"
                    value="1"
                    defaultChecked={geofence.strict_mode}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Mode Ketat (Wajib menyertakan koordinat GPS yang valid)</span>
                </label>
              </div>

              <Button
                type="submit"
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                Simpan Kebijakan Geofence
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg font-extrabold">Uji Koordinat GPS</CardTitle>
            <p className="text-xs text-slate-500">
              Simulasikan titik koordinat terhadap semua lokasi kerja aktif.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Latitude</Label>
                <Input
                  value={testLat}
                  onChange={(e) => setTestLat(e.target.value)}
                  placeholder="-6.106600"
                  className="rounded-xl font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Longitude</Label>
                <Input
                  value={testLng}
                  onChange={(e) => setTestLng(e.target.value)}
                  placeholder="106.883200"
                  className="rounded-xl font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={detectAndTest}
                className="rounded-xl cursor-pointer"
              >
                <LocateFixed className="w-4 h-4 mr-2" />
                Deteksi & Uji Lokasi Saya
              </Button>
              <Button
                type="button"
                disabled={testing || !testLat || !testLng}
                onClick={() => runCoordinateTest(testLat, testLng)}
                className="rounded-xl bg-slate-900 text-white cursor-pointer"
              >
                {testing ? 'Menguji...' : 'Uji Koordinat'}
              </Button>
            </div>

            {testResult && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-medium ${
                  testResult.isValid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {testResult.message}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-slate-200 overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg font-extrabold">Titik Lokasi Kerja</CardTitle>
          </div>
          <Button
            type="button"
            onClick={openCreate}
            className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Tambah Lokasi
          </Button>
        </CardHeader>

        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="font-bold">Lokasi</TableHead>
              <TableHead className="font-bold">Kategori</TableHead>
              <TableHead className="font-bold">Koordinat & Radius</TableHead>
              <TableHead className="font-bold">Status</TableHead>
              <TableHead className="font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {locations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-slate-500">
                  Belum ada titik lokasi kerja terdaftar.
                </TableCell>
              </TableRow>
            ) : (
              locations.map((loc) => (
                <TableRow key={loc.id}>
                  <TableCell>
                    <div className="flex items-center gap-2 font-bold text-slate-900">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <span>{loc.name}</span>
                    </div>
                    {loc.address && (
                      <div className="text-xs text-slate-500 mt-0.5">{loc.address}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[11px]">
                      {LOCATION_TYPE_LABELS[loc.type] ?? loc.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-mono">
                    <div>
                      {loc.latitude}, {loc.longitude}
                    </div>
                    <div className="text-emerald-700 font-sans font-semibold mt-0.5">
                      Radius: {loc.radiusMeters} m
                    </div>
                  </TableCell>
                  <TableCell>
                    <form method="POST" action="/super-admin/config">
                      <input type="hidden" name="_action" value="toggle_location" />
                      <input type="hidden" name="location_id" value={loc.id} />
                      <button type="submit" className="cursor-pointer">
                        <Badge
                          variant="outline"
                          className={
                            loc.isActive
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }
                        >
                          {loc.isActive ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </button>
                    </form>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(loc)}
                        className="h-8 px-2.5 rounded-lg cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <form
                        method="POST"
                        action="/super-admin/config"
                        onSubmit={(e) => {
                          if (!window.confirm(`Hapus lokasi "${loc.name}"?`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="_action" value="delete_location" />
                        <input type="hidden" name="location_id" value={loc.id} />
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
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {modalMode === 'edit' ? 'Ubah Titik Lokasi Kerja' : 'Tambah Titik Lokasi Kerja'}
            </DialogTitle>
          </DialogHeader>
          <form method="POST" action="/super-admin/config" className="space-y-4">
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update_location' : 'create_location'}
            />
            {editing && <input type="hidden" name="location_id" value={editing.id} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Nama Lokasi *</Label>
                <Input
                  name="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Kategori *</Label>
                <select
                  name="type"
                  value={type}
                  onChange={(e) => setType(e.target.value as LocationType)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="KANTOR_INDUK">Kantor Induk</option>
                  <option value="WILKER">Wilayah Kerja (Wilker)</option>
                  <option value="POS_PELAYANAN">Pos Pelayanan</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Latitude *</Label>
                <Input
                  name="latitude"
                  type="number"
                  step="any"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="rounded-xl font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Longitude *</Label>
                <Input
                  name="longitude"
                  type="number"
                  step="any"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="rounded-xl font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Radius (m) *</Label>
                <Input
                  name="radius_meters"
                  type="number"
                  min={10}
                  max={5000}
                  required
                  value={radiusMeters}
                  onChange={(e) => setRadiusMeters(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={detectCurrentForForm}
                className="rounded-xl text-xs cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5 mr-1.5" />
                Ambil Koordinat Perangkat Ini
              </Button>
              <Input
                name="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Kode (opsional)"
                className="w-36 h-8 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">Alamat (Opsional)</Label>
              <Input
                name="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                name="is_active"
                value="1"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600"
              />
              <span>Lokasi aktif digunakan untuk validasi</span>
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
