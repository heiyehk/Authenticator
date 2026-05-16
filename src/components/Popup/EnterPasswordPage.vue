<template>
  <div @keydown.stop>
    <div class="p-md text-text-secondary text-sm">{{ i18n.passphrase_info }}</div>
    <a-text-input
      type="password"
      v-model="password"
      @enter="applyPassphrase()"
      :class="{ 'border-error': wrongPassword }"
      :autofocus="true"
    />
    <label class="block mx-md text-error text-sm" v-show="wrongPassword">
      {{ i18n.phrase_not_match }}
    </label>
    <a-button type="small" @click="applyPassphrase()">{{ i18n.ok }}</a-button>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useI18nStore } from "../../stores/i18n";

const accountsStore = useAccountsStore();
const { wrongPassword } = storeToRefs(accountsStore);
const { messages: i18n } = storeToRefs(useI18nStore());

const password = ref("");

async function applyPassphrase() {
  await accountsStore.applyPassphrase(password.value);
  const firstEntry = document.querySelector(".entry[tabindex='0']") as HTMLElement;
  firstEntry?.focus();
}
</script>
