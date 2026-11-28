<script setup lang="ts">
/**
 * Edits any portal section's `content` JSON generically:
 * - `{ en }` texts → input · lists of `{ en }` → one per line · objects → nested fields
 * - lists of objects (e.g. stats) → each item, with add/remove.
 * Keys are shown as readable labels ("primaryButton" → "Primary button").
 */
type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

const model = defineModel<Record<string, Json>>({ required: true });
defineProps<{ depth?: number }>();

const isText = (v: Json): v is { en: string } => !!v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Record<string, Json>).en === 'string';
const isTextList = (v: Json): v is { en: string }[] => Array.isArray(v) && v.every(isText);
const isObjectList = (v: Json): v is Record<string, Json>[] => Array.isArray(v) && v.length > 0 && v.every((x) => !!x && typeof x === 'object' && !Array.isArray(x) && !isText(x));
const label = (key: string) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
const long = (key: string) => /description|body|text|message/i.test(key);

function setLines(key: string, text: string) {
  model.value[key] = text.split('\n').map((s) => s.trim()).filter(Boolean).map((en) => ({ en }));
}
function addItem(key: string) {
  const list = model.value[key] as Record<string, Json>[];
  const template = JSON.parse(JSON.stringify(list[0] ?? {}), (_k, v) => (typeof v === 'string' ? '' : v));
  list.push(template);
}
</script>

<template>
  <div class="space-y-4" :class="depth ? 'rounded-xl border border-border p-4' : ''">
    <template v-for="(value, key) in model" :key="key">
      <UiInput v-if="isText(value)" v-model="value.en" :label="label(String(key))" :textarea="long(String(key))" :rows="3" />
      <UiInput
        v-else-if="isTextList(value)"
        :model-value="value.map((v) => v.en).join('\n')"
        :label="`${label(String(key))} (one per line)`"
        textarea
        :rows="Math.max(3, value.length)"
        @update:model-value="setLines(String(key), String($event ?? ''))"
      />
      <UiField v-else-if="isObjectList(value)" :label="label(String(key))">
        <div class="space-y-3">
          <div v-for="(item, i) in value" :key="i" class="relative">
            <AdminContentFields v-model="value[i]!" :depth="(depth ?? 0) + 1" />
            <button type="button" class="absolute top-2 right-2 text-muted hover:text-danger" aria-label="Remove" @click="value.splice(i, 1)"><Icon name="lucide:x" class="size-4" /></button>
          </div>
          <UiButton size="sm" variant="ghost" icon="lucide:plus" @click="addItem(String(key))">Add</UiButton>
        </div>
      </UiField>
      <UiField v-else-if="value && typeof value === 'object' && !Array.isArray(value)" :label="label(String(key))">
        <AdminContentFields v-model="model[key] as Record<string, Json>" :depth="(depth ?? 0) + 1" />
      </UiField>
      <UiInput v-else-if="typeof value === 'string'" v-model="model[key] as string" :label="label(String(key))" />
      <UiInput v-else-if="typeof value === 'number'" v-model="model[key] as number" type="number" :label="label(String(key))" />
    </template>
  </div>
</template>
