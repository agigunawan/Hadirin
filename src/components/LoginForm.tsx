import { useCallback, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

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
  const [submitting, setSubmitting] = useState(false);

  const resetSubmitting = useCallback(() => setSubmitting(false), []);
  usePageshowReset(resetSubmitting);

  return (
    <Card className="rounded-xl border-border bg-card overflow-hidden py-0 gap-0">
      <CardHeader className="px-6 pt-6 pb-4 border-b border-border gap-1">
        <h2 className="text-xl font-extrabold text-foreground tracking-tight">
          Masuk ke Sistem
        </h2>
        <p className="text-sm text-muted-foreground">
          Gunakan akun Pengelola atau Admin Tim Kerja Anda.
        </p>
      </CardHeader>

      <CardContent className="p-6">
        {info && (
          <Alert className="mb-5 bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/50 dark:border-sky-800/60 dark:text-sky-200">
            <AlertDescription>{info}</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mb-5 bg-red-50 border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form
          method="POST"
          action="/login"
          onSubmit={() => setSubmitting(true)}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="username" className="text-sm font-medium text-foreground">
              Nama pengguna atau email
            </Label>
            <div className="relative">
              <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                placeholder="Contoh: superadmin atau timker1"
                className="pl-10 h-12 text-base"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-sm font-medium text-foreground">
              Kata sandi
            </Label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Masukkan kata sandi"
                className="pl-10 pr-12 h-12 text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-2 rounded-md cursor-pointer"
                tabIndex={-1}
                aria-label="Tampilkan atau sembunyikan kata sandi"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="w-full mt-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Memproses...' : 'Masuk'}
          </Button>
        </form>

        {isDev && (
          <div className="mt-6 pt-5 border-t border-border">
            <div className="text-xs font-medium text-muted-foreground mb-3">
              Isi cepat akun pengembangan lokal
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setUsername('superadmin');
                  setPassword('AdminPriok2026!');
                }}
                className="text-left p-3 rounded-lg bg-muted/50 border border-border hover:border-primary hover:bg-accent/50 transition-colors cursor-pointer min-h-12"
              >
                <div className="font-semibold text-foreground">Super Admin</div>
                <div className="text-muted-foreground font-mono mt-0.5">superadmin</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUsername('timker1');
                  setPassword('TimkerPriok2026!');
                }}
                className="text-left p-3 rounded-lg bg-muted/50 border border-border hover:border-primary hover:bg-accent/50 transition-colors cursor-pointer min-h-12"
              >
                <div className="font-semibold text-foreground">Admin Tim Kerja</div>
                <div className="text-muted-foreground font-mono mt-0.5">timker1</div>
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
