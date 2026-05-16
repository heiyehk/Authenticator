import { defineStore } from "pinia";
import { ref } from "vue";
import { EntryStorage } from "../models/storage";
import { InsightLevel, AdvisorInsight } from "../models/advisor";
import { StorageLocation, UserSettings } from "../models/settings";

const insightsData: AdvisorInsightInterface[] = [
  {
    id: "passwordNotSet",
    level: InsightLevel.danger,
    description: chrome.i18n.getMessage("advisor_insight_password_not_set"),
    validation: async () => {
      const hasEncryptedEntry = await EntryStorage.hasEncryptionKey();
      return !hasEncryptedEntry;
    },
  },
  {
    id: "autoLockNotSet",
    level: InsightLevel.warning,
    description: chrome.i18n.getMessage("advisor_insight_auto_lock_not_set"),
    validation: async () => {
      await UserSettings.updateItems();
      const hasEncryptedEntry = await EntryStorage.hasEncryptionKey();
      return hasEncryptedEntry && !Number(UserSettings.items.autolock);
    },
  },
  {
    id: "browserSyncNotEnabled",
    level: InsightLevel.info,
    description: chrome.i18n.getMessage(
      "advisor_insight_browser_sync_not_enabled"
    ),
    validation: async () => {
      await UserSettings.updateItems();
      const storageArea = UserSettings.items.storageLocation;
      return storageArea !== StorageLocation.Sync;
    },
  },
  {
    id: "autoFillNotEnabled",
    level: InsightLevel.info,
    description: chrome.i18n.getMessage(
      "advisor_insight_auto_fill_not_enabled"
    ),
    validation: async () => {
      await UserSettings.updateItems();
      return UserSettings.items.autofill !== true;
    },
  },
  {
    id: "smartFilterNotEnabled",
    level: InsightLevel.info,
    description: chrome.i18n.getMessage(
      "advisor_insight_smart_filter_not_enabled"
    ),
    validation: async () => {
      await UserSettings.updateItems();
      return UserSettings.items.smartFilter === false;
    },
  },
];

export const useAdvisorStore = defineStore("advisor", () => {
  const insights = ref<AdvisorInsight[]>([]);
  const ignoreList = ref<string[]>([]);

  async function init() {
    await UserSettings.updateItems();
    ignoreList.value = UserSettings.items.advisorIgnoreList || [];
    insights.value = await getInsights();
  }

  async function dismissInsight(insightId: string) {
    ignoreList.value.push(insightId);
    UserSettings.items.advisorIgnoreList = ignoreList.value;
    await UserSettings.commitItems();
    insights.value = await getInsights();
  }

  async function clearIgnoreList() {
    ignoreList.value = [];
    UserSettings.items.advisorIgnoreList = undefined;
    await UserSettings.commitItems();
    insights.value = await getInsights();
  }

  async function updateInsights() {
    await UserSettings.updateItems();
    insights.value = await getInsights();
    ignoreList.value =
      typeof UserSettings.items.advisorIgnoreList === "string"
        ? JSON.parse(UserSettings.items.advisorIgnoreList || "[]")
        : UserSettings.items.advisorIgnoreList || [];
  }

  return {
    insights,
    ignoreList,
    init,
    dismissInsight,
    clearIgnoreList,
    updateInsights,
  };
});

async function getInsights(): Promise<AdvisorInsight[]> {
  await UserSettings.updateItems();
  const advisorIgnoreList: string[] =
    typeof UserSettings.items.advisorIgnoreList === "string"
      ? JSON.parse(UserSettings.items.advisorIgnoreList || "[]")
      : UserSettings.items.advisorIgnoreList || [];

  const filteredInsightsData: AdvisorInsightInterface[] = [];

  for (const insightData of insightsData) {
    if (advisorIgnoreList.includes(insightData.id)) {
      continue;
    }

    const validation = await insightData.validation();
    if (validation) {
      filteredInsightsData.push(insightData);
    }
  }

  return filteredInsightsData.map(
    (insightData) => new AdvisorInsight(insightData)
  );
}
