<template>
  <div class="mx-md my-lg">
    <label class="block mb-xs text-text-secondary text-sm">{{ label }}</label>
    <input
      ref="textInputRef"
      :type="type || 'text'"
      class="input-base"
      :value="modelValue"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @keyup.enter="emit('enter')"
    />
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from "vue";

const props = defineProps<{
  label?: string;
  modelValue?: string;
  type?: string;
  autofocus?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  enter: [];
}>();

const textInputRef = ref<HTMLInputElement | null>(null);

onMounted(() => {
  if (props.autofocus && textInputRef.value) {
    textInputRef.value.focus();
  }
});
</script>
