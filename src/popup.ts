import { createApp } from "vue";
import { createPinia } from "pinia";

import "virtual:uno.css";
import "./styles/themes.css";

import Popup from "./components/Popup.vue";
import CommonComponents from "./components/common/index";

import { useAccountsStore } from "./stores/accounts";
import { useBackupStore } from "./stores/backup";
import { useMenuStore } from "./stores/menu";
import { useNotificationStore } from "./stores/notification";
import { useStyleStore } from "./stores/style";
import { useCurrentViewStore } from "./stores/currentView";
import { useI18nStore } from "./stores/i18n";
import { useAdvisorStore } from "./stores/advisor";
import { Dropbox, Drive, OneDrive } from "./models/backup";
import { syncTimeWithGoogle } from "./syncTime";
import { StorageLocation, UserSettings } from "./models/settings";
import { runStorageMigration } from "./models/storageMigration";

async function migrateLocalStorageToBrowserStorage() {
  if (localStorage.length > 0) {
    const location =
      (localStorage.storageLocation as StorageLocation) || StorageLocation.Sync;
    await UserSettings.convertFromLocalStorage(localStorage, location);
    localStorage.clear();
  }
}

async function init() {
  await migrateLocalStorageToBrowserStorage();

  // Run storage migration for Vue 2 → Vue 3 upgrade compatibility
  const migrationResult = await runStorageMigration();
  if (!migrationResult.success) {
    console.error(
      "[Popup] Storage migration failed:",
      migrationResult.error
    );
    // Continue initialization - stores will still attempt to read data.
    // The error notification will be shown after stores are initialized.
  }

  await UserSettings.updateItems();

  const app = createApp(Popup);
  const pinia = createPinia();
  app.use(pinia);

  // Register common components globally
  for (const component of CommonComponents) {
    app.component(component.name, component.component);
  }

  // Initialize stores
  const i18nStore = useI18nStore();
  await i18nStore.loadMessages();

  const accountsStore = useAccountsStore();
  const backupStore = useBackupStore();
  const menuStore = useMenuStore();
  const advisorStore = useAdvisorStore();
  const styleStore = useStyleStore();
  const notificationStore = useNotificationStore();
  const currentViewStore = useCurrentViewStore();

  await accountsStore.init();
  await backupStore.init();
  await menuStore.init();
  await advisorStore.init();

  // Show migration error notification if migration failed
  if (!migrationResult.success) {
    notificationStore.alert(
      migrationResult.error
        ? `Data migration failed: ${migrationResult.error}. Your data has been preserved.`
        : "Data migration failed. Your data has been preserved."
    );
  }

  // Mount
  const instance = app.mount("#authenticator");

  // Update time based entries' codes
  accountsStore.updateCodes();
  setInterval(() => {
    accountsStore.updateCodes();
  }, 1000);

  // Prompt for password if needed
  if (accountsStore.shouldShowPassphrase) {
    if (accountsStore.defaultEncryption) {
      const currentViewStore = useCurrentViewStore();
      currentViewStore.changeView("LoadingPage");
      await accountsStore.updateEntries();
    } else {
      styleStore.showInfo(true);
      const currentViewStore = useCurrentViewStore();
      currentViewStore.changeView("EnterPasswordPage");
    }
  } else {
    accountsStore.initComplete = true;
  }

  // Auto focus on first entry
  document.querySelector<HTMLAnchorElement>("a[data-x-role='entry'][tabindex='0']")?.focus();

  // Set document title
  try {
    document.title = i18nStore.messages.extName;
  } catch (e) {
    console.error(e);
  }

  // Warn if legacy password is set
  if (UserSettings.items.encodedPhrase) {
    notificationStore.alert(i18nStore.messages.local_passphrase_warning);
  }

  // Backup reminder / run backup
  const backupReminder = setInterval(() => {
    if (accountsStore.entries.length === 0) return;
    if (accountsStore.currentlyEncrypted) return;

    clearInterval(backupReminder);

    const clientTime = Math.floor(new Date().getTime() / 1000 / 3600 / 24);
    if (!UserSettings.items.lastRemindingBackupTime) {
      UserSettings.items.lastRemindingBackupTime = clientTime;
      UserSettings.commitItems();
    } else if (
      clientTime - Number(UserSettings.items.lastRemindingBackupTime) >= 30 ||
      clientTime - Number(UserSettings.items.lastRemindingBackupTime) < 0
    ) {
      runScheduledBackup(clientTime);
    }
  }, 5000);

  // Open search if '/' is pressed
  document.addEventListener("keyup", (e) => {
    if (e.key === "/") {
      if (styleStore.isMenuShown) return;
      accountsStore.filter = false;
      accountsStore.showSearch = true;
      const searchInput = document.getElementById("searchInput");
      if (searchInput) searchInput.focus();
    }
  }, false);

  // Show search box if more than 10 entries
  if (
    accountsStore.entries.length >= 10 &&
    !(accountsStore.shouldFilter && accountsStore.filter)
  ) {
    accountsStore.showSearch = true;
  }

  const query = new URLSearchParams(document.location.search.substring(1));
  // Resize window to proper size if popup
  if (query.get("popup")) {
    const zoom = Number(UserSettings.items.zoom) / 100 || 1;
    const correctHeight = 480 * zoom;
    const correctWidth = 320 * zoom;
    if (
      window.innerHeight !== correctHeight ||
      window.innerWidth !== correctWidth
    ) {
      const adjustedHeight = correctHeight + (window.outerHeight - window.innerHeight);
      const adjustedWidth = correctWidth + (window.outerWidth - window.innerWidth);
      chrome.windows.update(chrome.windows.WINDOW_ID_CURRENT, {
        height: adjustedHeight,
        width: adjustedWidth,
      });
    }
  }

  // Sync time with Google if permission granted
  chrome.permissions.contains(
    { origins: ["https://www.google.com/"] },
    (hasPermission) => {
      if (hasPermission) syncTimeWithGoogle();
    }
  );
}

