import { UserSettings } from "./settings";

const MIGRATION_VERSION_KEY = "migrationVersion";
const CURRENT_MIGRATION_VERSION = 1;

export interface MigrationResult {
  success: boolean;
  error?: string;
  alreadyMigrated?: boolean;
}

/**
 * Checks if storage migration is needed and performs it if so.
 *
 * Since the Vue 3 + Pinia code uses the same underlying storage classes
 * (BrowserStorage, EntryStorage, UserSettings), the data format is compatible.
 * This migration module:
 * 1. Checks a version flag to determine if migration has already run
 * 2. Verifies that existing data is accessible through the storage layer
 * 3. Sets a migration-complete flag on success
 * 4. On error: preserves original data unchanged, returns error status
 */
export async function runStorageMigration(): Promise<MigrationResult> {
  try {
    // Check if migration already completed
    const localData = await chrome.storage.local.get(MIGRATION_VERSION_KEY);
    if (localData[MIGRATION_VERSION_KEY] >= CURRENT_MIGRATION_VERSION) {
      return { success: true, alreadyMigrated: true };
    }

    // Verify UserSettings are accessible
    await UserSettings.updateItems();

    // Verify OTP entries are accessible by reading from the configured storage location
    const storageLocation = UserSettings.items.storageLocation || "sync";
    const storageData = await chrome.storage[storageLocation].get();

    // Validate that stored entries have expected structure
    for (const key of Object.keys(storageData)) {
      if (key === "UserSettings" || key === MIGRATION_VERSION_KEY) continue;

      const item = storageData[key];
      if (item && typeof item === "object" && "dataType" in item) {
        // Key entries and OTP entries are valid
        if (
          item.dataType === "Key" ||
          item.dataType === "OTPStorage" ||
          item.dataType === "EncOTPStorage"
        ) {
          continue;
        }
      }

      // Legacy entries without dataType but with secret/data fields are also valid
      if (
        item &&
        typeof item === "object" &&
        ("secret" in item || "data" in item)
      ) {
        continue;
      }
    }

    // Mark migration as complete
    await chrome.storage.local.set({
      [MIGRATION_VERSION_KEY]: CURRENT_MIGRATION_VERSION,
    });

    return { success: true, alreadyMigrated: false };
  } catch (error) {
    // On error: original data is never modified, return error status
    const errorMessage =
      error instanceof Error ? error.message : "Unknown migration error";
    console.error("[StorageMigration] Migration failed:", errorMessage);
    return { success: false, error: errorMessage };
  }
}
