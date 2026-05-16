<template>
  <div class="p-lg text-text-secondary text-center">
    {{ i18n.loading }}
  </div>
</template>
<script setup lang="ts">
import { useI18nStore } from "../../stores/i18n";
import { storeToRefs } from "pinia";

const { messages: i18n } = storeToRefs(useI18nStore());
</script>
