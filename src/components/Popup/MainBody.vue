<template>
  <div
    id="codes"
    :class="{
      'content-scroll h-[442px] py-xs': true,
      'opacity-70': shouldFilter && filter,
    }"
  >
    <!-- Filter -->
    <div
      class="px-md py-sm bg-yellow-highlight text-sm cursor-pointer hover:bg-yellow-highlight-hover"
      v-show="shouldFilter && filter"
      @click="clearFilter()"
    >
      {{ i18n.show_all_entries }}
    </div>
    <!-- Search -->
    <div
      class="px-md py-sm relative"
      v-show="showSearch"
    >
      <label for="searchInput" class="sr-only">{{ i18n.search }}</label>
      <input
        id="searchInput"
        v-model="searchText"
        :placeholder="i18n.search"
        type="text"
        class="input-search w-full h-[30px] text-sm"
        tabindex="-1"
        aria-autocomplete="list"
      />
      <div class="absolute right-lg top-[50%] -translate-y-[50%] text-search-hint text-xs" v-if="searchText === ''">
        /
      </div>
    </div>
    <!-- Entries -->
    <draggable
      v-model="entries"
      item-key="hash"
      handle=".movehandle"
      :disabled="!styleStore.style.isEditing"
      @end="onDragEnd"
      @keydown.down="focusNextEntry()"
      @keydown.right="focusNextEntry()"
      @keydown.up="focusLastEntry()"
      @keydown.left="focusLastEntry()"
    >
      <template #item="{ element: entry }">
        <EntryComponent
          v-show="isEntryVisible(entry)"
          :entry="entry"
          :tabindex="getTabindex(entry)"
        />
      </template>
    </draggable>
    <div class="text-center py-xl text-text-secondary" v-if="entries.length === 0 && initComplete">
      <IconKey class="w-8 h-8 mx-auto mb-md fill-icon" aria-hidden="true" />
      <p class="text-sm">
        {{ i18n.no_entires }}
        <a href="#" class="text-primary" @click.prevent="openLink('https://otp.ee/quickstart')">
          {{ i18n.learn_more }}
        </a>
      </p>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from "vue";
import { storeToRefs } from "pinia";
import draggable from "vuedraggable";
import { useAccountsStore } from "../../stores/accounts";
import { useStyleStore } from "../../stores/style";
import { useI18nStore } from "../../stores/i18n";
import { EntryStorage } from "../../models/storage";
import EntryComponent from "./EntryComponent.vue";
import IconKey from "../../../svg/key-solid.svg";

const accountsStore = useAccountsStore();
const styleStore = useStyleStore();
const { messages: i18n } = storeToRefs(useI18nStore());

const { filter, showSearch, initComplete, sortedEntries } = storeToRefs(accountsStore);
const { shouldFilter, matchedEntries } = storeToRefs(accountsStore);

const searchText = ref("");

// Use sortedEntries (pinned first) as the draggable model
const entries = computed({
  get: () => accountsStore.entries,
  set: (val) => {
    // Update is handled by onDragEnd
  },
});

async function onDragEnd(evt: { oldIndex: number; newIndex: number }) {
  if (evt.oldIndex !== undefined && evt.newIndex !== undefined) {
    accountsStore.moveCode(evt.oldIndex, evt.newIndex);
    await EntryStorage.set(accountsStore.entries);
  }
}

function openLink(url: string) {
  window.open(url, "_blank");
}

function isMatchedEntry(entry: OTPEntryInterface) {
  return matchedEntries.value.includes(entry.hash);
}

function isSearchedEntry(entry: OTPEntryInterface) {
  if (searchText.value === "") return true;
  const search = searchText.value.toLowerCase();
  return (
    entry.issuer.toLowerCase().includes(search) ||
    entry.account.toLowerCase().includes(search)
  );
}

function clearFilter() {
  accountsStore.clearFilter();
}

function isEntryVisible(entry: OTPEntryInterface) {
  return (
    isSearchedEntry(entry) &&
    (entry.pinned || !shouldFilter.value || !filter.value || isMatchedEntry(entry))
  );
}

function getTabindex(entry: OTPEntryInterface) {
  const firstEntry = accountsStore.entries.find((e) => isEntryVisible(e));
  return entry === firstEntry ? 0 : -1;
}

function findNextEntryIndex(reverse: boolean) {
  if (document.activeElement?.getAttribute("data-x-role") !== "entry") return -1;

  const activeIndex = Array.prototype.indexOf.call(
    document.querySelectorAll("[data-x-role='entry']"),
    document.activeElement
  );
  if (activeIndex === -1) return -1;

  const _entries = reverse ? accountsStore.entries.slice().reverse() : accountsStore.entries;
  let nextIndex = _entries.findIndex(
    (entry, index) =>
      index > (reverse ? accountsStore.entries.length - 1 - activeIndex : activeIndex) &&
      isEntryVisible(entry)
  );

  if (nextIndex === -1) {
    nextIndex = _entries.findIndex((entry) => isEntryVisible(entry));
  }
  return nextIndex;
}

function focusNextEntry() {
  const nextIndex = findNextEntryIndex(false);
  document
    .querySelector<HTMLElement>(`[data-x-role='entry']:nth-child(${nextIndex + 1})`)
    ?.focus();
}

function focusLastEntry() {
  const lastIndex = accountsStore.entries.length - 1 - findNextEntryIndex(true);
  document
    .querySelector<HTMLElement>(`[data-x-role='entry']:nth-child(${lastIndex + 1})`)
    ?.focus();
}
</script>
