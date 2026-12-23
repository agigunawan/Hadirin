import { useCallback, useState } from 'react';
import { Edit, Loader2, Plus, Search, Trash2, Users } from 'lucide-react';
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
import { toast } from '@/lib/toast';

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
  const [deleteTarget, setDeleteTarget] = useState<TimKerjaUserRow | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [modalError, setModalError] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [workUnit, setWorkUnit] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  const resetSubmitting = useCallback(() => setSubmittingModal(false), []);
  usePageshowReset(resetSubmitting);

  const openCreate = () => {
    setModalError('');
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
    setModalError('');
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
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-foreground tracking-tight">
            Akun Admin Tim Kerja
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola akun penanggung jawab tim kerja pengaju kegiatan rapat.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Akun Tim Kerja
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="text-xs font-medium text-muted-foreground">Total Akun</div>
            <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-1">
              {stats.totalUsers}
            </div>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="text-xs font-medium text-muted-foreground">Tim Kerja Aktif</div>
            <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-1">
              {stats.totalUnits}
            </div>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="text-xs font-medium text-muted-foreground">Kegiatan Diajukan</div>
            <div className="text-2xl sm:text-[28px] font-bold text-foreground font-mono tabular-nums mt-1">
              {stats.totalEventsByTimKerja}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="py-0">
        <CardContent className="p-4">
          <form method="GET" action="/super-admin/users" className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                name="search"
                defaultValue={filters.search}
                placeholder="Cari nama, username, email, atau tim kerja..."
                className="pl-10"
              />
            </div>

            {distinctUnits.length > 0 && (
              <select
                name="work_unit"
                defaultValue={filters.workUnit}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">Semua Tim Kerja</option>
                {distinctUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            )}

            <Button type="submit" variant="outline" className="cursor-pointer">
              Filter
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="md:hidden space-y-3">
        {users.length === 0 ? (
          <Card className="py-0">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Belum ada akun Admin Tim Kerja.
            </CardContent>
          </Card>
        ) : (
          users.map((row) => (
            <Card key={row.id} className="py-0">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-foreground">{row.name}</div>
                    <div className="text-xs font-mono text-muted-foreground">@{row.username}</div>
                  </div>
                  <Badge variant="outline" className="bg-accent text-accent-foreground border-primary/20">
                    {row.workUnit || '-'}
                  </Badge>
                </div>

                <div className="text-xs text-muted-foreground flex flex-wrap justify-between gap-2">
                  <span>{row.email || 'Email tidak diisi'}</span>
                  <span className="font-mono font-medium text-foreground">{row.eventsCount} kegiatan</span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(row)}
                    className="flex-1 min-h-10 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(row)}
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
              <TableHead>Nama &amp; Username</TableHead>
              <TableHead>Tim Kerja</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-center">Kegiatan</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-sm text-muted-foreground">
                  Belum ada akun Admin Tim Kerja.
                </TableCell>
              </TableRow>
            ) : (
              users.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Users className="w-4 h-4 text-primary" />
                      <span>{row.name}</span>
                    </div>
                    <div className="text-xs font-mono text-muted-foreground">@{row.username}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-accent text-accent-foreground border-primary/20">
                      {row.workUnit || '-'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{row.email || '-'}</TableCell>
                  <TableCell className="text-center text-xs font-mono font-semibold">{row.eventsCount}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(row)}
                        className="cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        aria-label={`Hapus ${row.name}`}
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

      <Dialog
        open={modalMode !== null}
        onOpenChange={(o) => {
          if (!submittingModal && !o) {
            setModalError('');
            setModalMode(null);
          }
        }}
      >
        <DialogContent className="max-w-md" showCloseButton={!submittingModal}>
          <DialogHeader>
            <DialogTitle>
              {modalMode === 'edit' ? 'Ubah Akun Tim Kerja' : 'Tambah Akun Tim Kerja'}
            </DialogTitle>
          </DialogHeader>
          <form
            method="POST"
            action="/super-admin/users"
            data-astro-reload
            onSubmit={(e) => {
              setModalError('');
              const normalizedUsername = username.trim().toLowerCase();
              if (!/^[a-z0-9_-]+$/.test(normalizedUsername)) {
                e.preventDefault();
                const msg = 'Username hanya boleh huruf kecil, angka, tanda hubung (-), atau garis bawah (_).';
                setModalError(msg);
                toast.error(msg);
                return;
              }
              if ((modalMode === 'create' || password.length > 0) && password.length < 8) {
                e.preventDefault();
                const msg = 'Kata sandi minimal 8 karakter.';
                setModalError(msg);
                toast.error(msg);
                return;
              }
              if ((modalMode === 'create' || password.length > 0) && password !== passwordConfirm) {
                e.preventDefault();
                const msg = 'Konfirmasi kata sandi tidak cocok.';
                setModalError(msg);
                toast.error(msg);
                return;
              }
              setSubmittingModal(true);
            }}
            className="space-y-4"
          >
            {modalError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200 text-xs font-medium">
                {modalError}
              </div>
            )}
            <input
              type="hidden"
              name="_action"
              value={modalMode === 'edit' ? 'update' : 'create'}
            />
            {editing && <input type="hidden" name="user_id" value={editing.id} />}

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Nama penanggung jawab *</Label>
              <Input
                name="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Username *</Label>
                <Input
                  name="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                  placeholder="timker1"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Email (opsional)</Label>
                <Input
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Nama seksi / tim kerja *</Label>
              <Input
                name="work_unit"
                required
                value={workUnit}
                onChange={(e) => setWorkUnit(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">
                  Kata sandi {modalMode === 'create' ? '*' : '(opsional)'}
                </Label>
                <Input
                  name="password"
                  type="password"
                  minLength={8}
                  required={modalMode === 'create'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 karakter"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Konfirmasi kata sandi</Label>
                <Input
                  name="password_confirmation"
                  type="password"
                  minLength={8}
                  required={modalMode === 'create' || password.length > 0}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                />
              </div>
            </div>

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
        title="Hapus Akun Tim Kerja"
        description={`Akun "${deleteTarget?.name ?? ''}" (@${deleteTarget?.username ?? ''}) akan dihapus dari sistem. Lanjutkan?`}
        actionUrl="/super-admin/users"
        hiddenFields={{
          _action: 'delete',
          user_id: deleteTarget?.id ?? '',
        }}
      />
    </div>
  );
}
