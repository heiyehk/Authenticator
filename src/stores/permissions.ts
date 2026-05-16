import { defineStore } from "pinia";
import { ref } from "vue";
import { Permission } from "../models/permission";
import { UserSettings } from "../models/settings";

const permissionsData: PermissionInterface[] = [
  {
    id: "activeTab",
    description: chrome.i18n.getMessage("permission_active_tab"),
    revocable: false,
  },
  {
    id: "storage",
    description: chrome.i18n.getMessage("permission_storage"),
    revocable: false,
  },
  {
    id: "identity",
    description: chrome.i18n.getMessage("permission_identity"),
    revocable: false,
  },
  {
    id: "alarms",
    description: chrome.i18n.getMessage("permission_alarms"),
    revocable: false,
  },
  {
    id: "scripting",
    description: chrome.i18n.getMessage("permission_scripting"),
    revocable: false,
  },
  {
    id: "clipboardWrite",
    description: chrome.i18n.getMessage("permission_clipboard_write"),
    revocable: true,
  },
  {
    id: "contextMenus",
    description: chrome.i18n.getMessage("permission_context_menus"),
    revocable: true,
  },
  {
    id: "https://www.google.com/*",
    description: chrome.i18n.getMessage("permission_sync_clock"),
    revocable: true,
  },
  {
    id: "https://*.dropboxapi.com/*",
    description: chrome.i18n.getMessage("permission_dropbox"),
    revocable: true,
    validation: [
      async () => {
        await UserSettings.updateItems();
        if (UserSettings.items.dropboxToken !== undefined) {
          return {
            valid: false,
            message: chrome.i18n.getMessage("permission_dropbox_cannot_revoke"),
          };
        }
        return { valid: true };
      },
    ],
  },
  {
    id: "https://www.googleapis.com/*",
    description: chrome.i18n.getMessage("permission_drive"),
    revocable: true,
    validation: [
      async () => {
        await UserSettings.updateItems();
        if (UserSettings.items.driveToken !== undefined) {
          return {
            valid: false,
            message: chrome.i18n.getMessage("permission_drive_cannot_revoke"),
          };
        }
        return { valid: true };
      },
    ],
  },
  {
    id: "https://accounts.google.com/*",
    description: chrome.i18n.getMessage("permission_drive"),
    revocable: true,
    validation: [
      async () => {
        await UserSettings.updateItems();
        if (UserSettings.items.driveToken !== undefined) {
          return {
            valid: false,
            message: chrome.i18n.getMessage("permission_drive_cannot_revoke"),
          };
        }
        return { valid: true };
      },
    ],
  },
  {
    id: "https://graph.microsoft.com/*",
    description: chrome.i18n.getMessage("permission_onedrive"),
    revocable: true,
    validation: [
      async () => {
        await UserSettings.updateItems();
        if (UserSettings.items.oneDriveToken !== undefined) {
          return {
            valid: false,
            message: chrome.i18n.getMessage(
              "permission_onedrive_cannot_revoke"
            ),
          };
        }
        return { valid: true };
      },
    ],
  },
  {
    id: "https://login.microsoftonline.com/*",
    description: chrome.i18n.getMessage("permission_onedrive"),
    revocable: true,
    validation: [
      async () => {
        await UserSettings.updateItems();
        if (UserSettings.items.oneDriveToken !== undefined) {
          return {
            valid: false,
            message: chrome.i18n.getMessage(
              "permission_onedrive_cannot_revoke"
            ),
          };
        }
        return { valid: true };
      },
    ],
  },
];

export const usePermissionsStore = defineStore("permissions", () => {
  const permissions = ref<Permission[]>([]);

  async function init() {
    permissions.value = await getPermissions();
  }

  async function revokePermission(permissionId: string) {
    const permissionObject = getPermissionById(permissionId);
    const validators = permissionObject.validation ?? [];
    const validationResults = (
      await Promise.all(validators.map(async (validator) => await validator()))
    ).filter((result) => !result.valid);

    if (validationResults.length > 0) {
      const messages = validationResults.map(
        (result) => "• " + (result.message || "")
      );
      alert(messages.join("\n"));
      return;
    }

    await doRevokePermission(permissionId);
    permissions.value = await getPermissions();
  }

  return { permissions, init, revokePermission };
});

async function getPermissions(): Promise<Permission[]> {
  const perms = await chrome.permissions.getAll();
  const permissionList: Permission[] = [];

  for (const permissionId of perms.permissions ?? []) {
    permissionList.push(getPermissionById(permissionId));
  }

  for (const permissionId of perms.origins ?? []) {
    permissionList.push(getPermissionById(permissionId));
  }

  permissionList.sort((a, b) => {
    return a.revocable !== b.revocable ? (a.revocable ? 1 : -1) : 0;
  });

  return permissionList;
}

function getPermissionById(permissionId: string): Permission {
  const permissionObject = permissionsData.find((p) => p.id === permissionId);

  if (permissionObject === undefined) {
    return new Permission({
      id: permissionId,
      description: chrome.i18n.getMessage("permission_unknown_permission"),
      revocable: true,
    });
  }

  return new Permission(permissionObject);
}

async function doRevokePermission(permissionId: string): Promise<void> {
  const perms = await chrome.permissions.getAll();

  for (const _permissionId of perms.permissions ?? []) {
    if (_permissionId === permissionId) {
      await chrome.permissions.remove({ permissions: [permissionId] });
      return;
    }
  }

  for (const _permissionId of perms.origins ?? []) {
    if (_permissionId === permissionId) {
      await chrome.permissions.remove({ origins: [permissionId] });
      return;
    }
  }

  // Timeout for remove permissions failed
  await new Promise((resolve) => setTimeout(resolve, 100));
}
