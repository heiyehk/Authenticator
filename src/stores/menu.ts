import { defineStore } from "pinia";
import { ref } from "vue";
import { isSafari } from "../browser";
import { UserSettings } from "../models/settings";
import { ManagedStorage } from "../models/storage";

export const useMenuStore = defineStore("menu", () => {
  const version = ref("0.0.0");
  const zoom = ref(100);
  const useAutofill = ref(false);
  const smartFilter = ref(false);
  const enableContextMenu = ref(false);
  const theme = ref(isSafari ? "flat" : "normal");
  const autolock = ref(30);
  const backupDisabled = ref(false);
  const exportDisabled = ref(false);
  const enforcePassword = ref(false);
  const enforceAutolock = ref(false);
  const storageArea = ref<"sync" | "local" | undefined>(undefined);
  const feedbackURL = ref<string | undefined>(undefined);
  const passwordPolicy = ref<string | undefined>(undefined);
  const passwordPolicyHint = ref<string | undefined>(undefined);

  async function init() {
    await UserSettings.updateItems();

    version.value = chrome.runtime.getManifest()?.version || "0.0.0";
    zoom.value = Number(UserSettings.items.zoom) || 100;
    useAutofill.value = UserSettings.items.autofill === true;
    smartFilter.value = UserSettings.items.smartFilter === true;
    enableContextMenu.value = UserSettings.items.enableContextMenu === true;
    theme.value = UserSettings.items.theme || (isSafari ? "flat" : "normal");
    autolock.value = Number(UserSettings.items.autolock) || 30;
    backupDisabled.value = await ManagedStorage.get("disableBackup", false);
    exportDisabled.value = await ManagedStorage.get("disableExport", false);
    enforcePassword.value = await ManagedStorage.get("enforcePassword", false);
    enforceAutolock.value = await ManagedStorage.get("enforceAutolock", false);
    storageArea.value = await ManagedStorage.get<"sync" | "local">(
      "storageArea"
    );
    feedbackURL.value = await ManagedStorage.get<string>("feedbackURL");
    passwordPolicy.value = await ManagedStorage.get<string>("passwordPolicy");
    passwordPolicyHint.value = await ManagedStorage.get<string>(
      "passwordPolicyHint"
    );

    resize(zoom.value);
  }

  function setZoom(value: number) {
    zoom.value = value;
    UserSettings.items.zoom = value;
    UserSettings.commitItems();
    resize(value);
  }

  function setAutofill(value: boolean) {
    useAutofill.value = value;
    UserSettings.items.autofill = value;
    UserSettings.commitItems();
  }

  function setSmartFilter(value: boolean) {
    smartFilter.value = value;
    UserSettings.items.smartFilter = value;
    UserSettings.commitItems();
  }

  function setEnableContextMenu(value: boolean) {
    enableContextMenu.value = value;
    UserSettings.items.enableContextMenu = value;
    UserSettings.commitItems();
  }

  function setTheme(value: string) {
    theme.value = value;
    UserSettings.items.theme = value;
    UserSettings.commitItems();
  }

  function setAutolock(value: number) {
    autolock.value = value;
    UserSettings.items.autolock = value;
    UserSettings.commitItems();
  }

  return {
    version,
    zoom,
    useAutofill,
    smartFilter,
    enableContextMenu,
    theme,
    autolock,
    backupDisabled,
    exportDisabled,
    enforcePassword,
    enforceAutolock,
    storageArea,
    feedbackURL,
    passwordPolicy,
    passwordPolicyHint,
    init,
    setZoom,
    setAutofill,
    setSmartFilter,
    setEnableContextMenu,
    setTheme,
    setAutolock,
  };
});

function resize(zoom: number) {
  if (zoom !== 100) {
    document.body.style.marginBottom = 480 * (zoom / 100 - 1) + "px";
    document.body.style.marginRight = 320 * (zoom / 100 - 1) + "px";
    document.body.style.transform = "scale(" + zoom / 100 + ")";
  }
}
