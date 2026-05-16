<template>
  <div class="p-md">
    <div v-if="ignoreList.length > 0" class="mb-md text-sm">
      <a href="#" class="text-primary" @click.prevent="clearIgnoreList">
        {{ i18n.show_all_insights }}
      </a>
    </div>
    <div v-if="insights.length === 0" class="text-text-secondary text-center py-lg">
      {{ i18n.no_insight_available }}
    </div>
    <AdvisorInsightComponent
      class="mb-md p-md border border-border rounded-sm"
      v-for="insight in insights"
      :key="insight.id"
      :insight="insight"
    />
  </div>
</template>
<script setup lang="ts">
import { onMounted } from "vue";
import { storeToRefs } from "pinia";
import { useAdvisorStore } from "../../stores/advisor";
import { useI18nStore } from "../../stores/i18n";
import AdvisorInsightComponent from "./AdvisorInsight.vue";

const advisorStore = useAdvisorStore();
const { insights, ignoreList } = storeToRefs(advisorStore);
const { messages: i18n } = storeToRefs(useI18nStore());

onMounted(() => {
  advisorStore.updateInsights();
});

function clearIgnoreList() {
  advisorStore.clearIgnoreList();
}
</script>
