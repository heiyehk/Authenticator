import { defineStore } from "pinia";
import { ref } from "vue";
import { UserSettings } from "../models/settings";

export const useBackupStore = defineStore("backup", () => {
  const dropboxEncrypted = ref(false);
  const driveEncrypted = ref(false);
  const oneDriveEncrypted = ref(false);
  const webdavEncrypted = ref(false);
  const dropboxToken = ref(false);
  const driveToken = ref(false);
  const oneDriveToken = ref(false);
  const webdavToken = ref(false);

  async function init() {
    await UserSettings.updateItems();
    dropboxEncrypted.value = UserSettings.items.dropboxEncrypted === true;
    driveEncrypted.value = UserSettings.items.driveEncrypted === true;
    oneDriveEncrypted.value = UserSettings.items.oneDriveEncrypted === true;
    webdavEncrypted.value = UserSettings.items.webdavEncrypted !== false;
    dropboxToken.value = Boolean(UserSettings.items.dropboxToken);
    driveToken.value = Boolean(UserSettings.items.driveToken);
    oneDriveToken.value = Boolean(UserSettings.items.oneDriveToken);
    webdavToken.value = Boolean(
      UserSettings.items.webdavServerUrl &&
      UserSettings.items.webdavUsername &&
      UserSettings.items.webdavPassword
    );
  }

  function setToken(service: string, value: boolean) {
    switch (service) {
      case "dropbox":
        dropboxToken.value = value;
        break;
      case "drive":
        driveToken.value = value;
        break;
      case "onedrive":
        oneDriveToken.value = value;
        break;
      case "webdav":
        webdavToken.value = value;
        break;
    }
  }

  function setEnc(service: string, value: boolean) {
    switch (service) {
      case "dropbox":
        dropboxEncrypted.value = value;
        break;
      case "drive":
        driveEncrypted.value = value;
        break;
      case "onedrive":
        oneDriveEncrypted.value = value;
        break;
      case "webdav":
        webdavEncrypted.value = value;
        break;
    }
  }

  return {
    dropboxEncrypted,
    driveEncrypted,
    oneDriveEncrypted,
    webdavEncrypted,
    dropboxToken,
    driveToken,
    oneDriveToken,
    webdavToken,
    init,
    setToken,
    setEnc,
  };
});
