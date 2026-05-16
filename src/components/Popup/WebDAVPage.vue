<template>
  <div>
    <div class="p-md text-warning text-sm" v-show="!isEncrypted || !defaultEncryption">
      {{ i18n.dropbox_risk }}
    </div>

    <!-- Credentials Form -->
    <div class="px-md pt-md">
      <label class="block text-sm text-text-secondary mb-xs">Server URL</label>
      <input
        v-model="serverUrl"
        type="url"
        placeholder="https://example.com/webdav"
        class="input-base w-full mb-sm"
      />
      <div v-if="urlError" class="text-warning text-xs mb-sm">{{ urlError }}</div>

      <label class="block text-sm text-text-secondary mb-xs">Username</label>
      <input
        v-model="username"
        type="text"
        placeholder="Username"
        class="input-base w-full mb-sm"
      />

      <label class="block text-sm text-text-secondary mb-xs">Password</label>
      <input
        v-model="password"
        type="password"
        placeholder="Password"
        class="input-base w-full mb-sm"
      />
      <div v-if="credError" class="text-warning text-xs mb-sm">{{ credError }}</div>
    </div>

    <!-- Connection Status -->
    <div v-if="connectionStatus" class="px-md pb-sm">
      <div
        class="text-sm"
        :class="connectionSuccess ? 'text-primary' : 'text-warning'"
      >
        {{ connectionStatus }}
      </div>
    </div>

    <!-- Encryption Toggle -->
    <a-select-input
      v-show="!!defaultEncryption && backupToken"
      :label="i18n.encrypted"
      v-model="isEncrypted"
    >
      <option value="true">{{ i18n.yes }}</option>
      <option value="false">{{ i18n.no }}</option>
    </a-select-input>

    <!-- Actions -->
    <a-button @click="saveCredentials()">Save</a-button>
    <a-button @click="testConnection()">Test Connection</a-button>
    <a-button v-show="backupToken" @click="backupLogout()">{{ i18n.log_out }}</a-button>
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
import { WebDAV } from "../../models/backup/webdav";
import { UserSettings } from "../../models/settings";
import {
  validateWebDAVUrl,
  validateWebDAVCredentials,
} from "../../models/backup/webdavValidation";
import {
  saveWebDAVCredentials,
  clearWebDAVCredentials,
} from "../../models/backup/webdavCredentials";

const service = "webdav";

const accountsStore = useAccountsStore();
const backupStore = useBackupStore();
const styleStore = useStyleStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { defaultEncryption } = storeToRefs(accountsStore);
const { webdavToken: backupToken } = storeToRefs(backupStore);

const serverUrl = ref("");
const username = ref("");
const password = ref("");
const urlError = ref("");
const credError = ref("");
const connectionStatus = ref("");
const connectionSuccess = ref(false);

const isEncrypted = computed({
  get() {
    if (UserSettings.items.webdavEncrypted === undefined) {
      backupStore.setEnc(service, true);
      UserSettings.items.webdavEncrypted = true;
      UserSettings.commitItems();
      return "true";
    }
    return String(backupStore.webdavEncrypted);
  },
  set(newValue: string) {
    UserSettings.items.webdavEncrypted = newValue === "true";
    UserSettings.commitItems();
    backupStore.setEnc(service, newValue === "true");
  },
});

async function saveCredentials() {
  urlError.value = "";
  credError.value = "";

  const urlResult = validateWebDAVUrl(serverUrl.value);
  if (!urlResult.valid) {
    urlError.value = urlResult.error || "";
    return;
  }

  const credResult = validateWebDAVCredentials(username.value, password.value);
  if (!credResult.valid) {
    credError.value = credResult.error || "";
    return;
  }

  await saveWebDAVCredentials({
    serverUrl: serverUrl.value,
    username: username.value,
    password: password.value,
    encrypted: isEncrypted.value === "true",
  });

  backupStore.setToken(service, true);
  notificationStore.alert(i18n.value.updateSuccess);
}

async function testConnection() {
  urlError.value = "";
  credError.value = "";
  connectionStatus.value = "";

  const urlResult = validateWebDAVUrl(serverUrl.value);
  if (!urlResult.valid) {
    urlError.value = urlResult.error || "";
    return;
  }

  const credResult = validateWebDAVCredentials(username.value, password.value);
  if (!credResult.valid) {
    credError.value = credResult.error || "";
    return;
  }

  // Save temporarily so validateConnection can read them
  await saveWebDAVCredentials({
    serverUrl: serverUrl.value,
    username: username.value,
    password: password.value,
    encrypted: isEncrypted.value === "true",
  });

  const webdav = new WebDAV();
  const success = await webdav.validateConnection();

  if (success) {
    const user = await webdav.getUser();
    connectionStatus.value = `Connected as: ${user}`;
    connectionSuccess.value = true;
    backupStore.setToken(service, true);
  } else {
    connectionStatus.value = "Connection failed";
    connectionSuccess.value = false;
  }
}

async function backupLogout() {
  await clearWebDAVCredentials();
  backupStore.setToken(service, false);
  serverUrl.value = "";
  username.value = "";
  password.value = "";
  connectionStatus.value = "";
  styleStore.hideInfo();
}

async function backupUpload() {
  const webdav = new WebDAV();
  const response = await webdav.upload(accountsStore.encryption);
  if (response === true) {
    notificationStore.alert(i18n.value.updateSuccess);
  } else {
    notificationStore.alert(i18n.value.updateFailure);
  }
}

onMounted(async () => {
  await UserSettings.updateItems();
  serverUrl.value = UserSettings.items.webdavServerUrl || "";
  username.value = UserSettings.items.webdavUsername || "";
  password.value = UserSettings.items.webdavPassword || "";
});
</script>
