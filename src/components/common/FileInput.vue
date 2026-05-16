<template>
  <div class="mx-md my-lg">
    <label for="import_file" class="block mb-sm text-text">{{ label }}</label>
    <input
      id="import_file"
      type="file"
      :accept="accept"
      :multiple="multiple"
      @change="emit('change', $event)"
    />
  </div>
</template>
<script setup lang="ts">
defineProps<{
  label?: string;
  multiple?: boolean | string;
  accept?: string;
}>();

const emit = defineEmits<{
  change: [event: Event];
}>();
</script>
