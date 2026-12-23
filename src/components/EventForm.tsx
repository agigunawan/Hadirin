import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, LocateFixed, Lock, MapPin, Unlock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { BookedRoomInfo } from '@/lib/collision';
import {
  CONFIG_FIELD_META,
  DEFAULT_EVENT_GEOFENCE,
  type EventGeofenceConfig,
  type EventGeofenceMode,
  type ResolvedConfigFields,
} from '@/lib/config-fields';
import { LOCATION_TYPE_LABELS, type LocationType } from '@/lib/enums';
import { toast } from '@/lib/toast';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

export interface EventWorkLocationOption {
  id: string;
  name: string;
  type: LocationType;
  latitude: string;
  longitude: string;
  radiusMeters: number;
}

interface RoomOption {
  id: string;
  name: string;
  capacity: number | null;
}

interface EventFormProps {
  mode: 'create' | 'edit';
  actionUrl: string;
  eventId?: string;
  rooms: RoomOption[];
  workLocations?: EventWorkLocationOption[];
  minDate?: string;
  scheduleLocked?: boolean;
  initialBookedRooms?: Record<string, BookedRoomInfo>;
  initialValues: {
    title: string;
    roomId: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    workUnit: string;
    configFields: ResolvedConfigFields;
    geofence?: EventGeofenceConfig;
  };
  errors?: string[];
}

