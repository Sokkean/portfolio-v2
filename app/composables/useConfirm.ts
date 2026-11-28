interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
  resolve?: (ok: boolean) => void;
}

/** Promise-based confirm dialog (rendered once by UiConfirm): `if (await confirm({...})) ...` */
export function useConfirm() {
  const state = useState<ConfirmState>('confirm', () => ({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    danger: false,
  }));

  function confirm(options: { title: string; message?: string; confirmLabel?: string; danger?: boolean }): Promise<boolean> {
    return new Promise((resolve) => {
      state.value = {
        open: true,
        title: options.title,
        message: options.message ?? '',
        confirmLabel: options.confirmLabel ?? 'Confirm',
        danger: options.danger ?? false,
        resolve,
      };
    });
  }

  function answer(ok: boolean) {
    state.value.resolve?.(ok);
    state.value = { ...state.value, open: false, resolve: undefined };
  }

  return { state, confirm, answer };
}
