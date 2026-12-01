<script setup lang="ts">
/**
 * Text input / textarea / select with the shared field wrapper.
 * Text inputs take an optional leading `icon` and a `#trailing` slot (e.g. a show-password button).
 */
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
    /** Leading icon inside the input (text inputs only). */
    icon?: string;
  }>(),
  { type: 'text', rows: 4 },
);
const id = useId();
const slots = useSlots();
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
    <div v-else class="relative">
      <Icon v-if="icon" :name="icon" class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <input
        :id="id"
        v-model="value"
        :type="type"
        :placeholder="placeholder"
        :required="required"
        :autocomplete="autocomplete"
        :maxlength="maxlength"
        :inputmode="inputmode"
        :class="[base, icon && 'pl-10', slots.trailing && 'pr-11']"
      />
      <div v-if="slots.trailing" class="absolute inset-y-0 right-1.5 flex items-center"><slot name="trailing" /></div>
    </div>
  </UiField>
</template>