init();

async function runScheduledBackup(clientTime: number) {
  const accountsStore = useAccountsStore();
  const backupStore = useBackupStore();
  const notificationStore = useNotificationStore();
  const i18nStore = useI18nStore();

  if (backupStore.dropboxToken) {
    chrome.permissions.contains(
      { origins: ["https://*.dropboxapi.com/*"] },
      async (hasPermission) => {
        if (hasPermission) {
          try {
            const dropbox = new Dropbox();
            const res = await dropbox.upload(
              accountsStore.encryption.get(accountsStore.defaultEncryption)
            );
            if (res) {
              UserSettings.items.lastRemindingBackupTime = clientTime;
              UserSettings.commitItems();
              return;
            } else if (UserSettings.items.dropboxRevoked === true) {
              notificationStore.alert(chrome.i18n.getMessage("token_revoked", ["Dropbox"]));
              UserSettings.items.dropboxRevoked = undefined;
              UserSettings.removeItem("dropboxRevoked");
            }
          } catch { /* ignore */ }
        }
        notificationStore.alert(i18nStore.messages.remind_backup);
        UserSettings.items.lastRemindingBackupTime = clientTime;
        UserSettings.commitItems();
      }
    );
  }

  if (backupStore.driveToken) {
    chrome.permissions.contains(
      {
        origins: [
          "https://www.googleapis.com/*",
          "https://accounts.google.com/o/oauth2/revoke",
        ],
      },
      async (hasPermission) => {
        if (hasPermission) {
          try {
            const drive = new Drive();
            const res = await drive.upload(
              accountsStore.encryption.get(accountsStore.defaultEncryption)
            );
            if (res) {
              UserSettings.items.lastRemindingBackupTime = clientTime;
              UserSettings.commitItems();
              return;
            } else if (UserSettings.items.driveRevoked === true) {
              notificationStore.alert(chrome.i18n.getMessage("token_revoked", ["Google Drive"]));
              UserSettings.items.driveRevoked = undefined;
              UserSettings.removeItem("driveRevoked");
            }
          } catch { /* ignore */ }
        }
        notificationStore.alert(i18nStore.messages.remind_backup);
        UserSettings.items.lastRemindingBackupTime = clientTime;
        UserSettings.commitItems();
      }
    );
  }

  if (backupStore.oneDriveToken) {
    chrome.permissions.contains(
      {
        origins: [
          "https://graph.microsoft.com/me/*",
          "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        ],
      },
      async (hasPermission) => {
        if (hasPermission) {
          try {
            const onedrive = new OneDrive();
            const res = await onedrive.upload(
              accountsStore.encryption.get(accountsStore.defaultEncryption)
            );
            if (res) {
              UserSettings.items.lastRemindingBackupTime = clientTime;
              UserSettings.commitItems();
              return;
            } else if (UserSettings.items.oneDriveRevoked === true) {
              notificationStore.alert(chrome.i18n.getMessage("token_revoked", ["OneDrive"]));
              UserSettings.items.oneDriveRevoked = undefined;
              UserSettings.removeItem("oneDriveRevoked");
            }
          } catch { /* ignore */ }
        }
        notificationStore.alert(i18nStore.messages.remind_backup);
        UserSettings.items.lastRemindingBackupTime = clientTime;
        UserSettings.commitItems();
      }
    );
  }

  if (!backupStore.driveToken && !backupStore.dropboxToken && !backupStore.oneDriveToken) {
    notificationStore.alert(i18nStore.messages.remind_backup);
    UserSettings.items.lastRemindingBackupTime = clientTime;
    UserSettings.commitItems();
  }
}
