<template>
  <a
    role="button"
    data-x-role="entry"
    :tabindex="tabindex"
    :aria-label="`${entry.issuer.split('::')[0]} - ${entry.account}. Click to copy code.`"
    :class="{
      'entry-card': true,
      'border-primary': entry.pinned,
      'pointer-events-none opacity-50': noCopy(entry.code),
    }"
    @click="copyCode(entry)"
    @keydown.enter="copyCode(entry)"
  >
    <div class="icon-action absolute top-sm right-sm" role="button" :aria-label="i18n.delete" @click.stop="removeEntry(entry)" tabindex="0" @keydown.enter.stop="removeEntry(entry)">
      <IconMinusCircle aria-hidden="true" />
    </div>
    <div
      class="absolute top-sm left-sm"
      v-if="entry.type !== OTPType.hotp && entry.type !== OTPType.hhex"
      v-show="sectorStart"
      aria-hidden="true"
    >
      <svg viewBox="0 0 16 16" class="w-4 h-4" aria-hidden="true">
        <circle
          cx="8"
          cy="8"
          r="4"
          fill="none"
          stroke="currentColor"
          stroke-width="8"
          stroke-dasharray="25.12"
          stroke-dashoffset="0"
          :class="[
            'animate-timer',
            (entry.period - (second % entry.period)) < 5 ? 'text-code-timeout' : 'text-primary'
          ]"
          :style="{
            animationDuration: entry.period + 's',
            animationDelay: (sectorOffset % entry.period) + 's',
          }"
        />
      </svg>
    </div>
    <div
      :class="['icon-action absolute top-sm left-sm', { 'opacity-50 pointer-events-none': styleStore.style.hotpDisabled }]"
      v-if="entry.type === OTPType.hotp || entry.type === OTPType.hhex"
      role="button"
      aria-label="Next code"
      tabindex="0"
      @click.stop="nextCode(entry)"
      @keydown.enter.stop="nextCode(entry)"
    >
      <IconRedo aria-hidden="true" />
    </div>
    <div class="entry-issuer font-medium">
      {{ entry.issuer.split("::")[0] + (theme === "compact" ? ` (${entry.account})` : "") }}
    </div>
    <div v-if="styleStore.style.isEditing" class="my-xs">
      <input
        :placeholder="i18n.issuer"
        type="text"
        class="input-base w-full"
        :value="entry.issuer"
        @change="updateIssuer($event, entry)"
      />
    </div>
    <div
      :class="{
        'entry-code': true,
        'entry-code-timeout': entry.period - (second % entry.period) < 5 && entry.type !== OTPType.hotp && entry.type !== OTPType.hhex,
      }"
      v-html="styleStore.style.isEditing ? showBulls(entry) : showCode(entry.code)"
    ></div>
    <div class="entry-issuer text-text-secondary">{{ entry.account }}</div>
    <div v-if="styleStore.style.isEditing" class="my-xs">
      <input
        :placeholder="i18n.accountName"
        type="text"
        class="input-base w-full"
        :value="entry.account"
        @change="updateAccount($event, entry)"
      />
    </div>
    <div
      class="icon-action absolute bottom-sm right-[60px]"
      v-if="shouldShowQrIcon(entry)"
      role="button"
      aria-label="Show QR code"
      tabindex="0"
      @click.stop="showQr(entry)"
      @keydown.enter.stop="showQr(entry)"
    >
      <IconQr aria-hidden="true" />
    </div>
    <div class="icon-action absolute bottom-sm right-[35px]" role="button" :aria-label="entry.pinned ? 'Unpin' : 'Pin'" tabindex="0" @click.stop="pin(entry)" @keydown.enter.stop="pin(entry)">
      <IconPin aria-hidden="true" />
    </div>
    <div class="icon-action absolute bottom-sm right-sm cursor-move movehandle" role="button" aria-label="Reorder" aria-roledescription="sortable">
      <IconBars aria-hidden="true" />
    </div>
  </a>
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import QRGen from "qrcode-generator";
import { OTPType, OTPAlgorithm, CodeState } from "../../models/otp";
import { EntryStorage } from "../../models/storage";
import { getCurrentTab, okToInjectContentScript } from "../../utils";
import { useAccountsStore } from "../../stores/accounts";
import { useStyleStore } from "../../stores/style";
import { useMenuStore } from "../../stores/menu";
import { useQrStore } from "../../stores/qr";
import { useCurrentViewStore } from "../../stores/currentView";
import { useNotificationStore } from "../../stores/notification";
import { useI18nStore } from "../../stores/i18n";

import IconMinusCircle from "../../../svg/minus-circle.svg";
import IconRedo from "../../../svg/redo.svg";
import IconQr from "../../../svg/qrcode.svg";
import IconBars from "../../../svg/bars.svg";
import IconPin from "../../../svg/pin.svg";

const props = defineProps<{
  entry: OTPEntryInterface;
  tabindex?: number;
}>();

