<template>
  <div>
    <div class="p-md text-warning text-sm">{{ i18n.security_warning }}</div>
    <a-text-input
      :label="i18n.current_phrase"
      type="password"
      v-model="currentPhrase"
      v-show="!!defaultEncryption"
    />
    <a-text-input :label="i18n.phrase" type="password" v-model="phrase" />
    <a-text-input
      :label="i18n.confirm_phrase"
      type="password"
      v-model="confirm"
      @enter="changePassphrase()"
    />
    <div v-show="!enforcePassword">
      <a-button @click="changePassphrase()">{{ i18n.ok }}</a-button>
      <a-button @click="removePassphrase()">{{ i18n.remove }}</a-button>
    </div>
    <a-button type="small" v-show="enforcePassword" @click="changePassphrase()">
      {{ i18n.ok }}
    </a-button>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { storeToRefs } from "pinia";
import { useAccountsStore } from "../../stores/accounts";
import { useMenuStore } from "../../stores/menu";
import { useStyleStore } from "../../stores/style";
import { useCurrentViewStore } from "../../stores/currentView";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";
import { verifyPasswordUsingKeyID } from "../../models/password";

const accountsStore = useAccountsStore();
const menuStore = useMenuStore();
const styleStore = useStyleStore();
const currentViewStore = useCurrentViewStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { defaultEncryption } = storeToRefs(accountsStore);
const { enforcePassword, passwordPolicy, passwordPolicyHint } = storeToRefs(menuStore);

const phrase = ref("");
const currentPhrase = ref("");
const confirm = ref("");

async function removePassphrase() {
  currentViewStore.changeView("LoadingPage");

  if (defaultEncryption.value) {
    const isCorrectPassword = await verifyPasswordUsingKeyID(
      defaultEncryption.value,
      currentPhrase.value
    );
    if (!isCorrectPassword) {
      notificationStore.alert(i18n.value.phrase_not_match);
      currentViewStore.changeView("SetPasswordPage");
      return;
    }
  }

  await accountsStore.changePassphrase("");
  notificationStore.alert(i18n.value.updateSuccess);
  styleStore.hideInfo();
}

async function changePassphrase() {
  if (phrase.value === "") {
    return;
  }

  if (passwordPolicy.value) {
    try {
      const regex = new RegExp(passwordPolicy.value);
      if (!regex.test(phrase.value)) {
        const hint = passwordPolicyHint.value || i18n.value.password_policy_default_hint;
        notificationStore.alert(hint);
        return;
      }
    } catch {
      console.warn("Invalid password policy regex:", passwordPolicy.value);
    }
  }

  if (phrase.value !== confirm.value) {
    notificationStore.alert(i18n.value.phrase_not_match);
    return;
  }

  currentViewStore.changeView("LoadingPage");

  if (defaultEncryption.value) {
    const isCorrectPassword = await verifyPasswordUsingKeyID(
      defaultEncryption.value,
      currentPhrase.value
    );
    if (!isCorrectPassword) {
      notificationStore.alert(i18n.value.phrase_wrong);
      currentViewStore.changeView("SetPasswordPage");
      return;
    }
  }

  await accountsStore.changePassphrase(phrase.value);
  notificationStore.alert(i18n.value.updateSuccess);
  styleStore.hideInfo();
}
</script>
