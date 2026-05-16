<template>
  <div class="theme-normal p-lg max-w-[600px] mx-auto">
    <h1 class="text-xl font-bold mb-lg">Permissions</h1>
    <div class="mb-md flex items-center gap-sm">
      <input type="checkbox" id="showRequiredPermission" v-model="showAllPermissions" />
      <label for="showRequiredPermission" class="text-sm">
        {{ i18n.permission_show_required_permissions }}
      </label>
    </div>
    <div v-for="permission in filteredPermissions" :key="permission.id" class="mb-lg border-b border-border pb-md">
      <h2 class="text-base font-semibold mb-xs">{{ permission.id }}</h2>
      <p class="text-sm text-text-secondary mb-sm">{{ permission.description }}</p>
      <p v-if="!permission.revocable" class="text-xs text-text-secondary italic">
        {{ i18n.permission_required }}
      </p>
      <button
        class="btn-small"
        :disabled="!permission.revocable"
        v-if="permission.revocable"
        @click="revoke(permission.id)"
      >
        {{ i18n.permission_revoke }}
      </button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from "vue";
import { storeToRefs } from "pinia";
import { usePermissionsStore } from "../stores/permissions";
import { useI18nStore } from "../stores/i18n";
import type { Permission } from "../models/permission";

const permissionsStore = usePermissionsStore();
const { permissions } = storeToRefs(permissionsStore);
const { messages: i18n } = storeToRefs(useI18nStore());

const showAllPermissions = ref(false);

const filteredPermissions = computed(() => {
  return permissions.value.filter((permission: Permission) => {
    return showAllPermissions.value || permission.revocable;
  });
});

function revoke(permissionId: string) {
  permissionsStore.revokePermission(permissionId);
}
</script>
