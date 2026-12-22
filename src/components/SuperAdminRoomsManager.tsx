import { useCallback, useState } from 'react';
import { Building2, Edit, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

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
  const [deleteTarget, setDeleteTarget] = useState<RoomRow | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [togglingRoomId, setTogglingRoomId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('30');
  const [isActive, setIsActive] = useState(true);

  const resetForms = useCallback(() => {
    setSubmittingModal(false);
    setTogglingRoomId(null);
  }, []);
  usePageshowReset(resetForms);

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
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
            Tata Kelola Ruang Rapat
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola daftar ruangan, kapasitas kursi, dan status ketersediaan reservasi.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Ruang Rapat
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="text-xs font-medium text-muted-foreground">Total Ruang Rapat</div>
            <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-1">
              {stats.totalRooms}
            </div>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="text-xs font-medium text-muted-foreground">Total Kapasitas</div>
            <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-1">
              {stats.totalCapacity.toLocaleString('id-ID')}{' '}
              <span className="text-sm font-sans font-medium text-muted-foreground">Kursi</span>
            </div>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="text-xs font-medium text-muted-foreground">Total Kegiatan</div>
            <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-1">
              {stats.totalEvents}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="py-0">
        <CardContent className="p-4">
          <form method="GET" action="/super-admin/rooms" className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                name="search"
                defaultValue={search}
                placeholder="Cari nama ruang rapat..."
                className="pl-10"
              />
            </div>
            <Button type="submit" variant="outline" className="cursor-pointer">
              Cari
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="md:hidden space-y-3">
        {rooms.length === 0 ? (
          <Card className="py-0">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Belum ada data ruang rapat.
            </CardContent>
          </Card>
        ) : (
          rooms.map((room) => (
            <Card key={room.id} className="py-0">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <Building2 className="w-4 h-4 text-primary shrink-0" />
                    <span>{room.name}</span>
                  </div>
                  <form
                    method="POST"
                    action="/super-admin/rooms"
                    onSubmit={() => setTogglingRoomId(room.id)}
                  >
                    <input type="hidden" name="_action" value="toggle_status" />
                    <input type="hidden" name="room_id" value={room.id} />
                    <button
                      type="submit"
                      disabled={togglingRoomId === room.id}
                      className="cursor-pointer disabled:opacity-60"
                    >
                      <Badge
                        variant="outline"
                        className={
                          room.isActive
                            ? 'bg-accent text-accent-foreground border-primary/20'
                            : 'bg-muted text-muted-foreground'
                        }
                      >
                        {togglingRoomId === room.id
                          ? 'Mengubah...'
                          : room.isActive
                            ? 'Aktif'
                            : 'Nonaktif'}
                      </Badge>
                    </button>
                  </form>
                </div>

                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                  <span>Kapasitas: {room.capacity ?? '-'} kursi</span>
                  <span>
                    {room.todayEventsCount} hari ini ({room.eventsCount} total)
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(room)}
                    className="flex-1 min-h-10 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(room)}
                    className="min-h-10 text-destructive border-destructive/20 hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card className="hidden md:block overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60">
              <TableHead>Ruang Rapat</TableHead>
              <TableHead>Kapasitas</TableHead>
              <TableHead>Kegiatan Hari Ini / Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-muted-foreground">
                  Belum ada data ruang rapat.
                </TableCell>
              </TableRow>
            ) : (
              rooms.map((room) => (
                <TableRow key={room.id}>
                  <TableCell className="font-semibold text-foreground">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-primary" />
                      <span>{room.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-mono">{room.capacity ?? '-'} kursi</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {room.todayEventsCount} hari ini — {room.eventsCount} total
                  </TableCell>
                  <TableCell>
                    <form
                      method="POST"
                      action="/super-admin/rooms"
                      onSubmit={() => setTogglingRoomId(room.id)}
                    >
                      <input type="hidden" name="_action" value="toggle_status" />
                      <input type="hidden" name="room_id" value={room.id} />
                      <button
                        type="submit"
                        disabled={togglingRoomId === room.id}
                        className="cursor-pointer disabled:opacity-60"
                      >
                        <Badge
                          variant="outline"
                          className={
                            room.isActive
                              ? 'bg-accent text-accent-foreground border-primary/20'
                              : 'bg-muted text-muted-foreground'
                          }
                        >
                          {togglingRoomId === room.id
                            ? 'Mengubah...'
                            : room.isActive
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
                        onClick={() => openEdit(room)}
                        className="cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(room)}
                        aria-label={`Hapus ${room.name}`}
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
      </Card>

      <Dialog open={modalMode !== null} onOpenChange={(o) => !submittingModal && !o && setModalMode(null)}>
        <DialogContent className="max-w-md" showCloseButton={!submittingModal}>
          <DialogHeader>
            <DialogTitle>
              {modalMode === 'edit' ? 'Ubah Ruang Rapat' : 'Tambah Ruang Rapat'}
            </DialogTitle>
          </DialogHeader>
          <form
            method="POST"
            action="/super-admin/rooms"
            onSubmit={() => setSubmittingModal(true)}
            className="space-y-4"
          >
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update' : 'create'}
            />
            {editing && <input type="hidden" name="room_id" value={editing.id} />}

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Nama ruang rapat *</Label>
              <Input
                name="name"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Kapasitas (kursi) *</Label>
              <Input
                name="capacity"
                type="number"
                min={1}
                max={1000}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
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
              <span>Ruang rapat aktif dan dapat dipilih</span>
            </label>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submittingModal}
                onClick={() => setModalMode(null)}
                className="cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={submittingModal}
                className="cursor-pointer"
              >
                {submittingModal && <Loader2 className="w-4 h-4 animate-spin" />}
                {submittingModal ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Ruang Rapat"
        description={`Ruang rapat "${deleteTarget?.name ?? ''}" akan dihapus dari daftar. Lanjutkan?`}
        actionUrl="/super-admin/rooms"
        hiddenFields={{
          _action: 'delete',
          room_id: deleteTarget?.id ?? '',
        }}
      />
    </div>
  );
}
