<template>
  <div class="theme-normal p-lg max-w-[600px] mx-auto">
    <div v-if="!shouldShowPassphrase">
      <div class="flex gap-md mb-lg border-b border-border pb-md">
        <label class="flex items-center gap-xs cursor-pointer text-sm">
          <input type="radio" value="FileImport" v-model="importType" />
          {{ i18n.import_backup_file }}
        </label>
        <label class="flex items-center gap-xs cursor-pointer text-sm">
          <input type="radio" value="QrImport" v-model="importType" />
          {{ i18n.import_backup_qr }}
        </label>
        <label class="flex items-center gap-xs cursor-pointer text-sm">
          <input type="radio" value="TextImport" v-model="importType" />
          {{ i18n.import_backup_code }}
        </label>
      </div>
      <div>
        <p class="text-sm text-text-secondary mb-md">
          {{ i18n.otp_backup_inform }}
          <a href="https://otp.ee/otpbackup" target="_blank" class="text-primary">
            {{ i18n.otp_backup_learn }}
          </a>
        </p>
      </div>
      <component :is="currentComponent" />
    </div>
    <div v-if="shouldShowPassphrase" class="text-error p-md">
      {{ i18n.import_error_password }}
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted, inject } from "vue";
import { storeToRefs } from "pinia";
import { useI18nStore } from "../stores/i18n";
import FileImport from "./Import/FileImport.vue";
import QrImport from "./Import/QrImport.vue";
import TextImport from "./Import/TextImport.vue";

const { messages: i18n } = storeToRefs(useI18nStore());

const entries = inject<OTPEntryInterface[]>("entries", []);

const query = location.search ? location.search.substr(1) : "";
const importType = ref(
  ["FileImport", "QrImport", "TextImport"].includes(query) ? query : "FileImport"
);

const shouldShowPassphrase = ref(checkShouldShowPassphrase());

const componentMap: Record<string, any> = { FileImport, QrImport, TextImport };
const currentComponent = computed(() => componentMap[importType.value] || FileImport);

function checkShouldShowPassphrase() {
  for (const entry of entries) {
    if (!entry.secret) return true;
  }
  return false;
}

onMounted(() => {
  chrome.runtime.onMessage.addListener((event) => {
    if (event.action === "stopImport") {
      shouldShowPassphrase.value = true;
    }
    return true;
  });
});
</script>
