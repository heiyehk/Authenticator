/* eslint-disable @typescript-eslint/no-explicit-any */

// Vue 3 global properties (if needed for legacy compatibility)
declare module "@vue/runtime-core" {
  interface ComponentCustomProperties {
    i18n: { [key: string]: string };
  }
}

export {};
