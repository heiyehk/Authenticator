<template>
  <div class="app-header">
    <span class="font-semibold tracking-wide" @dblclick="popOut()">{{ i18n.extName }}</span>
    <div v-show="!isPopup">
      <div
        class="icon-action absolute right-md top-[10px]"
        role="button"
        :aria-label="i18n.settings"
        :title="i18n.settings"
        tabindex="0"
        @click="showMenu()"
        @keydown.enter="showMenu()"
        v-show="!styleStore.style.isEditing"
      >
        <IconCog aria-hidden="true" />
      </div>
      <div
        class="icon-action absolute right-md top-[10px]"
        role="button"
        :aria-label="i18n.add_code"
        :title="i18n.add_code"
        tabindex="0"
        @click="showInfo('AddMethodPage')"
        @keydown.enter="showInfo('AddMethodPage')"
        v-show="styleStore.style.isEditing"
      >
        <IconPlus aria-hidden="true" />
      </div>
      <div
        class="icon-action absolute right-[45px] top-[10px]"
        role="button"
        :aria-label="i18n.lock"
        :title="i18n.lock"
        tabindex="0"
        @click="lock()"
        @keydown.enter="lock()"
        v-show="!styleStore.style.isEditing && !!defaultEncryption"
      >
        <IconLock aria-hidden="true" />
      </div>
      <div
        class="icon-base absolute top-[10px]"
        :style="{ left: !!defaultEncryption ? '70px' : '45px' }"
        v-show="(dropboxToken || driveToken || oneDriveToken) && !styleStore.style.isEditing"
        aria-hidden="true"
      >
        <IconSync aria-hidden="true" />
      </div>
      <div
        class="icon-action absolute left-md top-[10px]"
        role="button"
        :aria-label="i18n.add_qr"
        :title="i18n.add_qr"
        tabindex="0"
        v-show="!styleStore.style.isEditing"
        @click="beginCapture()"
        @keydown.enter="beginCapture()"
      >
        <IconScan aria-hidden="true" />
      </div>
      <div
        class="icon-action absolute left-[45px] top-[10px]"
        role="button"
        :aria-label="i18n.edit"
        :title="i18n.edit"
        tabindex="0"
        @click="editEntry()"
        @keydown.enter="editEntry()"
      >
        <IconPencil v-if="!styleStore.style.isEditing" aria-hidden="true" />
        <IconCheck v-else aria-hidden="true" />
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useBackupStore } from "../../stores/backup";
import { useMenuStore } from "../../stores/menu";
import { useStyleStore } from "../../stores/style";
import { useCurrentViewStore } from "../../stores/currentView";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";
import { getCurrentTab, okToInjectContentScript } from "../../utils";
import { isFirefox } from "../../browser";

import IconCog from "../../../svg/cog.svg";
import IconLock from "../../../svg/lock.svg";
import IconSync from "../../../svg/sync.svg";
import IconScan from "../../../svg/scan.svg";
import IconPencil from "../../../svg/pencil.svg";
import IconCheck from "../../../svg/check.svg";
import IconPlus from "../../../svg/plus.svg";

const accountsStore = useAccountsStore();
const backupStore = useBackupStore();
const menuStore = useMenuStore();
const styleStore = useStyleStore();
const currentViewStore = useCurrentViewStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { defaultEncryption } = storeToRefs(accountsStore);
const { dropboxToken, driveToken, oneDriveToken } = storeToRefs(backupStore);
const { enforcePassword } = storeToRefs(menuStore);

const isPopup = computed(() => {
  const params = new URLSearchParams(document.location.search.substring(1));
  return params.get("popup");
});

function popOut() {
  const windowType = isFirefox ? "detached_panel" : "panel";
  chrome.windows.create({
    url: chrome.runtime.getURL("view/popup.html?popup=true"),
    type: windowType as chrome.windows.createTypeEnum,
    height: window.innerHeight,
    width: window.innerWidth,
  });
  window.close();
}

function showMenu() {
  styleStore.showMenu();
}

function showInfo(page: string) {
  if (page === "AddMethodPage") {
    if (enforcePassword.value && !defaultEncryption.value) {
      page = "SetPasswordPage";
    }
  }
  styleStore.showInfo();
  currentViewStore.changeView(page);
}

function editEntry() {
  styleStore.toggleEdit();
  accountsStore.filter = false;
}

function lock() {
  chrome.runtime.sendMessage({ action: "lock" }, window.close);
}

async function beginCapture() {
  if (enforcePassword.value && !defaultEncryption.value) {
    styleStore.showInfo();
    currentViewStore.changeView("SetPasswordPage");
    return;
  }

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

    if (tab.url?.startsWith("file:")) {
      if (await notificationStore.confirm(i18n.value.capture_local_file_failed)) {
        window.open("import.html?QrImport", "_blank");
        return;
      }
    }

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
