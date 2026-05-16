<template>
  <div class="flex items-center gap-sm mx-md my-lg">
    <label :for="inputId" class="text-text-secondary whitespace-nowrap">{{ label }}</label>
    <input
      :id="inputId"
      class="cursor-pointer"
      type="checkbox"
      :checked="modelValue"
      :disabled="disabled"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
    />
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  label?: string;
  modelValue?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const inputId = computed(() => `toggle-${(props.label || '').replace(/\s+/g, '-').toLowerCase()}`);
</script>
