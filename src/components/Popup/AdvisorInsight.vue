<template>
  <div>
    <h3 class="text-sm font-bold mb-xs">{{ insight.levelText }}</h3>
    <p class="text-sm text-text-secondary mb-sm">{{ insight.description }}</p>
    <div class="flex gap-md text-sm">
      <a v-if="insight.link" href="#" class="text-primary" @click.prevent="openLink(insight.link)">
        {{ i18n.learn_more }}
      </a>
      <a href="#" class="text-primary" @click.prevent="dismiss(insight)">{{ i18n.dismiss }}</a>
    </div>
  </div>
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useAdvisorStore } from "../../stores/advisor";
import { useI18nStore } from "../../stores/i18n";
import type { AdvisorInsight } from "../../models/advisor";

const props = defineProps<{
  insight: AdvisorInsight;
}>();

const advisorStore = useAdvisorStore();
const { messages: i18n } = storeToRefs(useI18nStore());

function dismiss(insight: AdvisorInsight) {
  advisorStore.dismissInsight(insight.id);
}

function openLink(url: string) {
  window.open(url, "_blank");
}
</script>
