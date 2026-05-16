# Implementation Plan: Extension Modernization

## Overview

Comprehensive modernization of the Authenticator browser extension: migrating from Webpack to Vite, upgrading Vue 2 to Vue 3 with Composition API, replacing Sass with UnoCSS, modernizing the UI, adding WebDAV sync backup, and upgrading dependencies. Implementation proceeds in phases: build system first, then framework upgrade, styling, UI modernization, new features, and finally code optimization.

## Tasks

- [x] 1. Set up Vite build system and project structure
  - [x] 1.1 Create Vite configuration with multi-entry point support
    - Create `vite.config.ts` at project root with Rollup multi-input configuration
    - Configure entry points: argon, background, content, popup, import, options, qrdebug, permissions
    - Add platform-specific build targets (chrome, firefox, edge) with corresponding manifest copying
    - Configure output directory structure: dist/{platform}/dist/, css/, images/, _locales/, view/
    - Handle static assets (images, fonts, .wasm files) with correct public paths
    - _Requirements: 1.1, 1.2, 1.6, 1.7, 1.9_

  - [x] 1.2 Configure Vue 3 and UnoCSS Vite plugins
    - Install and configure `@vitejs/plugin-vue` for Vue 3 SFC compilation
    - Install and configure `unocss/vite` plugin
    - Configure TypeScript compilation via Vite (tsconfig adjustments)
    - Set up HMR for popup, options, and import pages in dev mode
    - _Requirements: 1.3, 1.4, 1.5, 3.3_

  - [x] 1.3 Create build scripts for all platforms
    - Create npm scripts: `dev:chrome`, `build:chrome`, `build:firefox`, `build:edge`, `build:prod`
    - Implement manifest file selection and copying per platform
    - Configure production minification settings
    - Verify output structure matches Manifest V3 requirements
    - _Requirements: 1.2, 1.7, 1.8_

  - [x] 1.4 Remove Webpack configuration and dependencies
    - Delete webpack config files (webpack.config.js, webpack.watch.js, webpack.prod.js, etc.)
    - Remove Webpack-related devDependencies from package.json (webpack, webpack-cli, webpack-merge, fork-ts-checker-webpack-plugin, base64-loader, ts-loader, url-loader, vue-loader, vue-svg-loader)
    - Update `scripts/build.sh` to use Vite commands
    - _Requirements: 6.2_

- [x] 2. Migrate to Vue 3 and Pinia state management
  - [x] 2.1 Install Vue 3 ecosystem and configure TypeScript
    - Replace `vue@^2.7.16` with `vue@^3.x`
    - Install `pinia` for state management
    - Remove `vuex`, `vue2-dragula`, `vue-template-compiler`
    - Update TypeScript config for Vue 3 (add `vue-tsc`, update `shims-vue.d.ts`)
    - Install `@vue/test-utils@^2.x` (Vue 3 compatible)
    - _Requirements: 2.1, 2.2, 6.2_

  - [x] 2.2 Create Pinia stores from Vuex modules
    - Create `src/stores/accounts.ts` (useAccountsStore) with state, getters, actions from Vuex Accounts module
    - Create `src/stores/backup.ts` (useBackupStore)
    - Create `src/stores/menu.ts` (useMenuStore)
    - Create `src/stores/style.ts` (useStyleStore)
    - Create `src/stores/notification.ts` (useNotificationStore)
    - Create `src/stores/qr.ts` (useQrStore)
    - Create `src/stores/currentView.ts` (useCurrentViewStore)
    - Create `src/stores/i18n.ts` (useI18nStore)
    - Create `src/stores/permissions.ts` (usePermissionsStore)
    - Create `src/stores/advisor.ts` (useAdvisorStore)
    - Implement pinned-first sorting in accounts store getter
    - Implement storage read/write compatibility with existing chrome.storage format
    - _Requirements: 2.3, 2.5, 2.6, 2.8_

  - [ ]* 2.3 Write property test for pinned entries sort invariant
    - **Property 1: Pinned entries sort invariant**
    - Use fast-check to generate arrays of OTP entries with random pinned states
    - Assert all pinned entries appear before unpinned entries in sorted output
    - Assert relative order within each group is preserved
    - **Validates: Requirements 2.3**

  - [ ]* 2.4 Write property test for entry reorder persistence
    - **Property 2: Entry reorder persistence round-trip**
    - Use fast-check to generate entry lists and random permutations
    - Apply moveCode action, read back from storage, assert order matches
    - **Validates: Requirements 2.5**

  - [x] 2.5 Migrate Vue 2 components to Vue 3 Composition API
    - Convert all components in `src/components/Popup/` to `<script setup>` with `defineProps`/`defineEmits`
    - Convert `src/components/common/` components to Vue 3
    - Convert `src/components/Import/` components to Vue 3
    - Convert top-level components (Popup.vue, Import.vue, Options.vue, Permissions.vue)
    - Replace `vue2-dragula` with Vue 3 compatible drag-and-drop (e.g., `vuedraggable@next` or `@vueuse/integrations`)
    - Wire all components to use Pinia stores instead of Vuex
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.6, 2.7_

  - [x] 2.6 Implement data migration for existing storage
    - Write migration logic to read existing chrome.storage data on first load after upgrade
    - Ensure UserSettings, OTP entries, and encryption keys are accessible through new Pinia stores
    - Implement error handling: preserve original data on migration failure, show error notification
    - _Requirements: 2.8, 6.7, 6.8_

  - [ ]* 2.7 Write property test for storage data migration
    - **Property 3: Storage data migration preserves all fields**
    - Use fast-check to generate valid old-format storage data
    - Run migration, assert all field values are preserved in new format
    - **Validates: Requirements 2.8, 6.7**

  - [ ]* 2.8 Write property test for failed migration safety
    - **Property 7: Failed migration preserves original data**
    - Use fast-check to generate storage states, inject errors during migration
    - Assert original storage data remains completely unchanged after failure
    - **Validates: Requirements 6.8**

