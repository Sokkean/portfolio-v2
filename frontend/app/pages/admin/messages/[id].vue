<script setup lang="ts">
import type { ContactMessage, MessageStatus } from '~/types/api';

definePageMeta({ layout: 'admin' });

const route = useRoute();
const api = useApi();
const toast = useToast();
const { confirm } = useConfirm();
const message = ref<ContactMessage | null>(null);

onMounted(async () => {
  try {
    message.value = await api.get<ContactMessage>(`/admin/messages/${route.params.id}`); // opening marks it as read
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
});

const replyHref = computed(() => {
  const m = message.value;
  if (!m) return '';
  const subject = encodeURIComponent(`Re: ${m.subject ?? 'Your message'}`);
  const body = encodeURIComponent(`\n\n---\n${m.name} wrote:\n${m.message}`);
  return `mailto:${m.email}?subject=${subject}&body=${body}`;
});

async function setStatus(status: MessageStatus) {
  try {
    message.value = await api.patch<ContactMessage>(`/admin/messages/${route.params.id}/status`, { status });
    toast.success(`Marked as ${status.toLowerCase()}`);
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
}

async function remove() {
  if (!(await confirm({ title: 'Delete this message?', confirmLabel: 'Delete', danger: true }))) return;
  await api.delete(`/admin/messages/${route.params.id}`);
  await navigateTo('/admin/messages');
}

function reply() {
  window.location.href = replyHref.value;
  if (message.value?.status !== 'REPLIED') setStatus('REPLIED');
}
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader :title="message?.subject || 'Message'">
      <UiButton variant="ghost" icon="lucide:arrow-left" to="/admin/messages">Back</UiButton>
    </AdminPageHeader>
    <div v-if="!message" class="skeleton h-64 rounded-2xl" />
    <AdminCard v-else>
      <div class="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p class="font-semibold text-text">{{ message.name }}</p>
          <a :href="`mailto:${message.email}`" class="text-sm text-primary">{{ message.email }}</a>
        </div>
        <div class="text-right text-xs text-muted">
          <UiBadge>{{ message.status }}</UiBadge>
          <p class="mt-1">{{ formatDate(message.createdAt, { dateStyle: 'medium', timeStyle: 'short' }) }}</p>
        </div>
      </div>
      <p class="py-5 text-sm leading-relaxed whitespace-pre-wrap text-text">{{ message.message }}</p>
      <div class="flex flex-wrap gap-2 border-t border-border pt-4">
        <UiButton icon="lucide:reply" @click="reply">Reply by email</UiButton>
        <UiButton variant="secondary" icon="lucide:check" :disabled="message.status === 'REPLIED'" @click="setStatus('REPLIED')">Mark replied</UiButton>
        <UiButton variant="secondary" icon="lucide:archive" @click="setStatus('ARCHIVED')">Archive</UiButton>
        <UiButton variant="ghost" icon="lucide:shield-alert" @click="setStatus('SPAM')">Spam</UiButton>
        <UiButton variant="ghost" icon="lucide:trash-2" @click="remove">Delete</UiButton>
      </div>
    </AdminCard>
  </div>
</template>
