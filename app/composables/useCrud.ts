/**
 * Shared admin list + form logic for simple reorderable resources
 * (docs/architecture/reusable-code.md: one helper instead of copy-pasted pages).
 */
export function useCrud<T extends { id: number }, F extends object>(
  resource: string,
  emptyForm: () => F,
  options: { /** What to reload after a change (default: this list). */ reload?: () => Promise<void> } = {},
) {
  const api = useApi();
  const toast = useToast();
  const { confirm } = useConfirm();

  const items = ref<T[]>([]) as Ref<T[]>;
  const loading = ref(false);
  const saving = ref(false);
  const editingId = ref<number | null>(null);
  const formOpen = ref(false);
  const form = ref(emptyForm()) as Ref<F>;

  async function load() {
    loading.value = true;
    try {
      items.value = await api.get<T[]>(`/admin/${resource}`);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  const refresh = () => (options.reload ?? load)();

  function openCreate(initial: Partial<F> = {}) {
    editingId.value = null;
    form.value = { ...emptyForm(), ...initial };
    formOpen.value = true;
  }

  function openEdit(item: T, toForm: (item: T) => F) {
    editingId.value = item.id;
    form.value = toForm(item);
    formOpen.value = true;
  }

  async function save(body: unknown = form.value): Promise<boolean> {
    saving.value = true;
    try {
      if (editingId.value) await api.patch(`/admin/${resource}/${editingId.value}`, body);
      else await api.post(`/admin/${resource}`, body);
      toast.success('Saved');
      formOpen.value = false;
      await refresh();
      return true;
    } catch (error) {
      toast.error(apiErrorMessage(error));
      return false;
    } finally {
      saving.value = false;
    }
  }

  async function remove(item: T, label: string) {
    if (!(await confirm({ title: `Delete ${label}?`, message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true }))) return;
    try {
      await api.delete(`/admin/${resource}/${item.id}`);
      toast.success('Deleted');
      await refresh();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  }

  /** Moves an item up/down and saves the new order. */
  async function move(list: { id: number }[], index: number, delta: -1 | 1, path = resource) {
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const ids = list.map((i) => i.id);
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    try {
      await api.patch(`/admin/${path}/reorder`, { ids });
      await refresh();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  }

  return { items, loading, saving, editingId, formOpen, form, load, openCreate, openEdit, save, remove, move };
}