- [x] 3. Checkpoint - Ensure Vue 3 migration compiles and tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Replace Sass with UnoCSS styling system
  - [x] 4.1 Create UnoCSS configuration with theme system
    - Create `uno.config.ts` with preset-wind, preset-icons
    - Define CSS custom properties for all 6 themes (normal, dark, accessibility, simple, compact, flat)
    - Implement theme switching via `.theme-{name}` class on body element
    - Define color tokens, spacing, border-radius, and shadow tokens per theme
    - Create UnoCSS shortcuts for reusable component patterns
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6_

  - [x] 4.2 Migrate component styles from Sass to UnoCSS utility classes
    - Replace all `<style lang="scss">` blocks with UnoCSS utility classes in templates
    - Convert `sass/popup.scss` patterns to UnoCSS shortcuts/rules
    - Convert `sass/import.scss` patterns to UnoCSS shortcuts/rules
    - Convert `sass/content.scss` patterns to UnoCSS shortcuts/rules
    - Convert `sass/permissions.scss` patterns to UnoCSS shortcuts/rules
    - Ensure visual consistency with original Sass-based themes
    - _Requirements: 3.1, 3.5, 3.6, 3.7_

  - [x] 4.3 Remove Sass dependencies and files
    - Delete entire `sass/` directory
    - Remove `sass` from devDependencies in package.json
    - Remove any Sass-related Vite/build configuration
    - Verify no `.scss` imports remain in any source file
    - _Requirements: 3.1, 3.2_

- [x] 5. Implement UI modernization
  - [x] 5.1 Apply modern visual design to popup components
    - Add rounded corners (min 4px), shadows, and proper spacing (min 8px between elements)
    - Implement smooth page transition animations (150ms-300ms duration)
    - Ensure all content displays correctly in 320px popup width without overflow
    - Create clear visual hierarchy for headers, content, and action areas
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 5.2 Implement OTP countdown and warning indicators
    - Display OTP codes in monospace font
    - Add circular or linear progress bar for countdown timer
    - Implement warning state (color change) when remaining time < 5 seconds
    - _Requirements: 4.5, 4.6_

  - [ ]* 5.3 Write property test for OTP countdown warning state
    - **Property 4: OTP countdown warning state**
    - Use fast-check to generate arbitrary period P and second S values
    - Assert warning is active iff (P - (S % P)) < 5
    - **Validates: Requirements 4.6**

  - [x] 5.4 Implement WCAG 2.1 AA accessibility compliance
    - Ensure all interactive elements have color contrast ratio ≥ 4.5:1
    - Add proper ARIA labels and roles to interactive elements
    - Ensure keyboard navigation works for all interactive elements
    - Test with accessibility theme active
    - _Requirements: 4.7_

- [x] 6. Checkpoint - Ensure UI renders correctly and tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement WebDAV backup provider
  - [x] 7.1 Create WebDAV provider module
    - Create `src/models/backup/webdav.ts` implementing BackupProvider interface
    - Implement `upload(encryption)`: PUT encrypted JSON to server with filename YYYYMMDD.json
    - Implement `getUser()`: return authenticated username
    - Implement `validateConnection()`: send PROPFIND request to verify connectivity
    - Use Fetch API for all HTTP requests with 30-second timeout
    - _Requirements: 5.1, 5.4, 5.5, 5.8, 6.4_

  - [x] 7.2 Implement WebDAV URL validation and credential management
    - Validate server URL starts with "https://" and is ≤ 2048 characters
    - Validate username (≤ 256 chars) and password (≤ 256 chars)
    - Store credentials in UserSettings (webdavServerUrl, webdavUsername, webdavPassword)
    - Handle 401 responses: clear credentials, notify user
    - Handle timeout (30s): show connection failed, retain credentials
    - _Requirements: 5.2, 5.3, 5.6, 5.7_

  - [ ]* 7.3 Write property test for WebDAV URL validation
    - **Property 5: WebDAV URL validation rejects non-HTTPS**
    - Use fast-check to generate arbitrary strings
    - Assert strings not starting with "https://" are rejected
    - Assert valid HTTPS URLs within 2048 chars are accepted
    - **Validates: Requirements 5.3**

  - [x] 7.4 Create WebDAV UI page component
    - Create `src/components/Popup/WebDAVPage.vue` with server URL, username, password inputs
    - Add WebDAV option to backup provider list alongside Google Drive, Dropbox, OneDrive
    - Implement connection test button showing authenticated username or failure status
    - Implement encryption toggle (default enabled) using same mechanism as other providers
    - Wire to useBackupStore for backup execution
    - _Requirements: 5.1, 5.2, 5.8, 5.9_

  - [ ]* 7.5 Write unit tests for WebDAV provider
    - Test successful upload flow
    - Test 401 response handling (credential clearing)
    - Test timeout handling (30s)
    - Test backup filename format (YYYYMMDD.json)
    - Test HTTPS-only validation
    - _Requirements: 5.3, 5.5, 5.6, 5.7_

