<template>
  <div class="theme-normal p-lg max-w-[400px] mx-auto">
    <h2 class="text-lg font-bold mb-md">{{ i18n.delete_all }}</h2>
    <p class="text-sm text-text-secondary mb-md">{{ i18n.delete_all_warning }}</p>
    <div class="flex items-center gap-sm mb-lg">
      <input type="checkbox" id="checkbox" v-model="deleteConfirm" />
      <label for="checkbox" class="text-sm">{{ i18n.confirm_delete_all }}</label>
    </div>
    <button class="btn" @click="deleteEverything()" :disabled="!deleteConfirm">
      {{ i18n.delete_all }}
    </button>
    <p v-show="deleteComplete" class="mt-md text-success text-sm">{{ i18n.updateSuccess }}</p>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { storeToRefs } from "pinia";
import { useI18nStore } from "../stores/i18n";

const { messages: i18n } = storeToRefs(useI18nStore());

const deleteConfirm = ref(false);
const deleteComplete = ref(false);

async function deleteEverything() {
  await chrome.storage.sync.clear();
  await chrome.storage.local.clear();
  localStorage.clear();
  chrome.runtime.sendMessage({ action: "lock" });
  deleteConfirm.value = false;
  deleteComplete.value = true;
}
</script>
