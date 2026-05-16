<template>
  <div>
    <a-button @click="beginCapture()">{{ i18n.add_qr }}</a-button>
    <a-button @click="showInfo('AddAccountPage')">{{ i18n.add_secret }}</a-button>
    <a-button-link href="import.html?QrImport">{{ i18n.import_qr_images }}</a-button-link>
    <a-button-link href="import.html?TextImport">{{ i18n.import_otp_urls }}</a-button-link>
  </div>
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useStyleStore } from "../../stores/style";
import { useCurrentViewStore } from "../../stores/currentView";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";
import { getCurrentTab, okToInjectContentScript } from "../../utils";

const accountsStore = useAccountsStore();
const styleStore = useStyleStore();
const currentViewStore = useCurrentViewStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

function showInfo(page: string) {
  if (accountsStore.currentlyEncrypted) {
    notificationStore.alert(i18n.value.phrase_incorrect);
    return;
  }
  styleStore.showInfo();
  currentViewStore.changeView(page);
}

async function beginCapture() {
  if (accountsStore.currentlyEncrypted) {
    notificationStore.alert(i18n.value.phrase_incorrect);
    return;
  }

  const tab = await getCurrentTab();
  if (okToInjectContentScript(tab)) {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id! },
      files: ["/dist/content.js"],
    });
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id! },
      files: ["/css/content.css"],
    });

    chrome.runtime.sendMessage({ action: "updateContentTab", data: tab });
    chrome.tabs.sendMessage(tab.id!, { action: "capture" }, (result) => {
      if (result !== "beginCapture") {
        notificationStore.alert(i18n.value.capture_failed);
      } else {
        window.close();
      }
    });
  }
}
</script>
