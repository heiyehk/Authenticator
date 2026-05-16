<template>
  <div>
    <a-file-input
      accept="application/json, text/plain"
      v-if="!getFilePassphrase"
      @change="importFile($event, true)"
      :label="i18n.import_backup_file"
    />
    <div class="p-md" v-else>
      <p class="text-error text-sm mb-md">{{ i18n.passphrase_info }}</p>
      <a-text-input
        :label="i18n.phrase"
        type="password"
        @enter="readFilePassphrase = true"
        v-model="importFilePassphrase"
      />
      <a-button @click="readFilePassphrase = true">{{ i18n.ok }}</a-button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, inject } from "vue";
import * as CryptoJS from "crypto-js";
import { decryptBackupData, getEntryDataFromOTPAuthPerLine } from "../../import";
import { EntryStorage } from "../../models/storage";
import { Encryption } from "../../models/encryption";
import { useI18nStore } from "../../stores/i18n";
import { storeToRefs } from "pinia";

const { messages: i18n } = storeToRefs(useI18nStore());

const encryption = inject<Encryption>("encryption");

const getFilePassphrase = ref(false);
const readFilePassphrase = ref(false);
const importFilePassphrase = ref("");

function importFile(event: Event, closeWindow: boolean) {
  const target = event.target as HTMLInputElement;
  if (!target || !target.files) return;
  if (target.files[0]) {
    const reader = new FileReader();
    let decryptedFileData: { [hash: string]: RawOTPStorage } = {};
    reader.onload = async () => {
      let importData: any = {};
      let failedCount = 0;
      let succeededCount = 0;
      try {
        importData = JSON.parse(reader.result as string);
        succeededCount = Object.keys(importData).filter(
          (key) => ["key", "enc", "hash"].indexOf(key) === -1
        ).length;
      } catch (e) {
        console.warn(e);
        const result = await getEntryDataFromOTPAuthPerLine(reader.result as string);
        importData = result.exportData;
        failedCount = result.failedCount;
        succeededCount = result.succeededCount;
      }

      let key: { enc: string } | null = null;
      if (importData.hasOwnProperty("key")) {
        if (importData.key) key = importData.key;
        delete importData.key;
      } else if (importData.enc && importData.hash) {
        key = { enc: importData.enc };
        delete importData.hash;
        delete importData.enc;
      }

      for (const hash in importData) {
        const possibleEntry = importData[hash];
        if (possibleEntry.dataType === "Key") continue;
        if (possibleEntry.keyId || possibleEntry.encrypted) {
          try {
            const oldPassphrase = await getOldPassphrase();
            if (key) {
              decryptedFileData = await decryptBackupData(
                importData,
                CryptoJS.AES.decrypt(key.enc, oldPassphrase!).toString()
              );
            } else {
              decryptedFileData = await decryptBackupData(importData, oldPassphrase);
            }
            break;
          } catch {
            break;
          }
        } else {
          decryptedFileData[hash] = possibleEntry;
        }
      }

      if (Object.keys(decryptedFileData).length) {
        await EntryStorage.import(encryption as Encryption, decryptedFileData);
        if (failedCount === 0) {
          alert(i18n.value.updateSuccess);
        } else if (succeededCount) {
          alert(i18n.value.migration_partly_fail);
        } else {
          alert(i18n.value.migration_fail);
        }
        if (closeWindow) window.close();
      } else {
        alert(i18n.value.migration_fail);
        getFilePassphrase.value = false;
        importFilePassphrase.value = "";
      }
    };
    reader.readAsText(target.files[0], "utf8");
  } else {
    alert(i18n.value.migration_fail);
    if (closeWindow) window.close();
  }
}

async function getOldPassphrase(): Promise<string | null> {
  getFilePassphrase.value = true;
  while (true) {
    if (readFilePassphrase.value) {
      if (importFilePassphrase.value) {
        readFilePassphrase.value = false;
        break;
      } else {
        readFilePassphrase.value = false;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return importFilePassphrase.value;
}
</script>
