<template>
  <div aria-live="polite" aria-atomic="true">
    <!-- MESSAGE -->
    <div class="modal-panel top-[200px] left-[10px] text-center z-[1000]" role="alertdialog" aria-modal="true" :aria-label="message.length ? message[0] : ''" v-show="message.length && messageIdle">
      <div class="mb-md">{{ message.length ? message[0] : "" }}</div>
      <a-button type="small" @click="closeAlert()">{{ i18n.ok }}</a-button>
    </div>

    <!-- CONFIRM -->
    <div class="modal-panel top-[200px] left-[10px] text-center z-[1000]" role="alertdialog" aria-modal="true" :aria-label="confirmMessage" v-show="confirmMessage !== ''">
      <div class="mb-md">{{ confirmMessage }}</div>
      <div class="flex justify-center gap-sm">
        <a-button type="small" @click="confirmOK()">{{ i18n.yes }}</a-button>
        <a-button type="small" @click="confirmCancel()">{{ i18n.no }}</a-button>
      </div>
    </div>

    <!-- OVERLAY -->
    <div
      class="fixed inset-0 bg-overlay-dark z-[999]"
      aria-hidden="true"
      v-show="(message.length && messageIdle) || confirmMessage !== ''"
    ></div>
  </div>
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";

const notificationStore = useNotificationStore();
const { message, messageIdle, confirmMessage } = storeToRefs(notificationStore);
const { messages: i18n } = storeToRefs(useI18nStore());

function closeAlert() {
  notificationStore.closeAlert();
}

function confirmOK() {
  const confirmEvent = new CustomEvent("confirm", { detail: true });
  window.dispatchEvent(confirmEvent);
}

function confirmCancel() {
  const confirmEvent = new CustomEvent("confirm", { detail: false });
  window.dispatchEvent(confirmEvent);
}
</script>
