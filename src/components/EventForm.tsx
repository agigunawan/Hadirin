import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CONFIG_FIELD_META, type ResolvedConfigFields } from '@/lib/config-fields';

interface RoomOption {
  id: string;
  name: string;
  capacity: number | null;
}

interface EventFormProps {
  mode: 'create' | 'edit';
  actionUrl: string;
  rooms: RoomOption[];
  minDate?: string;
  scheduleLocked?: boolean;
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
  rooms,
  minDate,
  scheduleLocked = false,
  initialValues,
  errors = [],
}: EventFormProps) {
  const [fields, setFields] = useState<ResolvedConfigFields>(initialValues.configFields);

  const toggleField = (key: keyof ResolvedConfigFields, checked: boolean) => {
    setFields((prev) => ({
      ...prev,
      [key]: { enabled: checked, required: checked },
    }));
  };

  return (
    <form method="POST" action={actionUrl} className="space-y-6">
      {errors.length > 0 && (
        <Alert variant="destructive" className="rounded-2xl bg-rose-50 border-rose-200 text-rose-800">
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
        <Alert className="rounded-2xl bg-amber-50 border-amber-200 text-amber-800">
          <AlertDescription className="text-xs font-medium">
            Kegiatan sudah disetujui/ditutup — jadwal, jam, dan ruang rapat terkunci bagi Admin Tim Kerja. Anda tetap dapat memperbarui judul, tim kerja, dan kolom presensi.
          </AlertDescription>
        </Alert>
      )}

      <Card className="rounded-3xl shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg font-extrabold">
            {mode === 'create' ? 'Informasi Kegiatan Baru' : 'Pengaturan Kegiatan'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Nama Kegiatan / Rapat *
            </Label>
            <Input
              id="title"
              name="title"
              required
              defaultValue={initialValues.title}
              placeholder="Contoh: Rapat Koordinasi Kekarantinaan Kesehatan Pelabuhan"
              className="h-11 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="room_id" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Ruang Rapat *
              </Label>
              <select
                id="room_id"
                name="room_id"
                required
                disabled={scheduleLocked}
                defaultValue={initialValues.roomId}
                className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm disabled:opacity-60"
              >
                <option value="">-- Pilih Ruang Rapat --</option>
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name} {room.capacity ? `(Kapasitas ${room.capacity})` : ''}
                  </option>
                ))}
              </select>
              {scheduleLocked && (
                <input type="hidden" name="room_id" value={initialValues.roomId} />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="work_unit" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Tim Kerja / Unit Penyelenggara *
              </Label>
              <Input
                id="work_unit"
                name="work_unit"
                required
                defaultValue={initialValues.workUnit}
                placeholder="Contoh: Tim Kerja Pengawasan Alat Angkut"
                className="h-11 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="event_date" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Tanggal Pelaksanaan *
              </Label>
              <Input
                id="event_date"
                name="event_date"
                type="date"
                required
                min={scheduleLocked ? undefined : minDate}
                readOnly={scheduleLocked}
                defaultValue={initialValues.eventDate}
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="start_time" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Jam Mulai *
              </Label>
              <Input
                id="start_time"
                name="start_time"
                type="time"
                required
                readOnly={scheduleLocked}
                defaultValue={initialValues.startTime}
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_time" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Jam Selesai *
              </Label>
              <Input
                id="end_time"
                name="end_time"
                type="time"
                required
                readOnly={scheduleLocked}
                defaultValue={initialValues.endTime}
                className="h-11 rounded-xl"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-3xl shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg font-extrabold">
            Konfigurasi Kolom Formulir Presensi
          </CardTitle>
          <p className="text-xs text-slate-500">
            Tentukan kolom apa saja yang wajib diisi peserta saat memindai QR Code.
          </p>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CONFIG_FIELD_META.map((item) => {
            const active = fields[item.key].enabled;
            return (
              <div
                key={item.key}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-colors ${
                  active ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <input
                  type="hidden"
                  name={`config_${item.key}`}
                  value={active ? '1' : '0'}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-800">{item.label}</div>
                  <div className="text-xs text-slate-500">{item.description}</div>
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

      <div className="flex items-center justify-end gap-3">
        <a
          href="/admin-tim-kerja/events"
          className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Batal
        </a>
        <Button
          type="submit"
          className="px-6 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
        >
          {mode === 'create' ? 'Ajukan Kegiatan' : 'Simpan Perubahan'}
        </Button>
      </div>
    </form>
  );
}
