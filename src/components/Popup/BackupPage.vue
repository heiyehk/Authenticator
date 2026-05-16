<template>
  <div>
    <!-- File Backup -->
    <div v-show="!exportDisabled">
      <div class="p-md text-warning text-sm" v-if="!defaultEncryption">
        {{ i18n.export_info }}
      </div>
      <div class="p-md text-text-secondary text-sm">
        {{ i18n.backup_file_info }}
      </div>
      <div class="p-md text-warning text-sm" v-if="unsupportedAccounts">
        {{ i18n.otp_unsupported_warn }}
      </div>
      <div class="p-md text-warning text-sm" v-if="currentlyEncrypted">
        {{ i18n.phrase_incorrect_export }}
      </div>
      <a-button-link
        download="authenticator.txt"
        :href="exportOneLineOtpAuthFile"
        v-if="!unsupportedAccounts && isDataLinkSupported"
      >{{ i18n.download_backup }}</a-button-link>
      <button
        @click="downloadBackUpOneLineOtpAuthFile()"
        v-if="!unsupportedAccounts && !isDataLinkSupported"
        class="btn"
      >{{ i18n.download_backup }}</button>
      <a-button-link
        download="authenticator.json"
        :href="exportFile"
        v-if="unsupportedAccounts && isDataLinkSupported"
      >{{ i18n.download_backup }}</a-button-link>
      <button
        @click="downloadBackUpExportFile()"
        v-if="unsupportedAccounts && !isDataLinkSupported"
        class="btn"
      >{{ i18n.download_backup }}</button>
      <a-button-link
        download="authenticator.json"
        :href="exportEncryptedFile"
        v-if="!!defaultEncryption && isDataLinkSupported"
      >{{ i18n.download_enc_backup }}</a-button-link>
      <button
        @click="downloadBackUpExportEncryptedFile()"
        v-if="!!defaultEncryption && !isDataLinkSupported"
        class="btn"
      >{{ i18n.download_enc_backup }}</button>
    </div>
    <a-button-link href="import.html">{{ i18n.import_backup }}</a-button-link>
    <br />
    <!-- 3rd Party Backup Services -->
    <div v-show="!backupDisabled && isBackupServiceSupported">
      <div class="p-md text-text-secondary text-sm">
        {{ i18n.storage_sync_info }}
      </div>
      <a-button @click="showInfo('DrivePage')">Google Drive</a-button>
      <a-button @click="showInfo('OneDrivePage')">OneDrive</a-button>
      <a-button @click="showInfo('DropboxPage')">Dropbox</a-button>
      <a-button @click="showInfo('WebDAVPage')">WebDAV</a-button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from "vue";
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useMenuStore } from "../../stores/menu";
import { useStyleStore } from "../../stores/style";
import { useCurrentViewStore } from "../../stores/currentView";
import { useI18nStore } from "../../stores/i18n";
import { isSafari } from "../../browser";

const accountsStore = useAccountsStore();
const menuStore = useMenuStore();
const styleStore = useStyleStore();
const currentViewStore = useCurrentViewStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { defaultEncryption, exportData, exportEncData, keys, currentlyEncrypted } = storeToRefs(accountsStore);
const { exportDisabled, backupDisabled } = storeToRefs(menuStore);

const isDataLinkSupported = !isSafari;
const isBackupServiceSupported = !isSafari;

const unsupportedAccounts = computed(() => hasUnsupportedAccounts(exportData.value));
const exportFile = computed(() => getBackupFile(exportData.value));
const exportEncryptedFile = computed(() => getBackupFile(exportEncData.value, keys.value));
const exportOneLineOtpAuthFile = computed(() => getOneLineOtpBackupFile(exportData.value));

function showInfo(tab: string) {
  if (tab === "DropboxPage") {
    chrome.permissions.request(
      { origins: ["https://*.dropboxapi.com/*"] },
      (granted) => {
        if (granted) {
          styleStore.showInfo();
          currentViewStore.changeView(tab);
        }
      }
    );
  } else if (tab === "DrivePage") {
    chrome.permissions.request(
      {
        origins: [
          "https://www.googleapis.com/*",
          "https://accounts.google.com/o/oauth2/revoke",
        ],
      },
      (granted) => {
        if (granted) {
          styleStore.showInfo();
          currentViewStore.changeView(tab);
        }
      }
    );
  } else if (tab === "OneDrivePage") {
    chrome.permissions.request(
      {
        origins: [
          "https://graph.microsoft.com/me/*",
          "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        ],
      },
      (granted) => {
        if (granted) {
          styleStore.showInfo();
          currentViewStore.changeView(tab);
        }
      }
    );
  } else if (tab === "WebDAVPage") {
    styleStore.showInfo();
    currentViewStore.changeView(tab);
  }
}

function downloadBackUpOneLineOtpAuthFile() {
  const t = getOneLineOtpBackupFile(exportData.value);
  window.open(t);
}

function downloadBackUpExportFile() {
  const t = getBackupFile(exportData.value);
  window.open(t);
}

function downloadBackUpExportEncryptedFile() {
  const t = getBackupFile(exportEncData.value, keys.value);
  window.open(t);
}

function hasUnsupportedAccounts(data: Record<string, any>) {
  for (const entry of Object.keys(data)) {
    if (data[entry].type === "battle" || data[entry].type === "steam") {
      return true;
    }
  }
  return false;
}

function getBackupFile(entryData: Record<string, any>, key?: any) {
  const data = { ...entryData };
  if (key) {
    Object.assign(data, { key });
  }
  let json = JSON.stringify(data, null, 2);
  json = json.replace(/\n/g, "\r\n");
  return downloadFileUrlBuilder(json);
}

function getOneLineOtpBackupFile(entryData: Record<string, any>) {
  const otpAuthLines: string[] = [];
  for (const hash of Object.keys(entryData)) {
    const otpStorage = entryData[hash];
    const issuer = otpStorage.issuer ? removeUnsafeData(otpStorage.issuer) : "";
    const account = otpStorage.account ? removeUnsafeData(otpStorage.account) : "";
    const label = issuer ? issuer + ":" + account : account;
    let type = "";
    if (otpStorage.type === "totp" || otpStorage.type === "hex") {
      type = "totp";
    } else if (otpStorage.type === "hotp" || otpStorage.type === "hhex") {
      type = "hotp";
    } else {
      continue;
    }

    const otpAuthLine =
      "otpauth://" + type + "/" + label +
      "?secret=" + otpStorage.secret +
      (issuer ? "&issuer=" + issuer : "") +
      (type === "hotp" ? "&counter=" + otpStorage.counter : "") +
      (type === "totp" && otpStorage.period ? "&period=" + otpStorage.period : "") +
      (otpStorage.digits ? "&digits=" + otpStorage.digits : "") +
      (otpStorage.algorithm ? "&algorithm=" + otpStorage.algorithm : "");

    otpAuthLines.push(otpAuthLine);
  }
  return downloadFileUrlBuilder(otpAuthLines.join("\r\n"));
}

function downloadFileUrlBuilder(content: string) {
  const blob = new Blob([content], { type: "application/octet-stream" });
  return URL.createObjectURL(blob);
}

function removeUnsafeData(data: string) {
  return encodeURIComponent(data.split("::")[0].replace(/:/g, ""));
}
</script>
