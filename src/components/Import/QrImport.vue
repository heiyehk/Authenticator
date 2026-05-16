<template>
  <div>
    <p class="mx-xl my-md text-sm text-text-secondary">
      {{ i18n.import_backup_qr_in_batches }}
    </p>
    <a-file-input
      accept="image/*"
      @change="importQr($event, true)"
      multiple="true"
      :label="i18n.import_backup_qr"
    />
  </div>
</template>
<script setup lang="ts">
import { inject } from "vue";
import { storeToRefs } from "pinia";
// @ts-expect-error - qrcode-reader has no type declarations
import QRCode from "qrcode-reader";
import jsQR from "jsqr";
import { getEntryDataFromOTPAuthPerLine } from "../../import";
import { EntryStorage } from "../../models/storage";
import { Encryption } from "../../models/encryption";
import { useI18nStore } from "../../stores/i18n";

const { messages: i18n } = storeToRefs(useI18nStore());
const encryption = inject<Encryption>("encryption");

async function importQr(event: Event, closeWindow: boolean) {
  const target = event.target as HTMLInputElement;
  if (!target || !target.files) return;
  if (target.files.length) {
    const otpUrlList: string[] = [];
    let hasFailedResults = false;
    for (let fileIndex = 0; fileIndex < target.files.length; fileIndex++) {
      const file = target.files[fileIndex];
      const otpUrl = await getOtpUrlFromQrFile(file);
      if (otpUrl !== null) {
        otpUrlList.push(otpUrl);
      } else {
        hasFailedResults = true;
      }
    }

    const result = await getEntryDataFromOTPAuthPerLine(otpUrlList.join("\n"));
    const decryptedFileData = result.exportData;
    const { failedCount, succeededCount } = result;

    if (Object.keys(decryptedFileData).length) {
      await EntryStorage.import(encryption as Encryption, decryptedFileData);
      if (hasFailedResults) {
        alert(i18n.value.import_backup_qr_partly_failed);
      } else if (failedCount && succeededCount) {
        alert(i18n.value.migration_partly_fail);
      } else if (succeededCount) {
        alert(i18n.value.updateSuccess);
      } else {
        alert(i18n.value.migration_fail);
      }
      if (closeWindow) window.close();
    } else {
      alert(i18n.value.errorqr);
      if (closeWindow) window.close();
    }
  } else {
    alert(i18n.value.updateFailure);
    if (closeWindow) window.close();
  }
}

async function getOtpUrlFromQrFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const imageUrl = reader.result as string;
      const qrReader = new QRCode();
      qrReader.callback = (
        error: string,
        text: { result: string; points: any[] }
      ) => {
        if (error) {
          console.error(error);
          const image = document.createElement("img");
          image.onload = () => {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d")!;
            canvas.width = image.width;
            canvas.height = image.height;
            ctx.drawImage(image, 0, 0);
            const qrImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const jsQrCode = jsQR(qrImageData.data, canvas.width, canvas.height);
            if (jsQrCode && jsQrCode.data) {
              if (
                jsQrCode.data.indexOf("otpauth://") !== 0 &&
                jsQrCode.data.indexOf("otpauth-migration://") !== 0
              ) {
                return resolve(null);
              }
              return resolve(jsQrCode.data);
            } else {
              return resolve(null);
            }
          };
          image.src = imageUrl;
        } else {
          if (
            text.result.indexOf("otpauth://") !== 0 &&
            text.result.indexOf("otpauth-migration://") !== 0
          ) {
            return resolve(null);
          }
          return resolve(text.result);
        }
      };
      qrReader.decode(imageUrl);
    };
    reader.readAsDataURL(file);
  });
}
</script>