- [x] 8. Code optimization and dependency upgrades
  - [x] 8.1 Upgrade and clean up dependencies
    - Upgrade all remaining dependencies to latest compatible stable versions
    - Remove deprecated/unused packages (see Requirement 6.2 list)
    - Install new dependencies: vitest, fast-check, @vue/test-utils@2, vue-tsc, eslint@9+, prettier@3+
    - Ensure no breaking changes from major version upgrades
    - _Requirements: 6.1, 6.2_

  - [x] 8.2 Modernize async patterns and network requests
    - Replace all XMLHttpRequest usage with Fetch API in backup providers (Dropbox, Drive, OneDrive)
    - Convert callback-based code to async/await throughout codebase
    - Replace manual Promise construction with async/await where applicable
    - _Requirements: 6.4, 6.5_

  - [x] 8.3 Verify encryption compatibility
    - Ensure CryptoJS AES encryption/decryption works identically after dependency upgrades
    - Test decryption of data encrypted by pre-migration code
    - Verify Key format (v3) and OldKey format are both supported
    - _Requirements: 6.6_

  - [ ]* 8.4 Write property test for encryption round-trip
    - **Property 6: Encryption round-trip compatibility**
    - Use fast-check to generate arbitrary OTP entry data and passwords
    - Encrypt then decrypt, assert original data is recovered
    - Test cross-version compatibility (pre-migration encrypted data)
    - **Validates: Requirements 5.9, 6.6**

  - [x] 8.5 Configure ESLint 9+ flat config and Prettier 3+
    - Create `eslint.config.js` (flat config format) with TypeScript and Vue rules
    - Configure Prettier 3+ with project formatting rules
    - Remove old `.eslintrc.js` and `.eslintignore`
    - Fix all error-level ESLint violations (zero errors required)
    - _Requirements: 6.3_

- [x] 9. Browser compatibility and cross-platform verification
  - [x] 9.1 Implement browser-specific API handling
    - Ensure `chrome.scripting.executeScript` works for content script injection
    - Implement `identity.launchWebAuthFlow` fallback for Firefox (where `identity.getAuthToken` is unavailable)
    - Verify keyboard shortcut commands (scan-qr, autofill) work across all browsers
    - Verify context menu integration works across all browsers
    - _Requirements: 7.4, 7.5, 7.6, 7.7, 7.8_

  - [x] 9.2 Validate build outputs for all platforms
    - Build for Chrome, Firefox, and Edge
    - Verify each build produces correct manifest.json (Manifest V3)
    - Verify all entry point JS files exist in output
    - Verify CSS, images, _locales, and view directories are present
    - Verify extension loads successfully in each target browser
    - _Requirements: 7.1, 7.2, 7.3_

- [x] 10. Final checkpoint - Ensure all tests pass and builds succeed
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The implementation uses TypeScript throughout, matching the design document
- Data format compatibility is critical: existing users must not lose OTP entries after upgrade
- Build system migration (Phase 1) should be completed first as all other phases depend on it

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["1.4", "2.1"] },
    { "id": 3, "tasks": ["2.2", "4.1"] },
    { "id": 4, "tasks": ["2.3", "2.4", "2.5"] },
    { "id": 5, "tasks": ["2.6", "4.2"] },
    { "id": 6, "tasks": ["2.7", "2.8", "4.3"] },
    { "id": 7, "tasks": ["5.1", "5.2"] },
    { "id": 8, "tasks": ["5.3", "5.4"] },
    { "id": 9, "tasks": ["7.1", "7.2"] },
    { "id": 10, "tasks": ["7.3", "7.4"] },
    { "id": 11, "tasks": ["7.5", "8.1"] },
    { "id": 12, "tasks": ["8.2", "8.3"] },
    { "id": 13, "tasks": ["8.4", "8.5"] },
    { "id": 14, "tasks": ["9.1", "9.2"] }
  ]
}
```
