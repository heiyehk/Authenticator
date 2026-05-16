<template>
  <a
    :href="href"
    :download="download"
    :class="{ 'btn-small': type === 'small', btn: type !== 'small' }"
    target="_blank"
  >
    <slot></slot>
  </a>
</template>
<script setup lang="ts">
defineProps<{
  type?: string;
  href?: string;
  download?: string;
}>();
</script>
