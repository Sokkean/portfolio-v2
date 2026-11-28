export interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

let nextId = 1;

/** App-wide toasts (rendered once by UiToaster). */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => []);

  function show(type: Toast['type'], message: string, ms = 4000) {
    const toast = { id: nextId++, type, message };
    toasts.value = [...toasts.value, toast];
    setTimeout(() => dismiss(toast.id), ms);
  }

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  return {
    toasts,
    dismiss,
    success: (m: string) => show('success', m),
    error: (m: string) => show('error', m, 6000),
    info: (m: string) => show('info', m),
  };
}