const accountsStore = useAccountsStore();
const styleStore = useStyleStore();
const menuStore = useMenuStore();
const qrStore = useQrStore();
const currentViewStore = useCurrentViewStore();
const notificationStore = useNotificationStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { sectorStart, sectorOffset, second, encryption } = storeToRefs(accountsStore);
const { theme, exportDisabled } = storeToRefs(menuStore);

function noCopy(code: string) {
  return (
    code === CodeState.Encrypted ||
    code === CodeState.Invalid ||
    code.startsWith("&bull;")
  );
}

function shouldShowQrIcon(entry: OTPEntryInterface) {
  return (
    !exportDisabled.value &&
    entry.secret !== null &&
    entry.type !== OTPType.battle &&
    entry.type !== OTPType.steam
  );
}

function showCode(code: string) {
  if (code === CodeState.Encrypted) return i18n.value.encrypted;
  if (code === CodeState.Invalid) return i18n.value.invalid;
  return code;
}

function showBulls(entry: OTPEntryInterface) {
  if (entry.code === CodeState.Encrypted) return i18n.value.encrypted;
  if (entry.code === CodeState.Invalid) return i18n.value.invalid;
  if (entry.code.startsWith("&bull;")) return entry.code;
  return new Array(entry.digits).fill("&bull;").join("");
}

async function removeEntry(entry: OTPEntryInterface) {
  if (await notificationStore.confirm(i18n.value.confirm_delete)) {
    await entry.delete();
    await accountsStore.deleteCode(entry.hash);
  }
}

async function pin(entry: OTPEntryInterface) {
  accountsStore.pinEntry(entry);
  await EntryStorage.set(accountsStore.entries);
  const codesEl = document.getElementById("codes") as HTMLDivElement;
  if (codesEl) codesEl.scrollTop = 0;
}

function showQr(entry: OTPEntryInterface) {
  qrStore.setQr(getQrUrl(entry));
  styleStore.showQr();
}

async function nextCode(entry: OTPEntryInterface) {
  if (styleStore.style.hotpDisabled) return;
  styleStore.toggleHotpDisabled();
  await entry.next();
  setTimeout(() => {
    styleStore.toggleHotpDisabled();
  }, 3000);
}

function updateIssuer(event: Event, entry: OTPEntryInterface) {
  const target = event.target as HTMLInputElement;
  entry.issuer = target.value;
  entry.update(encryption.value.get(accountsStore.defaultEncryption));
}

function updateAccount(event: Event, entry: OTPEntryInterface) {
  const target = event.target as HTMLInputElement;
  entry.account = target.value;
  entry.update(encryption.value.get(accountsStore.defaultEncryption));
}

async function copyCode(entry: OTPEntryInterface) {
  if (
    styleStore.style.isEditing ||
    entry.code === CodeState.Invalid ||
    entry.code.startsWith("&bull;")
  ) {
    return;
  }

  if (entry.code === CodeState.Encrypted) {
    styleStore.showInfo(true);
    currentViewStore.changeView("EnterPasswordPage");
    return;
  }

  chrome.permissions.request(
    { permissions: ["clipboardWrite"] },
    async (granted) => {
      if (granted) {
        const codeClipboard = document.getElementById("codeClipboard") as HTMLInputElement;
        if (!codeClipboard) return;

        if (menuStore.useAutofill) {
          await insertContentScript();
          const tab = await getCurrentTab();
          if (tab && tab.id) {
            chrome.tabs.sendMessage(tab.id, {
              action: "pastecode",
              code: entry.code,
            });
          }
        }

        const lastActiveElement = document.activeElement as HTMLElement;
        codeClipboard.value = entry.code;
        codeClipboard.focus();
        codeClipboard.select();
        document.execCommand("Copy");
        lastActiveElement.focus();
        notificationStore.ephermalMessage(i18n.value.copied);
      }
    }
  );
}

function getQrUrl(entry: OTPEntryInterface) {
  const label = entry.issuer
    ? entry.issuer + ":" + entry.account
    : entry.account;
  const type =
    entry.type === OTPType.hex
      ? OTPType[OTPType.totp]
      : entry.type === OTPType.hhex
      ? OTPType[OTPType.hotp]
      : OTPType[entry.type];
  const otpauth =
    "otpauth://" + type + "/" + encodeURIComponent(label) +
    "?secret=" + entry.secret +
    (entry.issuer ? "&issuer=" + encodeURIComponent(entry.issuer.split("::")[0]) : "") +
    (entry.type === OTPType.hotp || entry.type === OTPType.hhex ? "&counter=" + entry.counter : "") +
    (entry.type === OTPType.totp && entry.period !== 30 ? "&period=" + entry.period : "") +
    (entry.digits !== 6 ? "&digits=" + entry.digits : "") +
    (entry.algorithm !== OTPAlgorithm.SHA1 ? "&algorithm=" + OTPAlgorithm[entry.algorithm] : "");
  const qr = QRGen(0, "L");
  qr.addData(otpauth);
  qr.make();
  return qr.createDataURL(5);
}

async function insertContentScript() {
  const tab = await getCurrentTab();
  if (okToInjectContentScript(tab)) {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id! },
      files: ["/dist/content.js"],
    });
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id! },
      files: ["/css/content.css"],
    });
  }
}
</script>
