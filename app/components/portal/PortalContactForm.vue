<script setup lang="ts">
/** docs/features/contact.md: honeypot + rate limit on the server; Turnstile when configured. */
const props = defineProps<{ successMessage?: string }>();

const route = useRoute();
const form = reactive({ name: '', email: '', subject: typeof route.query.subject === 'string' ? route.query.subject.slice(0, 150) : '', message: '', website: '' });
const state = ref<'idle' | 'sending' | 'sent'>('idle');
const error = ref('');

async function submit() {
  error.value = '';
  state.value = 'sending';
  try {
    await $fetch('/api/public/contact', { method: 'POST', body: form });
    state.value = 'sent';
    Object.assign(form, { name: '', email: '', subject: '', message: '', website: '' });
  } catch (e) {
    state.value = 'idle';
    const status = (e as { statusCode?: number }).statusCode;
    error.value = status === 429 ? 'Too many messages. Please try again in a few minutes.' : apiErrorMessage(e);
  }
}
</script>

<template>
  <div class="glass glass-highlight rounded-2xl p-6 sm:p-8">
    <Transition mode="out-in" enter-active-class="transition duration-300" enter-from-class="opacity-0 scale-95">
      <div v-if="state === 'sent'" class="flex flex-col items-center gap-3 py-10 text-center">
        <div class="grid size-16 place-items-center rounded-full bg-success/15 text-success">
          <Icon name="lucide:check" class="size-8" />
        </div>
        <p class="text-lg font-semibold text-text">{{ props.successMessage || 'Message sent!' }}</p>
        <UiButton variant="ghost" size="sm" @click="state = 'idle'">Send another message</UiButton>
      </div>
      <form v-else class="space-y-4" @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <UiInput v-model="form.name" label="Name" required autocomplete="name" :maxlength="100" />
          <UiInput v-model="form.email" label="Email" type="email" required autocomplete="email" :maxlength="200" />
        </div>
        <UiInput v-model="form.subject" label="Subject" :maxlength="150" />
        <UiInput v-model="form.message" label="Message" textarea :rows="5" required :maxlength="2000" hint="At least 10 characters" />
        <!-- Honeypot: hidden from people, bots fill it -->
        <input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" class="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden="true" />
        <p v-if="error" class="text-sm whitespace-pre-line text-danger">{{ error }}</p>
        <UiButton type="submit" block :loading="state === 'sending'" icon="lucide:send" icon-position="right">Send message</UiButton>
      </form>
    </Transition>
  </div>
</template>
