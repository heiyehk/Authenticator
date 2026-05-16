<template>
  <div>
    <div class="p-md text-warning text-sm" v-show="!isEncrypted || !defaultEncryption">
      {{ i18n.dropbox_risk }}
    </div>
    <div v-show="backupToken">
      <div class="mx-xl mt-md break-words text-sm">
        {{ i18n.account }} - {{ email }}
      </div>
    </div>
    <a-select-input
      v-show="!!defaultEncryption && backupToken"
      :label="i18n.encrypted"
      v-model="isEncrypted"
    >
      <option value="true">{{ i18n.yes }}</option>
      <option value="false">{{ i18n.no }}</option>
    </a-select-input>
    <a-button v-show="backupToken" @click="backupLogout()">{{ i18n.log_out }}</a-button>
    <a-button v-show="!backupToken" @click="getBackupToken()">{{ i18n.sign_in }}</a-button>
    <a-button v-show="!backupToken" @click="getBackupToken(true)">{{ i18n.sign_in_business }}</a-button>
    <div class="p-md text-sm" v-show="!backupToken">
      <a
        class="text-primary"
        @click.prevent="openLink('https://otp.ee/onedriveperms')"
        href="https://otp.ee/onedriveperms"
      >{{ i18n.onedrive_business_perms }}</a>
    </div>
    <a-button v-show="backupToken" @click="backupUpload()">{{ i18n.manual_dropbox }}</a-button>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useBackupStore } from "../../stores/backup";
import { useStyleStore } from "../../stores/style";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";
import { OneDrive } from "../../models/backup";
import { UserSettings } from "../../models/settings";

const service = "onedrive";

const accountsStore = useAccountsStore();
const backupStore = useBackupStore();
const styleStore = useStyleStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { defaultEncryption } = storeToRefs(accountsStore);
const { oneDriveToken: backupToken } = storeToRefs(backupStore);

const email = ref(i18n.value.loading || "Loading...");

const isEncrypted = computed({
  get() {
    if (UserSettings.items.oneDriveEncrypted === null) {
      backupStore.setEnc(service, true);
      UserSettings.items.oneDriveEncrypted = true;
      UserSettings.commitItems();
      return "true";
    }
    return String(backupStore.oneDriveEncrypted);
  },
  set(newValue: string) {
    UserSettings.items.oneDriveEncrypted = newValue === "true";
    UserSettings.commitItems();
    backupStore.setEnc(service, newValue === "true");
  },
});

function openLink(url: string) {
  window.open(url, "_blank");
}

function getBackupToken(business?: boolean) {
  UserSettings.items.oneDriveBusiness = Boolean(business);
  UserSettings.commitItems();
  chrome.runtime.sendMessage({ action: service });
}

async function backupLogout() {
  UserSettings.items.oneDriveToken = undefined;
  UserSettings.items.oneDriveRefreshToken = undefined;
  UserSettings.commitItems();
  backupStore.setToken(service, false);
  styleStore.hideInfo();
}

async function backupUpload() {
  const oneDrive = new OneDrive();
  const response = await oneDrive.upload(accountsStore.encryption);
  if (response === true) {
    notificationStore.alert(i18n.value.updateSuccess);
  } else if (UserSettings.items.oneDriveRevoked === true) {
    notificationStore.alert(chrome.i18n.getMessage("token_revoked", ["OneDrive"]));
    UserSettings.removeItem("oneDriveRevoked");
    backupStore.setToken(service, false);
  } else {
    notificationStore.alert(i18n.value.updateFailure);
  }
}

async function getUser() {
  const oneDrive = new OneDrive();
  return await oneDrive.getUser();
}

onMounted(async () => {
  await UserSettings.updateItems();
  if (backupToken.value) {
    email.value = await getUser();
  }
});
</script>
