<script setup lang="ts">
import type { ContactMessage, MessageStatus, Paginated } from '~/types/api';

/** docs/features/contact.md: inbox. */
definePageMeta({ layout: 'admin' });

const api = useApi();
const toast = useToast();
const status = ref<'' | MessageStatus>('');
const q = ref('');
const page = ref(1);
const result = ref<Paginated<ContactMessage> | null>(null);

async function load() {
  try {
    result.value = await api.list<ContactMessage>('/admin/messages', { page: page.value, limit: 20, status: status.value || undefined, q: q.value || undefined });
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
}
const debouncedLoad = useDebounceFn(load, 300);
watch([status, q], () => {
  page.value = 1;
  debouncedLoad();
});
watch(page, load, { immediate: true });

const colors: Record<MessageStatus, 'primary' | 'muted' | 'success' | 'warning' | 'danger'> = {
  NEW: 'primary',
  READ: 'muted',
  REPLIED: 'success',
  ARCHIVED: 'warning',
  SPAM: 'danger',
};
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Messages" description="From the contact form. You also get an email for each new message.">
      <UiInput v-model="q" placeholder="Search name, email, subject" />
      <UiInput
        v-model="status"
        :options="[
          { value: '', label: 'Inbox (no spam)' },
          { value: 'NEW', label: 'New' },
          { value: 'READ', label: 'Read' },
          { value: 'REPLIED', label: 'Replied' },
          { value: 'ARCHIVED', label: 'Archived' },
          { value: 'SPAM', label: 'Spam' },
        ]"
      />
    </AdminPageHeader>
    <AdminCard>
      <UiEmpty v-if="result && !result.data.length" title="No messages" />
      <ul class="divide-y divide-border">
        <li v-for="m in result?.data" :key="m.id">
          <NuxtLink :to="`/admin/messages/${m.id}`" class="flex items-start gap-4 py-3.5 hover:text-primary">
            <span class="mt-1.5 size-2 shrink-0 rounded-full" :class="m.status === 'NEW' ? 'bg-primary' : 'bg-transparent'" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm text-text" :class="m.status === 'NEW' && 'font-semibold'">{{ m.name }} <span class="font-normal text-muted">&lt;{{ m.email }}&gt;</span></p>
              <p class="truncate text-sm text-muted">{{ m.subject || 'No subject' }} — {{ m.message }}</p>
            </div>
            <div class="shrink-0 text-right">
              <UiBadge :color="colors[m.status]">{{ m.status }}</UiBadge>
              <p class="mt-1 text-xs text-muted">{{ formatDate(m.createdAt) }}</p>
            </div>
          </NuxtLink>
        </li>
      </ul>
      <UiPagination v-model="page" :meta="result?.meta" class="mt-4" />
    </AdminCard>
  </div>
</template>
