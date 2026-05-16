import { createApp } from "vue";
import { createPinia } from "pinia";

import "virtual:uno.css";
import "./styles/themes.css";

import OptionsView from "./components/Options.vue";
import CommonComponents from "./components/common/index";
import { useI18nStore } from "./stores/i18n";

async function init() {
  const app = createApp(OptionsView);
  const pinia = createPinia();
  app.use(pinia);

  // Register common components globally
  for (const component of CommonComponents) {
    app.component(component.name, component.component);
  }

  // Initialize i18n
  const i18nStore = useI18nStore();
  await i18nStore.loadMessages();

  app.mount("#options");

  // Set title
  try {
    document.title = i18nStore.messages.extName;
  } catch (e) {
    console.error(e);
  }
}

init();
