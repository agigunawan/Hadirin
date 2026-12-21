import { useState } from 'react';
import { Building2, Edit, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

export interface RoomRow {
  id: string;
  name: string;
  capacity: number | null;
  isActive: boolean;
  eventsCount: number;
  todayEventsCount: number;
}

interface SuperAdminRoomsManagerProps {
  rooms: RoomRow[];
  search: string;
  stats: {
    totalRooms: number;
    totalCapacity: number;
    totalEvents: number;
  };
}

export function SuperAdminRoomsManager({
  rooms,
  search,
  stats,
}: SuperAdminRoomsManagerProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<RoomRow | null>(null);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('30');
  const [isActive, setIsActive] = useState(true);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCapacity('30');
    setIsActive(true);
    setModalMode('create');
  };

  const openEdit = (room: RoomRow) => {
    setEditing(room);
    setName(room.name);
    setCapacity(String(room.capacity ?? 30));
    setIsActive(room.isActive);
    setModalMode('edit');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Tata Kelola Ruang Rapat
          </h1>
          <p className="text-sm text-slate-500">
            Kelola daftar ruangan, kapasitas kursi, dan status ketersediaan reservasi.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4 mr-2" />
          Tambah Ruang Rapat
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Total Ruang Rapat</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalRooms}</div>
          </CardContent>
        </Card>
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Total Kapasitas</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {stats.totalCapacity.toLocaleString('id-ID')} Kursi
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Total Kegiatan</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalEvents}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-slate-200">
        <CardContent className="p-4">
          <form method="GET" action="/super-admin/rooms" className="flex gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                name="search"
                defaultValue={search}
                placeholder="Cari nama ruang rapat..."
                className="pl-10 h-10 rounded-xl"
              />
            </div>
            <Button type="submit" variant="outline" className="h-10 rounded-xl cursor-pointer">
              Cari
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="font-bold">Ruang Rapat</TableHead>
              <TableHead className="font-bold">Kapasitas</TableHead>
              <TableHead className="font-bold">Kegiatan Hari Ini / Total</TableHead>
              <TableHead className="font-bold">Status</TableHead>
              <TableHead className="font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-slate-500">
                  Belum ada data ruang rapat.
                </TableCell>
              </TableRow>
            ) : (
              rooms.map((room) => (
                <TableRow key={room.id}>
                  <TableCell className="font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-emerald-600" />
                      <span>{room.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{room.capacity ?? '-'} kursi</TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {room.todayEventsCount} hari ini • {room.eventsCount} total
                  </TableCell>
                  <TableCell>
                    <form method="POST" action="/super-admin/rooms">
                      <input type="hidden" name="_action" value="toggle_status" />
                      <input type="hidden" name="room_id" value={room.id} />
                      <button type="submit" className="cursor-pointer">
                        <Badge
                          variant="outline"
                          className={
                            room.isActive
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }
                        >
                          {room.isActive ? 'Aktif' : 'Nonaktif'}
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
                        onClick={() => openEdit(room)}
                        className="h-8 px-2.5 rounded-lg cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <form
                        method="POST"
                        action="/super-admin/rooms"
                        onSubmit={(e) => {
                          if (!window.confirm(`Hapus ruang rapat "${room.name}"?`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="room_id" value={room.id} />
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
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {modalMode === 'edit' ? 'Ubah Ruang Rapat' : 'Tambah Ruang Rapat'}
            </DialogTitle>
          </DialogHeader>
          <form method="POST" action="/super-admin/rooms" className="space-y-4">
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update' : 'create'}
            />
            {editing && <input type="hidden" name="room_id" value={editing.id} />}

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">Nama Ruang Rapat *</Label>
              <Input
                name="name"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">Kapasitas (Kursi) *</Label>
              <Input
                name="capacity"
                type="number"
                min={1}
                max={1000}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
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
              <span>Ruang rapat aktif dan dapat dipilih</span>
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
