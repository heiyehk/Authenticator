<template>
  <div>
    <div class="app-header">
      <span class="font-semibold">{{ i18n.settings }}</span>
      <div class="icon-action absolute left-md top-[10px]" role="button" :aria-label="i18n.back || 'Back'" tabindex="0" @click="hideMenu()" @keydown.enter="hideMenu()">
        <IconArrowLeft aria-hidden="true" />
      </div>
    </div>
    <div class="overflow-y-auto h-[442px] p-md" role="menu" :aria-label="i18n.settings">
      <div class="menu-list mb-md">
        <p class="menu-item" role="menuitem" :title="i18n.advisor" tabindex="0" @click="showInfo('AdvisorPage')" @keydown.enter="showInfo('AdvisorPage')">
          <span class="icon-base" aria-hidden="true"><IconAdvisor /></span>{{ i18n.advisor }}
        </p>
        <a href="permissions.html" target="_blank" class="no-underline">
          <p class="menu-item" role="menuitem" :title="i18n.permissions" tabindex="0">
            <span class="icon-base" aria-hidden="true"><IconClipboardCheck /></span>{{ i18n.permissions }}
          </p>
        </a>
      </div>
      <div class="menu-list mb-md">
        <p class="menu-item" role="menuitem" :title="i18n.backup" tabindex="0" @click="showInfo('BackupPage')" @keydown.enter="showInfo('BackupPage')">
          <span class="icon-base" aria-hidden="true"><IconExchange /></span>{{ i18n.backup }}
        </p>
        <p class="menu-item" role="menuitem" :title="i18n.security" tabindex="0" @click="showInfo('SetPasswordPage')" @keydown.enter="showInfo('SetPasswordPage')">
          <span class="icon-base" aria-hidden="true"><IconLock /></span>{{ i18n.security }}
        </p>
        <p class="menu-item" role="menuitem" :title="i18n.sync_clock" tabindex="0" @click="syncClock()" @keydown.enter="syncClock()" v-if="isSupported">
          <span class="icon-base" aria-hidden="true"><IconSync /></span>{{ i18n.sync_clock }}
        </p>
        <p class="menu-item" role="menuitem" :title="i18n.resize_popup_page" tabindex="0" @click="showInfo('PreferencesPage')" @keydown.enter="showInfo('PreferencesPage')">
          <span class="icon-base" aria-hidden="true"><IconWrench /></span>{{ i18n.resize_popup_page }}
        </p>
      </div>
      <div class="menu-list mb-md">
        <p class="menu-item" role="menuitem" :title="i18n.feedback" tabindex="0" @click="openHelp()" @keydown.enter="openHelp()">
          <span class="icon-base" aria-hidden="true"><IconComments /></span>{{ i18n.feedback }}
        </p>
        <p class="menu-item" role="menuitem" :title="i18n.translate" tabindex="0" @click="openLink('https://otp.ee/translate')" @keydown.enter="openLink('https://otp.ee/translate')">
          <span class="icon-base" aria-hidden="true"><IconGlobe /></span>{{ i18n.translate }}
        </p>
        <p class="menu-item" role="menuitem" :title="i18n.source" tabindex="0" @click="openLink('https://otp.ee/sourcecode')" @keydown.enter="openLink('https://otp.ee/sourcecode')">
          <span class="icon-base" aria-hidden="true"><IconCode /></span>{{ i18n.source }}
        </p>
        <a href="licenses.html" target="_blank" class="no-underline">
          <p class="menu-item" role="menuitem" :title="i18n.about" tabindex="0">
            <span class="icon-base" aria-hidden="true"><IconInfo /></span>{{ i18n.about }}
          </p>
        </a>
      </div>
      <div class="text-center text-xs text-text-secondary mt-lg">Version {{ version }}</div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useMenuStore } from "../../stores/menu";
import { useStyleStore } from "../../stores/style";
import { useCurrentViewStore } from "../../stores/currentView";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";
import { isSafari } from "../../browser";
import { syncTimeWithGoogle } from "../../syncTime";
import { UserSettings } from "../../models/settings";

import IconArrowLeft from "../../../svg/arrow-left.svg";
import IconInfo from "../../../svg/info.svg";
import IconExchange from "../../../svg/exchange.svg";
import IconLock from "../../../svg/lock.svg";
import IconSync from "../../../svg/sync.svg";
import IconWrench from "../../../svg/wrench.svg";
import IconAdvisor from "../../../svg/lightbulb.svg";
import IconComments from "../../../svg/comments.svg";
import IconGlobe from "../../../svg/globe.svg";
import IconCode from "../../../svg/code.svg";
import IconClipboardCheck from "../../../svg/clipboard-check.svg";

const accountsStore = useAccountsStore();
const menuStore = useMenuStore();
const styleStore = useStyleStore();
const currentViewStore = useCurrentViewStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { version, feedbackURL } = storeToRefs(menuStore);
const isSupported = !isSafari;

function hideMenu() {
  styleStore.hideMenu();
}

function openHelp() {
  let url = "https://otp.ee/chromeissues";
  if (navigator.userAgent.indexOf("Firefox") !== -1) {
    url = "https://otp.ee/firefoxissues";
  } else if (navigator.userAgent.indexOf("Edg") !== -1) {
    url = "https://otp.ee/edgeissues";
  }
  if (typeof feedbackURL.value === "string" && feedbackURL.value) {
    url = feedbackURL.value;
  }
  chrome.tabs.create({ url });
}

function openLink(url: string) {
  window.open(url, "_blank");
}

function showInfo(tab: string) {
  if (accountsStore.currentlyEncrypted) {
    if (tab === "SetPasswordPage") {
      notificationStore.alert(i18n.value.phrase_incorrect);
      return;
    }
  }
  styleStore.showInfo();
  currentViewStore.changeView(tab);
}

function syncClock() {
  chrome.permissions.request(
    { origins: ["https://www.google.com/"] },
    async (granted) => {
      if (granted) {
        await UserSettings.updateItems();
        const message = await syncTimeWithGoogle();
        notificationStore.alert(i18n.value[message]);
      }
    }
  );
}
</script>
