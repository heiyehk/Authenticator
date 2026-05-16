<template>
  <div class="info-panel">
    <div
      class="icon-action absolute top-sm right-sm z-10"
      v-if="!(info === 'EnterPasswordPage' || info === 'LoadingPage')"
      @click="hideInfo()"
    >
      <IconXCircle />
    </div>
    <Transition name="page-fade" mode="out-in">
      <component :is="currentComponent" :key="info" />
    </Transition>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useCurrentViewStore } from "../../stores/currentView";
import { useStyleStore } from "../../stores/style";

import IconXCircle from "../../../svg/x-circle.svg";

import AddAccountPage from "./AddAccountPage.vue";
import AddMethodPage from "./AddMethodPage.vue";
import SetPasswordPage from "./SetPasswordPage.vue";
import EnterPasswordPage from "./EnterPasswordPage.vue";
import BackupPage from "./BackupPage.vue";
import DropboxPage from "./DropboxPage.vue";
import DrivePage from "./DrivePage.vue";
import OneDrivePage from "./OneDrivePage.vue";
import WebDAVPage from "./WebDAVPage.vue";
import PreferencesPage from "./PreferencesPage.vue";
import AdvisorPage from "./AdvisorPage.vue";
import LoadingPage from "./LoadingPage.vue";

const currentViewStore = useCurrentViewStore();
const styleStore = useStyleStore();
const { info } = storeToRefs(currentViewStore);

const componentMap: Record<string, any> = {
  AddAccountPage,
  AddMethodPage,
  SetPasswordPage,
  EnterPasswordPage,
  BackupPage,
  DropboxPage,
  DrivePage,
  OneDrivePage,
  WebDAVPage,
  PreferencesPage,
  AdvisorPage,
  LoadingPage,
};

const currentComponent = computed(() => componentMap[info.value] || null);

function hideInfo() {
  styleStore.hideInfo();
}
</script>
