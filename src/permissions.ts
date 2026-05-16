import { createApp } from "vue";
import { createPinia } from "pinia";

import "virtual:uno.css";
import "./styles/themes.css";

import PermissionsView from "./components/Permissions.vue";
import CommonComponents from "./components/common/index";
import { useI18nStore } from "./stores/i18n";
import { usePermissionsStore } from "./stores/permissions";

async function init() {
  const app = createApp(PermissionsView);
  const pinia = createPinia();
  app.use(pinia);

  // Register common components globally
  for (const component of CommonComponents) {
    app.component(component.name, component.component);
  }

  // Initialize i18n
  const i18nStore = useI18nStore();
  await i18nStore.loadMessages();

  // Initialize permissions store
  const permissionsStore = usePermissionsStore();
  await permissionsStore.init();

  app.mount("#permissions");

  // Set title
  try {
    document.title = i18nStore.messages.extName;
  } catch (e) {
    console.error(e);
  }
}

init();
