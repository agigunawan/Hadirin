import { useState } from 'react';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface LoginFormProps {
  initialUsername?: string;
  error?: string | null;
  info?: string | null;
  isDev?: boolean;
}

export function LoginForm({
  initialUsername = '',
  error,
  info,
  isDev = false,
}: LoginFormProps) {
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Card className="rounded-3xl shadow-xl border-slate-200/80 overflow-hidden">
      <CardHeader className="text-center pb-2 pt-8">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-emerald-400 text-white flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/25">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Masuk ke Sistem
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Portal Pengelola & Admin Tim Kerja Hadir In
        </p>
      </CardHeader>

      <CardContent className="p-6 md:p-8 pt-4">
        {info && (
          <Alert className="mb-5 bg-sky-50 border-sky-200 text-sky-800 rounded-2xl">
            <AlertDescription>{info}</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mb-5 bg-rose-50 border-rose-200 text-rose-800 rounded-2xl">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form method="POST" action="/login" className="space-y-5">
          <div className="space-y-2">
            <Label
              htmlFor="username"
              className="text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Nama Pengguna (Username)
            </Label>
            <div className="relative">
              <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                placeholder="Contoh: superadmin atau timker1"
                className="pl-11 h-12 rounded-xl text-base"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="password"
              className="text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Kata Sandi
            </Label>
            <div className="relative">
              <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••••••"
                className="pl-11 pr-11 h-12 rounded-xl text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                tabIndex={-1}
                aria-label="Tampilkan atau sembunyikan kata sandi"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-12 rounded-2xl text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25 cursor-pointer"
          >
            Masuk ke Dasbor
          </Button>
        </form>

        {isDev && (
          <div className="mt-8 pt-6 border-t border-slate-100 bg-slate-50/70 -mx-6 -mb-6 md:-mx-8 md:-mb-8 p-6 rounded-b-3xl">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 text-center">
              Klik untuk Isi Cepat (Lokal):
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setUsername('superadmin');
                  setPassword('AdminPriok2026!');
                }}
                className="text-left p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-800">Super Admin</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    Isi
                  </span>
                </div>
                <div className="text-slate-500 font-mono text-[11px]">
                  User: <strong className="text-slate-700">superadmin</strong>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUsername('timker1');
                  setPassword('TimkerPriok2026!');
                }}
                className="text-left p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-800">Admin Tim Kerja</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    Isi
                  </span>
                </div>
                <div className="text-slate-500 font-mono text-[11px]">
                  User: <strong className="text-slate-700">timker1</strong>
                </div>
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
