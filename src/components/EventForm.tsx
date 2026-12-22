import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { BookedRoomInfo } from '@/lib/collision';
import { CONFIG_FIELD_META, type ResolvedConfigFields } from '@/lib/config-fields';
import { toast } from '@/lib/toast';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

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
  };
  errors?: string[];
}

export function EventForm({
  mode,
  actionUrl,
  eventId,
  rooms,
  minDate,
  scheduleLocked = false,
  initialBookedRooms = {},
  initialValues,
  errors = [],
}: EventFormProps) {
  const [fields, setFields] = useState<ResolvedConfigFields>(initialValues.configFields);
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
    setFields((prev) => ({
      ...prev,
      [key]: { enabled: checked, required: checked },
    }));
  };

  return (
    <form
      method="POST"
      action={actionUrl}
      onSubmit={() => setSubmitting(true)}
      className="space-y-6"
    >
      {errors.length > 0 && (
        <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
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
        <Alert className="bg-amber-50 border-amber-200 text-amber-900">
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
        <CardHeader className="px-5 py-4 border-b border-border">
          <CardTitle className="text-base font-bold">
            Konfigurasi Kolom Formulir Presensi
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Tentukan kolom apa saja yang wajib diisi Peserta saat memindai QR Code.
          </p>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-3">
          {CONFIG_FIELD_META.map((item) => {
            const active = fields[item.key].enabled;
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
                  <div className="text-xs text-muted-foreground mt-0.5">{item.description}</div>
                </div>
                <Switch
                  checked={active}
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
