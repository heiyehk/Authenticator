<template>
  <div
    v-cloak
    :class="[
      `theme-${theme}`,
      { 'outline-none': hideoutline },
    ]"
    class="popup-body"
    @mousedown="hideoutline = true"
    @keydown="hideoutline = false"
  >
    <MainHeader />
    <MainBody
      :class="{
        'animate-twinkling': style.timeout && !style.isEditing,
      }"
    />

    <Transition name="slide">
      <MenuPage
        class="menu-container bg-surface z-50"
        v-if="style.slidein || style.slideout"
      />
    </Transition>

    <Transition name="page-fade">
      <PageHandler
        v-if="style.fadein || style.show"
      />
    </Transition>

    <NotificationHandler />

    <!-- EPHERMAL MESSAGE -->
    <Transition
      enter-active-class="animate-[fadeshow_0.2s_ease-out_forwards]"
      leave-active-class="animate-[fadehide_0.2s_ease-out_forwards]"
    >
      <div
        v-if="style.notificationFadein"
        class="notification-toast bottom-[40px]"
      >
        {{ notification }}
      </div>
    </Transition>

    <!-- QR -->
    <Transition
      enter-active-class="animate-[fadeshow_0.2s_ease-out_forwards]"
      leave-active-class="animate-[fadehide_0.2s_ease-out_forwards]"
    >
      <div
        v-if="style.qrfadein"
        class="fixed inset-0 bg-contain bg-center bg-no-repeat z-[200] cursor-pointer"
        :style="{ 'background-image': qr }"
        @click="hideQr()"
      ></div>
    </Transition>

    <!-- CLIPBOARD -->
    <input type="text" id="codeClipboard" tabindex="-1" class="absolute -left-[9999px]" />
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { storeToRefs } from "pinia";
import { useStyleStore } from "../stores/style";
import { useMenuStore } from "../stores/menu";
import { useQrStore } from "../stores/qr";
import { useNotificationStore } from "../stores/notification";

import MainHeader from "./Popup/MainHeader.vue";
import MainBody from "./Popup/MainBody.vue";
import MenuPage from "./Popup/MenuPage.vue";
import PageHandler from "./Popup/PageHandler.vue";
import NotificationHandler from "./Popup/NotificationHandler.vue";

const styleStore = useStyleStore();
const { style } = storeToRefs(styleStore);
const { theme } = storeToRefs(useMenuStore());
const { qr } = storeToRefs(useQrStore());
const { notification } = storeToRefs(useNotificationStore());

const hideoutline = ref(true);

function hideQr() {
  styleStore.hideQr();
}
</script>
