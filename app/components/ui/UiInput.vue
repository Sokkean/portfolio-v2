<script setup lang="ts">
/** Text input / textarea / select with the shared field wrapper. */
const model = defineModel<string | number | null | undefined>();
const props = withDefaults(
  defineProps<{
    label?: string;
    hint?: string;
    error?: string;
    type?: string;
    placeholder?: string;
    required?: boolean;
    textarea?: boolean;
    rows?: number;
    options?: { value: string | number | null; label: string }[];
    autocomplete?: string;
    maxlength?: number;
    inputmode?: 'text' | 'numeric' | 'email' | 'url';
  }>(),
  { type: 'text', rows: 4 },
);
const id = useId();
const base =
  'w-full rounded-lg border border-border bg-surface/60 px-3.5 py-2.5 text-text placeholder:text-muted/70 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25';
const value = computed({
  get: () => model.value ?? '',
  set: (v) => (model.value = props.type === 'number' ? (v === '' ? null : Number(v)) : v),
});
</script>

<template>
  <UiField :label="label" :hint="hint" :error="error" :required="required" :for="id">
    <select v-if="options" :id="id" v-model="model" :required="required" :class="base">
      <option v-for="o in options" :key="String(o.value)" :value="o.value">{{ o.label }}</option>
    </select>
    <textarea
      v-else-if="textarea"
      :id="id"
      v-model="value"
      :rows="rows"
      :placeholder="placeholder"
      :required="required"
      :maxlength="maxlength"
      :class="[base, 'resize-y']"
    />
    <input
      v-else
      :id="id"
      v-model="value"
      :type="type"
      :placeholder="placeholder"
      :required="required"
      :autocomplete="autocomplete"
      :maxlength="maxlength"
      :inputmode="inputmode"
      :class="base"
    />
  </UiField>
</template>
