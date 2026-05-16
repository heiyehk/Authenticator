import { defineStore } from "pinia";
import { ref } from "vue";

export const useI18nStore = defineStore("i18n", () => {
  const messages = ref<Record<string, string>>({});

  async function loadMessages() {
    const response = await fetch(
      chrome.runtime.getURL("/_locales/en/messages.json")
    );
    const i18nMessage: I18nMessage = await response.json();
    const i18nData: Record<string, string> = {};
    for (const key of Object.keys(i18nMessage)) {
      i18nData[key] = chrome.i18n.getMessage(key);
    }
    messages.value = i18nData;
  }

  return { messages, loadMessages };
});
