import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  toast,
  TOAST_EVENT_NAME,
  type ToastPayload,
  type ToastVariant,
} from '@/lib/toast';

const TOAST_DURATION_MS = 3000;

const VARIANT_STYLES: Record<
  ToastVariant,
  { wrapper: string; iconClass: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    wrapper: 'border-primary/30 bg-card text-foreground',
    iconClass: 'text-primary',
    Icon: CheckCircle2,
  },
  error: {
    wrapper: 'border-destructive/35 bg-card text-foreground',
    iconClass: 'text-destructive',
    Icon: AlertCircle,
  },
  info: {
    wrapper: 'border-sky-300 bg-card text-foreground',
    iconClass: 'text-sky-700',
    Icon: Info,
  },
};

export function Toaster() {
  const [items, setItems] = useState<ToastPayload[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const removeToast = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;

    const handleEvent = (event: Event) => {
      const custom = event as CustomEvent<ToastPayload>;
      const payload = custom.detail;
      if (!payload) return;

      setItems((prev) => [...prev.slice(-3), payload]);

      const timerId = window.setTimeout(() => {
        removeToast(payload.id);
      }, TOAST_DURATION_MS);
      timers.set(payload.id, timerId);
    };

    const flushQueryFlash = () => {
      const url = new URL(window.location.href);
      const flashKeys: Array<{ param: string; variant: ToastVariant }> = [
        { param: 'success', variant: 'success' },
        { param: 'error', variant: 'error' },
        { param: 'info', variant: 'info' },
      ];

      let changed = false;
      for (const { param, variant } of flashKeys) {
        const value = url.searchParams.get(param);
        if (value) {
          changed = true;
          url.searchParams.delete(param);
          toast[variant](value);
        }
      }

      if (changed) {
        const cleanUrl = `${url.pathname}${url.searchParams.toString() ? `?${url.searchParams.toString()}` : ''}${url.hash}`;
        window.history.replaceState(window.history.state, '', cleanUrl);
      }
    };

    window.addEventListener(TOAST_EVENT_NAME, handleEvent);
    document.addEventListener('astro:page-load', flushQueryFlash);
    flushQueryFlash();

    return () => {
      window.removeEventListener(TOAST_EVENT_NAME, handleEvent);
      document.removeEventListener('astro:page-load', flushQueryFlash);
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, [removeToast]);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[9998] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {items.map((item) => {
        const { wrapper, iconClass, Icon } = VARIANT_STYLES[item.variant];
        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all ${wrapper}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconClass}`} />
            <p className="text-sm font-medium leading-snug flex-1">{item.message}</p>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              aria-label="Tutup notifikasi"
              className="p-1 -mr-1 -mt-0.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
