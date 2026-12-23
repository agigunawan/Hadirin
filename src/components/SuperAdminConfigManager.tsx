import { useCallback, useState } from 'react';
import { Edit, Loader2, LocateFixed, MapPin, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Skeleton } from '@/components/ui/skeleton';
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
import { toast } from '@/lib/toast';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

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
  const [deleteTarget, setDeleteTarget] = useState<WorkLocationRow | null>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [togglingLocationId, setTogglingLocationId] = useState<string | null>(null);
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

  const resetForms = useCallback(() => {
    setSavingPolicy(false);
    setSavingLocation(false);
    setTogglingLocationId(null);
  }, []);
  usePageshowReset(resetForms);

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
    if (!navigator.geolocation) {
      toast.error('Browser tidak mendukung Geolocation.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(7));
        setLongitude(pos.coords.longitude.toFixed(7));
        toast.success('Koordinat perangkat berhasil diambil.');
      },
      () => toast.error('Gagal mengambil koordinat perangkat.')
    );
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
    if (!navigator.geolocation) {
      toast.error('Browser tidak mendukung Geolocation.');
      return;
    }
    setTesting(true);
    setTestResult(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latStr = pos.coords.latitude.toFixed(7);
        const lngStr = pos.coords.longitude.toFixed(7);
        setTestLat(latStr);
        setTestLng(lngStr);
        runCoordinateTest(latStr, lngStr);
      },
      (err) => {
        setTesting(false);
        const msg = err.message || 'Gagal mengambil koordinat perangkat.';
        setTestResult({ isValid: false, message: msg });
        toast.error(msg);
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
          Geofencing &amp; Lokasi Kerja
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Atur kebijakan radius presensi GPS dan daftar titik lokasi kerja BBKK Tanjung Priok.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="py-0 gap-0">
          <CardHeader className="px-5 py-4 border-b border-border">
            <CardTitle className="text-base font-bold">Pengaturan Kebijakan Geofence</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form
              method="POST"
              action="/super-admin/config"
              onSubmit={() => setSavingPolicy(true)}
              className="space-y-4"
            >
              <input type="hidden" name="_action" value="update_geofence" />

              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Nama kantor pusat</Label>
                <Input
                  name="office_center_name"
                  required
                  defaultValue={geofence.office_center_name}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Radius default (meter)</Label>
                <Input
                  name="default_radius_meters"
                  type="number"
                  min={10}
                  max={5000}
                  required
                  defaultValue={geofence.default_radius_meters}
                  className="font-mono"
                />
              </div>

              <div className="space-y-2.5 pt-2">
                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    name="is_enabled"
                    value="1"
                    defaultChecked={geofence.is_enabled}
                    className="w-4 h-4 rounded border-input accent-primary"
                  />
                  <span>Aktifkan modul geofencing</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    name="enforce_restriction"
                    value="1"
                    defaultChecked={geofence.enforce_restriction}
                    className="w-4 h-4 rounded border-input accent-primary"
                  />
                  <span>Tolak presensi di luar radius lokasi kerja aktif</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    name="strict_mode"
                    value="1"
                    defaultChecked={geofence.strict_mode}
                    className="w-4 h-4 rounded border-input accent-primary"
                  />
                  <span>Mode ketat (wajib menyertakan koordinat GPS yang valid)</span>
                </label>
              </div>

              <Button
                type="submit"
                disabled={savingPolicy}
                className="w-full cursor-pointer"
              >
                {savingPolicy && <Loader2 className="w-4 h-4 animate-spin" />}
                {savingPolicy ? 'Menyimpan...' : 'Simpan Kebijakan Geofence'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="py-0 gap-0">
          <CardHeader className="px-5 py-4 border-b border-border">
            <CardTitle className="text-base font-bold">Uji Koordinat GPS</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Simulasikan titik koordinat terhadap semua lokasi kerja aktif.
            </p>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Latitude</Label>
                <Input
                  value={testLat}
                  onChange={(e) => setTestLat(e.target.value)}
                  placeholder="-6.106600"
                  className="font-mono text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Longitude</Label>
                <Input
                  value={testLng}
                  onChange={(e) => setTestLng(e.target.value)}
                  placeholder="106.883200"
                  className="font-mono text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={detectAndTest}
                className="cursor-pointer"
              >
                <LocateFixed className="w-4 h-4" />
                Deteksi &amp; Uji Lokasi Saya
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={testing || !testLat || !testLng}
                onClick={() => runCoordinateTest(testLat, testLng)}
                className="cursor-pointer"
              >
                {testing && <Loader2 className="w-4 h-4 animate-spin" />}
                {testing ? 'Menguji...' : 'Uji Koordinat'}
              </Button>
            </div>

            {testing && <Skeleton className="h-12 w-full" />}

            {!testing && testResult && (
              <div
                className={`p-3.5 rounded-lg border text-xs font-medium ${
                  testResult.isValid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-800/60 dark:text-emerald-200'
                    : 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200'
                }`}
              >
                {testResult.message}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden py-0 gap-0">
        <CardHeader className="px-5 py-4 border-b border-border flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base font-bold">Titik Lokasi Kerja</CardTitle>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Lokasi
          </Button>
        </CardHeader>

        <div className="md:hidden divide-y divide-border">
          {locations.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-muted-foreground">
              Belum ada titik lokasi kerja terdaftar.
            </div>
          ) : (
            locations.map((loc) => (
              <div key={loc.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-foreground">{loc.name}</div>
                    {loc.address && (
                      <div className="text-xs text-muted-foreground mt-0.5">{loc.address}</div>
                    )}
                  </div>
                  <form
                    method="POST"
                    action="/super-admin/config"
                    onSubmit={() => setTogglingLocationId(loc.id)}
                  >
                    <input type="hidden" name="_action" value="toggle_location" />
                    <input type="hidden" name="location_id" value={loc.id} />
                    <button
                      type="submit"
                      disabled={togglingLocationId === loc.id}
                      className="cursor-pointer disabled:opacity-60"
                    >
                      <Badge
                        variant="outline"
                        className={
                          loc.isActive
                            ? 'bg-accent text-accent-foreground border-primary/20'
                            : 'bg-muted text-muted-foreground'
                        }
                      >
                        {togglingLocationId === loc.id
                          ? 'Mengubah...'
                          : loc.isActive
                            ? 'Aktif'
                            : 'Nonaktif'}
                      </Badge>
                    </button>
                  </form>
                </div>

                <div className="text-xs text-muted-foreground space-y-1">
                  <div>{LOCATION_TYPE_LABELS[loc.type] ?? loc.type}</div>
                  <div className="font-mono">
                    {loc.latitude}, {loc.longitude} (radius {loc.radiusMeters} m)
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(loc)}
                    className="flex-1 min-h-10 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(loc)}
                    className="min-h-10 text-destructive border-destructive/20 hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Lokasi</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Koordinat &amp; Radius</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-sm text-muted-foreground">
                    Belum ada titik lokasi kerja terdaftar.
                  </TableCell>
                </TableRow>
              ) : (
                locations.map((loc) => (
                  <TableRow key={loc.id}>
                    <TableCell className="whitespace-normal">
                      <div className="flex items-center gap-2 font-semibold text-foreground">
                        <MapPin className="w-4 h-4 text-primary shrink-0" />
                        <span>{loc.name}</span>
                      </div>
                      {loc.address && (
                        <div className="text-xs text-muted-foreground mt-0.5">{loc.address}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {LOCATION_TYPE_LABELS[loc.type] ?? loc.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      <div>
                        {loc.latitude}, {loc.longitude}
                      </div>
                      <div className="text-primary font-sans font-medium mt-0.5">
                        Radius: {loc.radiusMeters} m
                      </div>
                    </TableCell>
                    <TableCell>
                      <form
                        method="POST"
                        action="/super-admin/config"
                        onSubmit={() => setTogglingLocationId(loc.id)}
                      >
                        <input type="hidden" name="_action" value="toggle_location" />
                        <input type="hidden" name="location_id" value={loc.id} />
                        <button
                          type="submit"
                          disabled={togglingLocationId === loc.id}
                          className="cursor-pointer disabled:opacity-60"
                        >
                          <Badge
                            variant="outline"
                            className={
                              loc.isActive
                                ? 'bg-accent text-accent-foreground border-primary/20'
                                : 'bg-muted text-muted-foreground'
                            }
                          >
                            {togglingLocationId === loc.id
                              ? 'Mengubah...'
                              : loc.isActive
                                ? 'Aktif'
                                : 'Nonaktif'}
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
                          className="cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTarget(loc)}
                          aria-label={`Hapus ${loc.name}`}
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
        </div>
      </Card>

      <Dialog open={modalMode !== null} onOpenChange={(o) => !savingLocation && !o && setModalMode(null)}>
        <DialogContent className="max-w-lg" showCloseButton={!savingLocation}>
          <DialogHeader>
            <DialogTitle>
              {modalMode === 'edit' ? 'Ubah Titik Lokasi Kerja' : 'Tambah Titik Lokasi Kerja'}
            </DialogTitle>
          </DialogHeader>
          <form
            method="POST"
            action="/super-admin/config"
            onSubmit={() => setSavingLocation(true)}
            className="space-y-4"
          >
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update_location' : 'create_location'}
            />
            {editing && <input type="hidden" name="location_id" value={editing.id} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Nama lokasi *</Label>
                <Input
                  name="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Kategori *</Label>
                <select
                  name="type"
                  value={type}
                  onChange={(e) => setType(e.target.value as LocationType)}
                  className="w-full h-10 rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="KANTOR_INDUK">Kantor Induk</option>
                  <option value="WILKER">Wilayah Kerja (Wilker)</option>
                  <option value="POS_PELAYANAN">Pos Pelayanan</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Latitude *</Label>
                <Input
                  name="latitude"
                  type="number"
                  step="any"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="font-mono text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Longitude *</Label>
                <Input
                  name="longitude"
                  type="number"
                  step="any"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="font-mono text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Radius (m) *</Label>
                <Input
                  name="radius_meters"
                  type="number"
                  min={10}
                  max={5000}
                  required
                  value={radiusMeters}
                  onChange={(e) => setRadiusMeters(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={detectCurrentForForm}
                className="text-xs cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                Ambil Koordinat Perangkat Ini
              </Button>
              <Input
                name="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Kode (opsional)"
                className="w-36 h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Alamat (opsional)</Label>
              <Input
                name="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                name="is_active"
                value="1"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-input accent-primary"
              />
              <span>Lokasi aktif digunakan untuk validasi</span>
            </label>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={savingLocation}
                onClick={() => setModalMode(null)}
                className="cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={savingLocation}
                className="cursor-pointer"
              >
                {savingLocation && <Loader2 className="w-4 h-4 animate-spin" />}
                {savingLocation ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Titik Lokasi Kerja"
        description={`Titik lokasi "${deleteTarget?.name ?? ''}" akan dihapus dari sistem geofence. Lanjutkan?`}
        actionUrl="/super-admin/config"
        hiddenFields={{
          _action: 'delete_location',
          location_id: deleteTarget?.id ?? '',
        }}
      />
    </div>
  );
}
