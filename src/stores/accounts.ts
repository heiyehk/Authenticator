import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { EntryStorage, BrowserStorage, isOldKey } from "../models/storage";
import { Encryption } from "../models/encryption";
import * as CryptoJS from "crypto-js";
import { OTPType, DataType } from "../models/otp";
import { getSiteName, getMatchedEntriesHash } from "../utils";
import { isChromium } from "../browser";
import { StorageLocation, UserSettings } from "../models/settings";
import { useCurrentViewStore } from "./currentView";
import { useStyleStore } from "./style";

const LegacyEncryption = "LegacyEncryption";

export const useAccountsStore = defineStore("accounts", () => {
  // State
  const entries = ref<OTPEntryInterface[]>([]);
  const encryption = ref<Map<string, EncryptionInterface>>(new Map());
  const defaultEncryption = ref("");
  const shouldShowPassphrase = ref(false);
  const sectorStart = ref(false);
  const sectorOffset = ref(0);
  const second = ref(0);
  const filter = ref(true);
  const siteName = ref<(string | null)[]>([]);
  const showSearch = ref(false);
  const exportData = ref<Record<string, OTPStorage>>({});
  const exportEncData = ref<Record<string, OTPStorage>>({});
  const keys = ref<OldKey | Key[]>([]);
  const wrongPassword = ref(false);
  const initComplete = ref(false);

  // Getters
  const shouldFilter = computed(() => {
    return (
      UserSettings.items.smartFilter === true &&
      matchedEntries.value.length > 0
    );
  });

  const matchedEntries = computed(() => {
    const result = getMatchedEntriesHash(siteName.value, entries.value);
    return result || [];
  });

  const currentlyEncrypted = computed(() => {
    for (const entry of entries.value) {
      if (entry.secret === null) {
        return true;
      }
    }
    return false;
  });

  // Pinned-first sorting: all pinned entries before unpinned, preserving relative order
  const sortedEntries = computed(() => {
    const pinnedEntries = entries.value.filter((entry) => entry.pinned);
    const unpinnedEntries = entries.value.filter((entry) => !entry.pinned);
    return [...pinnedEntries, ...unpinnedEntries];
  });

  // Actions
  async function init() {
    const cachedKeyInfo = await getCachedKeyInfo();
    if (cachedKeyInfo.cachedKeyId) {
      encryption.value.set(
        cachedKeyInfo.cachedKeyId,
        new Encryption(
          cachedKeyInfo.cachedPassphrase,
          cachedKeyInfo.cachedKeyId
        )
      );
      defaultEncryption.value = cachedKeyInfo.cachedKeyId;
    }

    shouldShowPassphrase.value = await EntryStorage.hasEncryptionKey();

    if (!shouldShowPassphrase.value) {
      entries.value = await EntryStorage.get();
    }

    await UserSettings.updateItems();
    siteName.value = await getSiteName();
    exportData.value =
      (EntryStorage.getExport(entries.value) as Record<string, OTPStorage>) ||
      {};
    exportEncData.value =
      (EntryStorage.getExport(entries.value, true) as Record<
        string,
        OTPStorage
      >) || {};
    keys.value = await BrowserStorage.getKeys();
  }

  function updateCodes() {
    let sec = new Date().getSeconds();
    if (UserSettings.items.offset) {
      sec += Number(UserSettings.items.offset) + 60;
    }
    sec = sec % 60;
    second.value = sec;

    let isCurrentlyEncrypted = false;
    for (const entry of entries.value) {
      if (entry.secret === null) {
        isCurrentlyEncrypted = true;
      }
    }

    if (
      !sectorStart.value &&
      entries.value.length > 0 &&
      !isCurrentlyEncrypted
    ) {
      sectorStart.value = true;
      sectorOffset.value = -sec;
    }

    for (let i = 0; i < entries.value.length; i++) {
      if (
        entries.value[i].type !== OTPType.hotp &&
        entries.value[i].type !== OTPType.hhex
      ) {
        entries.value[i].generate();
      }
    }
  }

  function moveCode(from: number, to: number) {
    entries.value.splice(to, 0, entries.value.splice(from, 1)[0]);

    for (let i = 0; i < entries.value.length; i++) {
      if (entries.value[i].index !== i) {
        entries.value[i].index = i;
      }
    }
  }

  function pinEntry(entry: OTPEntryInterface) {
    entries.value[entry.index].pinned = !entry.pinned;
  }

  async function deleteCode(hash: string) {
    const index = entries.value.findIndex((entry) => entry.hash === hash);
    if (index > -1) {
      entries.value.splice(index, 1);
    }
    exportData.value =
      (EntryStorage.getExport(entries.value) as Record<string, OTPStorage>) ||
      {};
    exportEncData.value =
      (EntryStorage.getExport(entries.value, true) as Record<
        string,
        OTPStorage
      >) || {};
    keys.value = await BrowserStorage.getKeys();
  }

  async function addCode(entry: OTPEntryInterface) {
    entries.value.unshift(entry);
    exportData.value =
      (EntryStorage.getExport(entries.value) as Record<string, OTPStorage>) ||
      {};
    exportEncData.value =
      (EntryStorage.getExport(entries.value, true) as Record<
        string,
        OTPStorage
      >) || {};
    keys.value = await BrowserStorage.getKeys();
  }

  async function applyPassphrase(password: string) {
    if (!password) {
      return;
    }

    const currentViewStore = useCurrentViewStore();
    const styleStore = useStyleStore();

    currentViewStore.changeView("LoadingPage");

    let saltedHash = "";
    let migrationNeeded = false;
    const encKeys = await BrowserStorage.getKeys();

    if (isOldKey(encKeys)) {
      // --- handle v2 encryption
      const key = CryptoJS.AES.decrypt(encKeys.enc, password).toString();
      const isCorrectPassword = await new Promise(
        (resolve: (value: string) => void) => {
          const iframe = document.getElementById("argon-sandbox");
          const message = { action: "verify", value: key, hash: encKeys.hash };
          if (iframe) {
            window.addEventListener("message", (response) => {
              resolve(response.data.response);
            });
            // @ts-expect-error - bad typings
            iframe.contentWindow.postMessage(message, "*");
          }
        }
      );

      if (!isCorrectPassword) {
        wrongPassword.value = true;
        currentViewStore.changeView("EnterPasswordPage");
        return;
      }

      encryption.value.set(
        LegacyEncryption,
        new Encryption(key, LegacyEncryption)
      );
      migrationNeeded = true;
    } else if (encKeys.length === 0) {
      // --- handle v1 encryption
      encryption.value.set(
        LegacyEncryption,
        new Encryption(password, LegacyEncryption)
      );
      await updateEntries();

      if (currentlyEncrypted.value) {
        wrongPassword.value = true;
        currentViewStore.changeView("EnterPasswordPage");
        return;
      }
      migrationNeeded = true;
    } else {
      // --- handle v3 encryption
      for (const key of encKeys) {
        const rawHash = await new Promise(
          (resolve: (value: string) => void) => {
            const iframe = document.getElementById("argon-sandbox");
            const message = {
              action: "hash",
              value: password,
              salt: key.salt,
            };
            if (iframe) {
              window.addEventListener("message", (response) => {
                resolve(response.data.response);
              });
              // @ts-expect-error bad typings
              iframe.contentWindow.postMessage(message, "*");
            }
          }
        );

        const possibleHash = rawHash.split("$")[5];
        if (!possibleHash) {
          throw new Error("argon2 did not return a hash!");
        }

        const isCorrectPassword = await new Promise(
          (resolve: (value: string) => void) => {
            const iframe = document.getElementById("argon-sandbox");
            const message = {
              action: "verify",
              value: possibleHash,
              hash: key.hash,
            };
            if (iframe) {
              window.addEventListener("message", (response) => {
                resolve(response.data.response);
              });
              // @ts-expect-error bad typings
              iframe.contentWindow.postMessage(message, "*");
            }
          }
        );

        if (isCorrectPassword) {
          encryption.value.set(key.id, new Encryption(possibleHash, key.id));
          defaultEncryption.value = key.id;
          saltedHash = possibleHash;
        }
      }

      await updateEntries();

      if (!saltedHash) {
        wrongPassword.value = true;
        currentViewStore.changeView("EnterPasswordPage");
        return;
      }
    }

    // Migrate from older encryption if needed
    if (migrationNeeded) {
      const rawSaltedHash = await genHash(password);
      const salt = window.atob(rawSaltedHash.split("$")[4]);
      saltedHash = rawSaltedHash.split("$")[5];
      const hashOfHash = await genHash(saltedHash);

      if (!saltedHash || !hashOfHash) {
        throw new Error("argon2 did not return a hash!");
      }

      const key: Key = {
        dataType: DataType.Key,
        id: crypto.randomUUID(),
        salt: salt,
        hash: hashOfHash,
        version: 3,
      };
      const newEncryption = new Encryption(saltedHash, key.id);
      encryption.value.set(key.id, newEncryption);
      defaultEncryption.value = key.id;

      const toRemove: string[] = [];
      for (const entry of entries.value) {
        if (!entry.secret) {
          continue;
        }
        await entry.changeEncryption(newEncryption);
        if (
          /[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}/i.test(
            entry.hash
          )
        ) {
          entry.genUUID();
          toRemove.push(entry.hash);
        }
      }

      await BrowserStorage.set({ [key.id]: key });
      await EntryStorage.set(entries.value);
      await BrowserStorage.remove(toRemove);
      await BrowserStorage.remove("key");
      await updateEntries();
    }

    if (!saltedHash) {
      throw new Error("Empty saltedHash! This should never happen.");
    }

    // Encrypt any unencrypted entries
    let needUpdateStorage = false;
    const defEnc = encryption.value.get(defaultEncryption.value);
    if (!defEnc) {
      throw new Error(
        "defaultEncryption is empty, this should never happen!"
      );
    }
    for (const entry of entries.value) {
      if (
        entry.encryption?.getEncryptionKeyId() !== defaultEncryption.value
      ) {
        await entry.changeEncryption(defEnc);
        needUpdateStorage = true;
      }
    }

    if (needUpdateStorage) {
      await EntryStorage.set(entries.value);
      await updateEntries();
    }

    if (!currentlyEncrypted.value) {
      chrome.runtime.sendMessage({
        action: "cachePassphrase",
        value: saltedHash,
        keyId: defEnc.getEncryptionKeyId(),
      });
    }

    styleStore.hideInfo(true);
  }

  async function changePassphrase(password: string) {
    if (password) {
      const rawSaltedHash = await genHash(password);
      const salt = window.atob(rawSaltedHash.split("$")[4]);
      const saltedHash = rawSaltedHash.split("$")[5];
      const hashOfHash = await genHash(saltedHash);

      if (!saltedHash || !hashOfHash) {
        throw new Error("argon2 did not return a hash!");
      }

      const removeKeys: string[] = [];
      const storedKeys = await BrowserStorage.getKeys();
      if (isOldKey(storedKeys)) {
        throw new Error(
          "OldKey still being used. This should never happen!"
        );
      }

      const key: Key = {
        dataType: DataType.Key,
        id: crypto.randomUUID(),
        salt: salt,
        hash: hashOfHash,
        version: 3,
      };

      const linkedKeys = new Map<string, undefined>();
      for (const entry of entries.value) {
        await entry.changeEncryption(new Encryption(saltedHash, key.id));
        if (
          /[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}/i.test(
            entry.hash
          )
        ) {
          removeKeys.push(entry.hash);
          entry.genUUID();
        }
        if (entry.encryption?.getEncryptionKeyId()) {
          linkedKeys.set(entry.encryption.getEncryptionKeyId(), undefined);
        }
      }

      await BrowserStorage.set({ [key.id]: key });
      await EntryStorage.set(entries.value);

      if (entries.value.length !== 0) {
        for (const storedKey of storedKeys) {
          if (!linkedKeys.has(storedKey.id)) {
            removeKeys.push(storedKey.id);
          }
        }
      }
      if (removeKeys.length) {
        await BrowserStorage.remove(removeKeys);
      }

      encryption.value.set(key.id, new Encryption(saltedHash, key.id));
      defaultEncryption.value = key.id;

      await updateEntries();

      if (isChromium) {
        await BrowserStorage.clearLogs();
      }

      chrome.runtime.sendMessage({
        action: "cachePassphrase",
        value: saltedHash,
        keyId: key.id,
      });
    } else {
      for (const entry of entries.value) {
        await entry.changeEncryption(new Encryption("", ""));
      }
      await EntryStorage.set(entries.value);

      await BrowserStorage.remove("key");
      const keyId = encryption.value
        .get(defaultEncryption.value)
        ?.getEncryptionKeyId();
      if (keyId) {
        await BrowserStorage.remove(keyId);
      }
      defaultEncryption.value = "";

      await updateEntries();

      chrome.runtime.sendMessage({ action: "lock" });
    }

    UserSettings.items.encodedPhrase = undefined;
    await UserSettings.removeItem("encodedPhrase");
  }

  async function updateEntries() {
    const newEntries = await EntryStorage.get();

    for (const entry of newEntries) {
      // LegacyEncryption indicates backwards compatibility logic
      if (entry.encSecret) {
        const legacyEnc = encryption.value.get(LegacyEncryption);
        if (legacyEnc) {
          entry.applyEncryption(legacyEnc);
        }
      } else if (entry.keyId) {
        const entryEnc = encryption.value.get(entry.keyId);
        if (entryEnc) {
          entry.applyEncryption(entryEnc);
        }
      }
    }

    entries.value = newEntries;
    updateCodes();
    exportData.value =
      (EntryStorage.getExport(entries.value) as Record<string, OTPStorage>) ||
      {};
    const encExportEntries =
      (EntryStorage.getExport(entries.value, true) as Record<
        string,
        OTPStorage
      >) || {};
    const currentKeys = await BrowserStorage.getKeys();
    if (!isOldKey(currentKeys)) {
      const keysObj = currentKeys.reduce(
        (prev: Record<string, Key | OTPStorage>, key) => {
          prev[key.id] = key;
          return prev;
        },
        {}
      );
      exportEncData.value = {
        ...encExportEntries,
        ...keysObj,
      } as Record<string, OTPStorage>;
    } else {
      exportEncData.value = encExportEntries;
    }
    keys.value = currentKeys;
    initComplete.value = true;
  }

  function clearFilter() {
    filter.value = false;
    if (entries.value.length >= 10) {
      showSearch.value = true;
    }
  }

  async function migrateStorage(newStorageLocation: string): Promise<string> {
    // sync => local
    if (
      UserSettings.items.storageLocation === StorageLocation.Sync &&
      newStorageLocation === StorageLocation.Local
    ) {
      const syncData = await chrome.storage.sync.get();
      await chrome.storage.local.set(syncData);
      const localData = await chrome.storage.local.get();

      if (
        Object.keys(syncData).every(
          (value) => Object.keys(localData).indexOf(value) >= 0
        )
      ) {
        UserSettings.items.storageLocation = StorageLocation.Local;
        await chrome.storage.sync.clear();
        await chrome.storage.local.set({
          UserSettings: UserSettings.items,
        });
        return "updateSuccess";
      } else {
        throw new Error("All data not transferred successfully.");
      }
    }
    // local => sync
    else if (
      UserSettings.items.storageLocation === StorageLocation.Local &&
      newStorageLocation === StorageLocation.Sync
    ) {
      const localData = await chrome.storage.local.get();
      if (localData?.UserSettings) {
        delete localData.UserSettings;
        await chrome.storage.sync.set(localData);
      }
      const syncData = await chrome.storage.sync.get();

      if (
        Object.keys(localData).every(
          (value) => Object.keys(syncData).indexOf(value) >= 0
        )
      ) {
        UserSettings.items.storageLocation = StorageLocation.Sync;
        await chrome.storage.local.clear();
        await UserSettings.commitItems();
        return "updateSuccess";
      } else {
        throw new Error("All data not transferred successfully.");
      }
    }

    return "updateSuccess";
  }

  return {
    // State
    entries,
    encryption,
    defaultEncryption,
    shouldShowPassphrase,
    sectorStart,
    sectorOffset,
    second,
    filter,
    siteName,
    showSearch,
    exportData,
    exportEncData,
    keys,
    wrongPassword,
    initComplete,
    // Getters
    shouldFilter,
    matchedEntries,
    currentlyEncrypted,
    sortedEntries,
    // Actions
    init,
    updateCodes,
    moveCode,
    pinEntry,
    deleteCode,
    addCode,
    applyPassphrase,
    changePassphrase,
    updateEntries,
    clearFilter,
    migrateStorage,
  };
});

async function getCachedKeyInfo() {
  const { cachedPassphrase, cachedKeyId } =
    await chrome.storage.session.get();
  return { cachedPassphrase, cachedKeyId };
}

async function genHash(value: string): Promise<string> {
  const randomValues = window.crypto.getRandomValues(new Uint16Array(8));
  let salt = "";
  for (const byte of randomValues) {
    salt += byte.toString(16);
  }

  return new Promise((resolve: (value: string) => void) => {
    const iframe = document.getElementById("argon-sandbox");
    const message = { action: "hash", value, salt };
    if (iframe) {
      window.addEventListener("message", (response) => {
        resolve(response.data.response);
      });
      // @ts-expect-error bad typings
      iframe.contentWindow.postMessage(message, "*");
    }
  });
}
