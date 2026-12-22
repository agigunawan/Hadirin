export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastPayload {
  id: string;
  variant: ToastVariant;
  message: string;
}

export const TOAST_EVENT_NAME = 'hadirin:toast';

function emitToast(variant: ToastVariant, message: string): void {
  if (typeof window === 'undefined' || !message.trim()) return;
  const detail: ToastPayload = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    variant,
    message: message.trim(),
  };
  window.dispatchEvent(new CustomEvent<ToastPayload>(TOAST_EVENT_NAME, { detail }));
}

export const toast = {
  success: (message: string) => emitToast('success', message),
  error: (message: string) => emitToast('error', message),
  info: (message: string) => emitToast('info', message),
};
