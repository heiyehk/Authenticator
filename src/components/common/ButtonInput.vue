<template>
  <button :class="{ 'btn-small': type === 'small', btn: type !== 'small' }">
    <slot></slot>
  </button>
</template>
<script setup lang="ts">
defineProps<{
  type?: string;
}>();
</script>
