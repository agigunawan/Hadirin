import { useState } from 'react';
import { Edit, Plus, Search, Trash2, Users } from 'lucide-react';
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

export interface TimKerjaUserRow {
  id: string;
  name: string;
  username: string;
  email: string | null;
  workUnit: string | null;
  eventsCount: number;
}

interface SuperAdminUsersManagerProps {
  users: TimKerjaUserRow[];
  distinctUnits: string[];
  filters: {
    search: string;
    workUnit: string;
  };
  stats: {
    totalUsers: number;
    totalUnits: number;
    totalEventsByTimKerja: number;
  };
}

export function SuperAdminUsersManager({
  users,
  distinctUnits,
  filters,
  stats,
}: SuperAdminUsersManagerProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<TimKerjaUserRow | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [workUnit, setWorkUnit] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  const openCreate = () => {
    setEditing(null);
    setName('');
    setUsername('');
    setEmail('');
    setWorkUnit('');
    setPassword('');
    setPasswordConfirm('');
    setModalMode('create');
  };

  const openEdit = (row: TimKerjaUserRow) => {
    setEditing(row);
    setName(row.name);
    setUsername(row.username);
    setEmail(row.email ?? '');
    setWorkUnit(row.workUnit ?? '');
    setPassword('');
    setPasswordConfirm('');
    setModalMode('edit');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Tata Kelola Akun Admin Tim Kerja
          </h1>
          <p className="text-sm text-slate-500">
            Kelola akun penanggung jawab tim kerja pengaju kegiatan rapat.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4 mr-2" />
          Tambah Akun Tim Kerja
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Total Akun</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalUsers}</div>
          </CardContent>
        </Card>
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Tim Kerja Aktif</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalUnits}</div>
          </CardContent>
        </Card>
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Kegiatan Diajukan</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {stats.totalEventsByTimKerja}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-slate-200">
        <CardContent className="p-4">
          <form method="GET" action="/super-admin/users" className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                name="search"
                defaultValue={filters.search}
                placeholder="Cari nama, username, email, atau tim kerja..."
                className="pl-10 h-10 rounded-xl"
              />
            </div>

            {distinctUnits.length > 0 && (
              <select
                name="work_unit"
                defaultValue={filters.workUnit}
                className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">Semua Tim Kerja</option>
                {distinctUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            )}

            <Button type="submit" variant="outline" className="h-10 rounded-xl cursor-pointer">
              Filter
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border-slate-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="font-bold">Nama & Username</TableHead>
              <TableHead className="font-bold">Tim Kerja</TableHead>
              <TableHead className="font-bold">Email</TableHead>
              <TableHead className="font-bold text-center">Kegiatan</TableHead>
              <TableHead className="font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-slate-500">
                  Belum ada akun Admin Tim Kerja.
                </TableCell>
              </TableRow>
            ) : (
              users.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="flex items-center gap-2 font-bold text-slate-900">
                      <Users className="w-4 h-4 text-emerald-600" />
                      <span>{row.name}</span>
                    </div>
                    <div className="text-xs font-mono text-slate-500">@{row.username}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200">
                      {row.workUnit || '-'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">{row.email || '-'}</TableCell>
                  <TableCell className="text-center text-xs font-bold">{row.eventsCount}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(row)}
                        className="h-8 px-2.5 rounded-lg cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <form
                        method="POST"
                        action="/super-admin/users"
                        onSubmit={(e) => {
                          if (!window.confirm(`Hapus akun "${row.name}" (@${row.username})?`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="user_id" value={row.id} />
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
              {modalMode === 'edit' ? 'Ubah Akun Tim Kerja' : 'Tambah Akun Tim Kerja'}
            </DialogTitle>
          </DialogHeader>
          <form method="POST" action="/super-admin/users" className="space-y-4">
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update' : 'create'}
            />
            {editing && <input type="hidden" name="user_id" value={editing.id} />}

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">Nama Penanggung Jawab *</Label>
              <Input
                name="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Username *</Label>
                <Input
                  name="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="timker1"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Email (Opsional)</Label>
                <Input
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase">Nama Seksi / Tim Kerja *</Label>
              <Input
                name="work_unit"
                required
                value={workUnit}
                onChange={(e) => setWorkUnit(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">
                  Password {modalMode === 'create' ? '*' : '(Opsional)'}
                </Label>
                <Input
                  name="password"
                  type="password"
                  minLength={8}
                  required={modalMode === 'create'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 karakter"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Konfirmasi Password</Label>
                <Input
                  name="password_confirmation"
                  type="password"
                  minLength={8}
                  required={modalMode === 'create' || password.length > 0}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>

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
