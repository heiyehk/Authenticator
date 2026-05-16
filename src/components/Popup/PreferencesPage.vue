<template>
  <div>
    <a-select-input :label="i18n.theme" v-model="theme">
      <option value="normal">{{ i18n.theme_light }}</option>
      <option value="dark">{{ i18n.theme_dark }}</option>
      <option value="simple">{{ i18n.theme_simple }}</option>
      <option value="compact">{{ i18n.theme_compact }}</option>
      <option value="accessibility">{{ i18n.theme_high_contrast }}</option>
      <option value="flat">{{ i18n.theme_flat }}</option>
    </a-select-input>
    <a-select-input :label="i18n.scale" v-model="zoom">
      <option value="125">125%</option>
      <option value="100">100%</option>
      <option value="90">90%</option>
      <option value="80">80%</option>
      <option value="67">67%</option>
      <option value="57">57%</option>
      <option value="50">50%</option>
      <option value="40">40%</option>
      <option value="33">33%</option>
      <option value="25">25%</option>
      <option value="20">20%</option>
    </a-select-input>
    <a-toggle-input :label="i18n.use_autofill" v-model="useAutofill" />
    <a-toggle-input
      :label="i18n.browser_sync"
      v-model="browserSync"
      :disabled="!!storageArea"
      @update:model-value="migrateStorage()"
    />
    <a-toggle-input :label="i18n.smart_filter" v-model="smartFilter" />
    <a-toggle-input
      :label="i18n.enable_context_menu"
      v-model="enableContextMenu"
      @update:model-value="requireContextMenuPermission()"
      v-if="isSupported"
    />
    <div class="flex items-center gap-sm mx-md my-lg" v-show="!!defaultEncryption">
      <label class="text-text-secondary whitespace-nowrap">{{ i18n.autolock }}</label>
      <input
        class="border border-border rounded-sm px-sm py-xs w-[70px] text-center bg-surface text-text"
        type="number"
        min="0"
        v-model="autolock"
        :disabled="Boolean(enforceAutolock)"
      />
      <span class="text-text-secondary">{{ i18n.minutes }}</span>
    </div>
    <a-button @click="popOut()">{{ i18n.popout }}</a-button>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useMenuStore } from "../../stores/menu";
import { useStyleStore } from "../../stores/style";
import { useCurrentViewStore } from "../../stores/currentView";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";
import { isFirefox, isSafari } from "../../browser";
import { UserSettings } from "../../models/settings";

const accountsStore = useAccountsStore();
const menuStore = useMenuStore();
const styleStore = useStyleStore();
const currentViewStore = useCurrentViewStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { defaultEncryption } = storeToRefs(accountsStore);
const { enforceAutolock, storageArea } = storeToRefs(menuStore);

const isSupported = !isFirefox && !isSafari;
const newStorageLocation = ref("");

const zoom = computed({
  get: () => String(menuStore.zoom),
  set: (v: string) => menuStore.setZoom(Number(v)),
});

const useAutofill = computed({
  get: () => menuStore.useAutofill,
  set: (v: boolean) => menuStore.setAutofill(v),
});

const smartFilter = computed({
  get: () => menuStore.smartFilter,
  set: (v: boolean) => {
    menuStore.setSmartFilter(v);
    notificationStore.alert(i18n.value.activate_auto_filter);
  },
});

const enableContextMenu = computed({
  get: () => menuStore.enableContextMenu,
  set: (v: boolean) => menuStore.setEnableContextMenu(v),
});

const theme = computed({
  get: () => menuStore.theme,
  set: (v: string) => menuStore.setTheme(v),
});

const autolock = computed({
  get: () => {
    if (menuStore.enforceAutolock) return String(menuStore.enforceAutolock);
    return String(menuStore.autolock);
  },
  set: (v: string) => {
    menuStore.setAutolock(Number(v));
    chrome.runtime.sendMessage({ action: "resetAutolock" });
  },
});

const browserSync = computed({
  get: () => newStorageLocation.value === "sync",
  set: (v: boolean) => {
    newStorageLocation.value = v ? "sync" : "local";
  },
});

onMounted(async () => {
  await UserSettings.updateItems();
  newStorageLocation.value =
    menuStore.storageArea || UserSettings.items.storageLocation || "local";
});

function popOut() {
  const windowType = isFirefox ? "detached_panel" : "panel";
  chrome.windows.create({
    url: chrome.runtime.getURL("view/popup.html?popup=true"),
    type: windowType as chrome.windows.createTypeEnum,
    height: window.innerHeight,
    width: window.innerWidth,
  });
}

async function migrateStorage() {
  currentViewStore.changeView("LoadingPage");
  try {
    const m = await accountsStore.migrateStorage(newStorageLocation.value);
    notificationStore.alert(i18n.value[m]);
  } catch (r) {
    notificationStore.alert(i18n.value.updateFailure + String(r));
  }
  currentViewStore.changeView("PreferencesPage");
}

function requireContextMenuPermission() {
  chrome.permissions.request(
    { permissions: ["contextMenus"] },
    (granted) => {
      if (!granted) {
        menuStore.setEnableContextMenu(false);
        return;
      }
      chrome.runtime.sendMessage({ action: "updateContextMenu" });
    }
  );
}
</script>
