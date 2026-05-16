<template>
  <div>
    <div class="mx-md my-md">
      <textarea
        spellcheck="false"
        v-model="importCode"
        class="w-full h-[120px] p-sm border border-border rounded-sm bg-surface text-text font-mono text-xs resize-none"
        placeholder="otpauth://totp/...
otpauth://totp/...
otpauth://hotp/...
..."
      ></textarea>
    </div>
    <div class="mx-md my-sm flex items-center gap-sm">
      <input type="checkbox" id="encryptedCode" v-model="importEncrypted" />
      <label for="encryptedCode" class="text-sm text-text-secondary">{{ i18n.encrypted }}</label>
    </div>
    <a-text-input
      :label="i18n.phrase"
      v-model="importPassphrase"
      type="password"
      v-show="importEncrypted"
    />
    <a-button @click="importBackupCode()">{{ i18n.import_backup_code }}</a-button>
  </div>
</template>
<script setup lang="ts">
import { ref, inject } from "vue";
import { storeToRefs } from "pinia";
import * as CryptoJS from "crypto-js";
import { decryptBackupData, getEntryDataFromOTPAuthPerLine } from "../../import";
import { EntryStorage } from "../../models/storage";
import { Encryption } from "../../models/encryption";
import { useI18nStore } from "../../stores/i18n";

const { messages: i18n } = storeToRefs(useI18nStore());
const encryption = inject<Encryption>("encryption");

const importCode = ref("");
const importEncrypted = ref(false);
const importPassphrase = ref("");

async function importBackupCode() {
  let exportData: any = {};
  let failedCount = 0;
  let succeededCount = 0;
  try {
    exportData = JSON.parse(importCode.value);
  } catch (error) {
    console.warn(error);
    const result = await getEntryDataFromOTPAuthPerLine(importCode.value);
    exportData = result.exportData;
    failedCount = result.failedCount;
    succeededCount = result.succeededCount;
  }

  let key: { enc: string; hash: string } | null = null;
  if (exportData.hasOwnProperty("key")) {
    if (exportData.key) key = exportData.key;
    delete exportData.key;
  }

  try {
    const passphrase: string | null =
      importEncrypted.value && importPassphrase.value
        ? importPassphrase.value
        : null;
    let decryptedbackupData: { [hash: string]: RawOTPStorage } = {};
    if (key && passphrase) {
      decryptedbackupData = await decryptBackupData(
        exportData,
        CryptoJS.AES.decrypt(key.enc, passphrase).toString()
      );
    } else {
      decryptedbackupData = await decryptBackupData(exportData, passphrase);
    }

    if (Object.keys(decryptedbackupData).length) {
      await EntryStorage.import(encryption as Encryption, decryptedbackupData);
      if (failedCount === 0) {
        alert(i18n.value.updateSuccess);
      } else if (succeededCount) {
        alert(i18n.value.import_backup_qr_partly_failed);
      } else {
        alert(i18n.value.updateFailure);
      }
      window.close();
    } else {
      alert(i18n.value.updateFailure);
    }
  } catch (error) {
    throw error;
  }
}
</script>