export function EventForm({
  mode,
  actionUrl,
  eventId,
  rooms,
  workLocations = [],
  minDate,
  scheduleLocked = false,
  initialBookedRooms = {},
  initialValues,
  errors = [],
}: EventFormProps) {
  const defaultGeo: EventGeofenceConfig = initialValues.geofence ?? {
    ...DEFAULT_EVENT_GEOFENCE,
    mode: workLocations.length > 0 ? 'work_location' : 'custom',
    workLocationId: workLocations[0]?.id ?? null,
    radiusMeters: workLocations[0]?.radiusMeters ?? DEFAULT_EVENT_GEOFENCE.radiusMeters,
  };

  const [fields, setFields] = useState<ResolvedConfigFields>(initialValues.configFields);
  const [geofence, setGeofence] = useState<EventGeofenceConfig>(defaultGeo);
  const [detectingGeo, setDetectingGeo] = useState(false);
  const [roomId, setRoomId] = useState(initialValues.roomId);
  const [eventDate, setEventDate] = useState(initialValues.eventDate);
  const [startTime, setStartTime] = useState(initialValues.startTime);
  const [endTime, setEndTime] = useState(initialValues.endTime);
  const [bookedRooms, setBookedRooms] = useState<Record<string, BookedRoomInfo>>(initialBookedRooms);
  const [checkingRooms, setCheckingRooms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const isFirstScheduleRender = useRef(true);

  const resetSubmitting = useCallback(() => setSubmitting(false), []);
  usePageshowReset(resetSubmitting);

  useEffect(() => {
    if (scheduleLocked) return;
    if (isFirstScheduleRender.current) {
      isFirstScheduleRender.current = false;
      return;
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
      !/^\d{2}:\d{2}$/.test(startTime) ||
      !/^\d{2}:\d{2}$/.test(endTime) ||
      endTime <= startTime
    ) {
      setBookedRooms({});
      return;
    }

    const controller = new AbortController();
    setCheckingRooms(true);

    const params = new URLSearchParams({
      date: eventDate,
      start: startTime,
      end: endTime,
    });
    if (eventId) {
      params.set('excludeEventId', eventId);
    }

    fetch(`/api/events/room-availability?${params.toString()}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP error');
        return res.json() as Promise<{ bookedRooms?: Record<string, BookedRoomInfo> }>;
      })
      .then((data) => {
        const nextBooked = data?.bookedRooms ?? {};
        setBookedRooms(nextBooked);
        setRoomId((current) => {
          if (current && nextBooked[current]) {
            toast.info('Ruang rapat yang dipilih sudah terpakai pada jadwal ini. Silakan pilih ruang lain.');
            return '';
          }
          return current;
        });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setBookedRooms({});
        toast.error('Gagal memeriksa ketersediaan ruang rapat. Silakan coba lagi.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCheckingRooms(false);
        }
      });

    return () => controller.abort();
  }, [eventDate, startTime, endTime, eventId, scheduleLocked]);

  const bookedCount = rooms.filter((r) => Boolean(bookedRooms[r.id])).length;
  const allRoomsBooked = !scheduleLocked && rooms.length > 0 && bookedCount === rooms.length;

  const toggleField = (key: keyof ResolvedConfigFields, checked: boolean) => {
    if (key === 'coordinates' && geofence.enabled) return;
    setFields((prev) => ({
      ...prev,
      [key]: { enabled: checked, required: checked },
    }));
  };

  const handleToggleGeofence = (enabled: boolean) => {
    setGeofence((prev) => {
      const nextMode: EventGeofenceMode =
        workLocations.length === 0 && prev.mode !== 'custom' ? 'custom' : prev.mode;
      const nextLocId =
        nextMode === 'work_location'
          ? prev.workLocationId ?? workLocations[0]?.id ?? null
          : prev.workLocationId;
      return {
        ...prev,
        enabled,
        mode: nextMode,
        workLocationId: nextLocId,
      };
    });
    if (enabled) {
      setFields((prev) => ({
        ...prev,
        coordinates: { enabled: true, required: true },
      }));
    }
  };

  const handleSelectWorkLocation = (locId: string) => {
    const found = workLocations.find((l) => l.id === locId);
    setGeofence((prev) => ({
      ...prev,
      workLocationId: locId || null,
      radiusMeters: found ? found.radiusMeters : prev.radiusMeters,
    }));
  };

  const handleDetectCurrentCoords = () => {
    if (!navigator.geolocation) {
      toast.error('Browser tidak mendukung Geolocation.');
      return;
    }
    setDetectingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeofence((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setDetectingGeo(false);
        toast.success('Titik koordinat lokasi saat ini berhasil diambil.');
      },
      () => {
        setDetectingGeo(false);
        toast.error('Gagal mengambil koordinat GPS perangkat.');
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
    );
  };

  return (
    <form
      method="POST"
      action={actionUrl}
      onSubmit={() => setSubmitting(true)}
      className="space-y-6"
    >
      {errors.length > 0 && (
        <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200">
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 text-xs font-medium">
              {errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {scheduleLocked && (
        <Alert className="bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-800/60 dark:text-amber-200">
          <AlertDescription className="text-xs font-medium">
            Kegiatan sudah disetujui atau ditutup — jadwal, jam, dan ruang rapat terkunci bagi Admin Tim Kerja. Anda tetap dapat memperbarui judul, tim kerja, dan kolom formulir presensi.
          </AlertDescription>
        </Alert>
      )}

      <Card className="py-0 gap-0">
        <CardHeader className="px-5 py-4 border-b border-border">
          <CardTitle className="text-base font-bold">
            {mode === 'create' ? 'Informasi Kegiatan Baru' : 'Pengaturan Kegiatan'}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-sm font-medium">
              Nama kegiatan / rapat *
            </Label>
            <Input
              id="title"
              name="title"
              required
              defaultValue={initialValues.title}
              placeholder="Contoh: Rapat Koordinasi Kekarantinaan Kesehatan Pelabuhan"
              className="h-11"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="room_id" className="text-sm font-medium">
                Ruang rapat *
              </Label>
              <select
                id="room_id"
                name="room_id"
                required
                disabled={scheduleLocked}
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full h-11 rounded-lg border border-input bg-card px-3 text-sm disabled:opacity-60"
              >
                <option value="">-- Pilih Ruang Rapat --</option>
                {rooms.map((room) => {
                  const booked = bookedRooms[room.id];
                  const isBooked = Boolean(booked) && !scheduleLocked;
                  return (
                    <option key={room.id} value={room.id} disabled={isBooked}>
                      {room.name}
                      {room.capacity ? ` (Kapasitas ${room.capacity})` : ''}
                      {isBooked ? ` — Sudah dipakai (${booked.timeRange})` : ''}
                    </option>
                  );
                })}
              </select>
              {scheduleLocked && (
                <input type="hidden" name="room_id" value={initialValues.roomId} />
              )}
              {!scheduleLocked && (
                <p className="text-xs text-muted-foreground mt-1">
                  {checkingRooms
                    ? 'Memeriksa ketersediaan ruang rapat...'
                    : allRoomsBooked
                      ? 'Semua ruang rapat sudah terpakai pada tanggal dan jam ini. Silakan ubah jadwal.'
                      : bookedCount > 0
                        ? `${bookedCount} ruang rapat tidak dapat dipilih karena sudah terpakai pada jadwal tersebut.`
                        : 'Seluruh ruang rapat tersedia untuk jadwal terpilih.'}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="work_unit" className="text-sm font-medium">
                Tim kerja / unit penyelenggara *
              </Label>
              <Input
                id="work_unit"
                name="work_unit"
                required
                defaultValue={initialValues.workUnit}
                placeholder="Contoh: Tim Kerja Pengawasan Alat Angkut"
                className="h-11"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="event_date" className="text-sm font-medium">
                Tanggal pelaksanaan *
              </Label>
              <Input
                id="event_date"
                name="event_date"
                type="date"
                required
                min={scheduleLocked ? undefined : minDate}
                readOnly={scheduleLocked}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="h-11 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="start_time" className="text-sm font-medium">
                Jam mulai *
              </Label>
              <Input
                id="start_time"
                name="start_time"
                type="time"
                required
                readOnly={scheduleLocked}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-11 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="end_time" className="text-sm font-medium">
                Jam selesai *
              </Label>
              <Input
                id="end_time"
                name="end_time"
                type="time"
                required
                readOnly={scheduleLocked}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-11 font-mono"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="py-0 gap-0">
        <CardHeader className="px-5 py-4 border-b border-border flex flex-row items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              {geofence.enabled ? (
                <Lock className="w-4 h-4 text-primary shrink-0" />
              ) : (
                <Unlock className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
              <span>Kunci Lokasi &amp; Geofencing</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Aktifkan bila daftar hadir hanya boleh diisi peserta yang berada dalam radius lokasi kegiatan.
            </p>
          </div>
          <Switch
            checked={geofence.enabled}
            onCheckedChange={handleToggleGeofence}
            aria-label="Aktifkan Kunci Lokasi dan Geofencing"
          />
        </CardHeader>

        <CardContent className="p-5 sm:p-6 space-y-4">
          <input type="hidden" name="geofence_enabled" value={geofence.enabled ? '1' : '0'} />
          <input type="hidden" name="geofence_mode" value={geofence.mode} />
          <input
            type="hidden"
            name="geofence_work_location_id"
            value={geofence.workLocationId ?? ''}
          />
          {geofence.mode !== 'custom' && (
            <>
              <input type="hidden" name="geofence_custom_name" value={geofence.customName} />
              <input type="hidden" name="geofence_latitude" value={geofence.latitude} />
              <input type="hidden" name="geofence_longitude" value={geofence.longitude} />
            </>
          )}
          {geofence.mode === 'all_locations' && (
            <input
              type="hidden"
              name="geofence_radius_meters"
              value={String(geofence.radiusMeters)}
            />
          )}

          {!geofence.enabled ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
              Kunci lokasi <strong className="text-foreground">nonaktif</strong> untuk kegiatan ini — peserta dapat mengisi daftar hadir tanpa pembatasan jarak radius GPS.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-foreground">
                  Sumber Titik Lokasi
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={workLocations.length === 0}
                    onClick={() =>
                      setGeofence((prev) => ({
                        ...prev,
                        mode: 'work_location',
                        workLocationId: prev.workLocationId ?? workLocations[0]?.id ?? null,
                      }))
                    }
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      geofence.mode === 'work_location'
                        ? 'border-primary bg-accent/60 text-foreground ring-1 ring-primary'
                        : 'border-border bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className="text-xs font-bold">Lokasi Kerja Tertentu</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Pilih 1 kantor / wilker terdaftar
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={workLocations.length === 0}
                    onClick={() => setGeofence((prev) => ({ ...prev, mode: 'all_locations' }))}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      geofence.mode === 'all_locations'
                        ? 'border-primary bg-accent/60 text-foreground ring-1 ring-primary'
                        : 'border-border bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className="text-xs font-bold">Semua Lokasi BBKK</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Terima di semua kantor/wilker aktif
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGeofence((prev) => ({ ...prev, mode: 'custom' }))}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      geofence.mode === 'custom'
                        ? 'border-primary bg-accent/60 text-foreground ring-1 ring-primary'
                        : 'border-border bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className="text-xs font-bold">Titik Koordinat Kustom</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Tentukan titik GPS &amp; radius sendiri
                    </div>
                  </button>
                </div>
              </div>

              {geofence.mode === 'work_location' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label htmlFor="geo_work_loc" className="text-xs font-medium">
                      Pilih lokasi kerja BBKK *
                    </Label>
                    <select
                      id="geo_work_loc"
                      value={geofence.workLocationId ?? ''}
                      onChange={(e) => handleSelectWorkLocation(e.target.value)}
                      className="w-full h-11 rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="">-- Pilih Lokasi Kerja --</option>
                      {workLocations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({LOCATION_TYPE_LABELS[loc.type] ?? loc.type} — default {loc.radiusMeters} m)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="geo_radius_loc" className="text-xs font-medium">
                      Batas radius (meter) *
                    </Label>
                    <Input
                      id="geo_radius_loc"
                      name="geofence_radius_meters"
                      type="number"
                      min={10}
                      max={10000}
                      required
                      value={geofence.radiusMeters}
                      onChange={(e) =>
                        setGeofence((prev) => ({
                          ...prev,
                          radiusMeters: Number(e.target.value) || 0,
                        }))
                      }
                      className="h-11 font-mono"
                    />
                  </div>
                </div>
              )}

              {geofence.mode === 'all_locations' && (
                <div className="rounded-lg border border-primary/25 bg-accent/40 px-4 py-3 text-xs text-foreground flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    Peserta dapat melakukan presensi dari salah satu dari{' '}
                    <strong>{workLocations.length} lokasi kerja aktif</strong> BBKK Tanjung Priok sesuai batas radius masing-masing titik.
                  </div>
                </div>
              )}

              {geofence.mode === 'custom' && (
                <div className="space-y-4 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="geofence_custom_name" className="text-xs font-medium">
                        Nama tempat / lokasi kegiatan *
                      </Label>
                      <Input
                        id="geofence_custom_name"
                        name="geofence_custom_name"
                        required
                        value={geofence.customName}
                        onChange={(e) =>
                          setGeofence((prev) => ({ ...prev, customName: e.target.value }))
                        }
                        placeholder="Contoh: Gedung Kantor Induk BBKK / Hotel Mercure Ancol"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="geofence_radius_custom" className="text-xs font-medium">
                        Batas radius (meter) *
                      </Label>
                      <Input
                        id="geofence_radius_custom"
                        name="geofence_radius_meters"
                        type="number"
                        min={10}
                        max={10000}
                        required
                        value={geofence.radiusMeters}
                        onChange={(e) =>
                          setGeofence((prev) => ({
                            ...prev,
                            radiusMeters: Number(e.target.value) || 0,
                          }))
                        }
                        className="h-11 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-4 space-y-1.5">
                      <Label htmlFor="geofence_latitude" className="text-xs font-medium">
                        Latitude *
                      </Label>
                      <Input
                        id="geofence_latitude"
                        name="geofence_latitude"
                        required
                        value={geofence.latitude}
                        onChange={(e) =>
                          setGeofence((prev) => ({ ...prev, latitude: e.target.value }))
                        }
                        placeholder="-6.106600"
                        className="h-11 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-4 space-y-1.5">
                      <Label htmlFor="geofence_longitude" className="text-xs font-medium">
                        Longitude *
                      </Label>
                      <Input
                        id="geofence_longitude"
                        name="geofence_longitude"
                        required
                        value={geofence.longitude}
                        onChange={(e) =>
                          setGeofence((prev) => ({ ...prev, longitude: e.target.value }))
                        }
                        placeholder="106.883200"
                        className="h-11 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleDetectCurrentCoords}
                        disabled={detectingGeo}
                        className="w-full h-11 cursor-pointer"
                      >
                        {detectingGeo ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <LocateFixed className="w-4 h-4 text-primary" />
                        )}
                        {detectingGeo ? 'Mendeteksi...' : 'Ambil Titik GPS Saat Ini'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="py-0 gap-0">
        <CardHeader className="px-5 py-4 border-b border-border">
          <CardTitle className="text-base font-bold">
            Formulir Presensi
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Tentukan kolom apa saja yang wajib diisi Peserta saat memindai QR Code.
          </p>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-3">
          {CONFIG_FIELD_META.map((item) => {
            const lockedByGeofence = item.key === 'coordinates' && geofence.enabled;
            const active = lockedByGeofence || fields[item.key].enabled;
            return (
              <div
                key={item.key}
                className={`p-4 rounded-lg border flex items-center justify-between gap-4 transition-colors ${
                  active ? 'border-primary/40 bg-accent/50' : 'border-border bg-card'
                }`}
              >
                <input
                  type="hidden"
                  name={`config_${item.key}`}
                  value={active ? '1' : '0'}
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground">{item.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {lockedByGeofence
                      ? 'Aktif otomatis selama Kunci Lokasi dinyalakan'
                      : item.description}
                  </div>
                </div>
                <Switch
                  checked={active}
                  disabled={lockedByGeofence}
                  onCheckedChange={(checked) => toggleField(item.key, checked)}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <a
          href="/admin-tim-kerja/events"
          className="px-5 h-10 inline-flex items-center justify-center rounded-lg border border-border bg-card text-sm font-medium text-foreground hover:bg-muted"
        >
          Batal
        </a>
        <Button
          type="submit"
          disabled={submitting}
          className="px-6 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting
            ? 'Menyimpan...'
            : mode === 'create'
              ? 'Ajukan Kegiatan'
              : 'Simpan Perubahan'}
        </Button>
      </div>
    </form>
  );
}
