import { useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Home,
  LogOut,
  MapPin,
  Menu,
  PenTool,
  Users,
  X,
} from 'lucide-react';
import { USER_ROLE_LABELS } from '@/lib/enums';

interface AppShellProps {
  user: App.SessionUser;
  currentPath: string;
  children?: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  matchPrefix: string;
  icon: React.ComponentType<{ className?: string }>;
}

const superAdminNav: NavItem[] = [
  { href: '/super-admin/dashboard', label: 'Dasbor Utama', matchPrefix: '/super-admin/dashboard', icon: Home },
  { href: '/super-admin/events', label: 'Verifikasi Kegiatan', matchPrefix: '/super-admin/events', icon: ClipboardCheck },
  { href: '/super-admin/rooms', label: 'Ruang Rapat', matchPrefix: '/super-admin/rooms', icon: Building2 },
  { href: '/super-admin/users', label: 'Akun Tim Kerja', matchPrefix: '/super-admin/users', icon: Users },
  { href: '/super-admin/audit-logs', label: 'Audit Log Sistem', matchPrefix: '/super-admin/audit-logs', icon: Clock },
  { href: '/super-admin/config', label: 'Geofencing & Lokasi', matchPrefix: '/super-admin/config', icon: MapPin },
];

const timKerjaNav: NavItem[] = [
  { href: '/admin-tim-kerja/events', label: 'Daftar Kegiatan', matchPrefix: '/admin-tim-kerja/events', icon: Calendar },
  { href: '/admin-tim-kerja/signatories', label: 'Profil Penandatangan', matchPrefix: '/admin-tim-kerja/signatories', icon: PenTool },
];

export function AppShell({ user, currentPath, children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'HI';

  return (
    <div className="min-h-screen flex flex-col md:flex-row w-full min-w-0 bg-slate-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-gradient-to-b from-slate-900 via-slate-900 to-emerald-950 text-white flex flex-col shadow-2xl transition-transform duration-300 md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="h-20 flex items-center justify-between px-6 border-b border-white/10 bg-black/20">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-emerald-300 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-emerald-500/30">
              <CheckCircle2 className="w-6 h-6 text-slate-900" />
            </div>
            <div>
              <div className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5">
                Hadir <span className="text-emerald-400">In</span>
              </div>
              <div className="text-[10px] tracking-wider uppercase font-semibold text-emerald-300/80">
                BBKK Tanjung Priok
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-2 text-slate-400 hover:text-white md:hidden"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {user.role === 'SUPER_ADMIN' && (
            <>
              <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pengelola Sistem
              </div>
              {superAdminNav.map((item) => {
                const Icon = item.icon;
                const active = currentPath.startsWith(item.matchPrefix);
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      active
                        ? 'bg-emerald-500 text-slate-950 font-semibold shadow-lg shadow-emerald-500/30'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </>
          )}

          <div className="pt-4 px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Admin Tim Kerja
          </div>
          {timKerjaNav.map((item) => {
            const Icon = item.icon;
            const active = currentPath.startsWith(item.matchPrefix);
            return (
              <a
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-semibold shadow-lg shadow-emerald-500/30'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 bg-black/20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-emerald-700/80 border border-emerald-400/40 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-bold text-white truncate">{user.name}</div>
              <div className="text-[10px] text-emerald-300/80 truncate">
                {USER_ROLE_LABELS[user.role]}
              </div>
            </div>
          </div>

          <form method="POST" action="/logout" className="shrink-0">
            <button
              type="submit"
              title="Keluar Sistem"
              className="p-2 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </form>
        </div>
      </aside>

      <div className="flex-1 md:pl-72 flex flex-col min-h-screen min-w-0 w-full">
        <header className="h-16 bg-white border-b border-slate-200 px-4 flex items-center justify-between md:hidden sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-slate-600 hover:text-slate-900"
            aria-label="Buka menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="font-bold text-slate-900 flex items-center gap-1">
            Hadir <span className="text-emerald-600">In</span>
          </div>
          <div className="w-8" />
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 w-full max-w-full min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
