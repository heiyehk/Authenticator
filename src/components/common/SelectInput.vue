<template>
  <div class="flex items-center gap-sm mx-md my-lg">
    <label :for="inputId" class="text-text-secondary whitespace-nowrap">{{ label }}</label>
    <select
      :id="inputId"
      class="border border-border rounded-sm px-sm py-xs bg-surface text-text"
      :value="modelValue"
      :disabled="disabled"
      @input="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
      @change="emit('change')"
    >
      <slot></slot>
    </select>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  label?: string;
  modelValue?: string | number | boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [];
}>();

const inputId = computed(() => `select-${(props.label || '').replace(/\s+/g, '-').toLowerCase()}`);
</script>
