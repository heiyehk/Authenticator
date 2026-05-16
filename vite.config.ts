import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, cpSync, existsSync } from 'fs';
import vue from '@vitejs/plugin-vue';
import UnoCSS from 'unocss/vite';
import svgLoader from 'vite-svg-loader';

// Platform type for build targets
type Platform = 'chrome' | 'firefox' | 'edge';

// Get platform from environment variable, default to chrome
const platform = (process.env.PLATFORM || 'chrome') as Platform;

// Entry points for the browser extension
const entryPoints = {
  argon: resolve(__dirname, 'src/argon.ts'),
  background: resolve(__dirname, 'src/background.ts'),
  content: resolve(__dirname, 'src/content.ts'),
  popup: resolve(__dirname, 'src/popup.ts'),
  import: resolve(__dirname, 'src/import.ts'),
  options: resolve(__dirname, 'src/options.ts'),
  qrdebug: resolve(__dirname, 'src/qrdebug.ts'),
  permissions: resolve(__dirname, 'src/permissions.ts'),
};

// Output directory per platform
const outDir = resolve(__dirname, `dist/${platform}`);

/**
 * Custom plugin to copy static assets and manifest after build
 */
function copyAssetsPlugin(targetPlatform: Platform) {
  return {
    name: 'copy-extension-assets',
    closeBundle() {
      const distDir = resolve(__dirname, `dist/${targetPlatform}`);

      // Ensure output subdirectories exist
      const dirs = ['css', 'images', '_locales', 'view'];
      for (const dir of dirs) {
        mkdirSync(resolve(distDir, dir), { recursive: true });
      }

      // Copy manifest for the target platform
      const manifestSrc = resolve(__dirname, `manifests/manifest-${targetPlatform}.json`);
      if (existsSync(manifestSrc)) {
        copyFileSync(manifestSrc, resolve(distDir, 'manifest.json'));
      }

      // Copy schema.json for Chrome and Edge
      if (targetPlatform === 'chrome' || targetPlatform === 'edge') {
        const schemaSrc = resolve(__dirname, 'manifests/schema-chrome.json');
        if (existsSync(schemaSrc)) {
          copyFileSync(schemaSrc, resolve(distDir, 'schema.json'));
        }
      }

      // Copy images
      const imagesSrc = resolve(__dirname, 'images');
      if (existsSync(imagesSrc)) {
        cpSync(imagesSrc, resolve(distDir, 'images'), { recursive: true });
      }

      // Copy _locales
      const localesSrc = resolve(__dirname, '_locales');
      if (existsSync(localesSrc)) {
        cpSync(localesSrc, resolve(distDir, '_locales'), { recursive: true });
      }

      // Copy view HTML files
      const viewSrc = resolve(__dirname, 'view');
      if (existsSync(viewSrc)) {
        cpSync(viewSrc, resolve(distDir, 'view'), { recursive: true });
      }

      // Copy font file to css directory
      const fontSrc = resolve(__dirname, 'src/assets/DroidSansMono.woff2');
      if (existsSync(fontSrc)) {
        copyFileSync(fontSrc, resolve(distDir, 'css/DroidSansMono.woff2'));
      }

      // Copy content script CSS to css directory
      const contentCssSrc = resolve(__dirname, 'src/styles/content.css');
      if (existsSync(contentCssSrc)) {
        copyFileSync(contentCssSrc, resolve(distDir, 'css/content.css'));
      }

      // Copy argon2 wasm file to dist directory
      const argon2WasmSrc = resolve(__dirname, 'node_modules/argon2-browser/dist/argon2.wasm');
      if (existsSync(argon2WasmSrc)) {
        copyFileSync(argon2WasmSrc, resolve(distDir, 'dist/argon2.wasm'));
      }

      // Copy LICENSE
      const licenseSrc = resolve(__dirname, 'LICENSE');
      if (existsSync(licenseSrc)) {
        copyFileSync(licenseSrc, resolve(distDir, 'LICENSE'));
      }
    },
  };
}

export default defineConfig({
  resolve: {
    extensions: ['.mjs', '.js', '.jsx', '.vue', '.json', '.wasm', '.ts', '.tsx'],
    alias: {
      '@': resolve(__dirname, 'src'),
      // Use the bundled version of argon2-browser which has wasm inlined as base64
      'argon2-browser': resolve(__dirname, 'node_modules/argon2-browser/dist/argon2-bundled.min.js'),
    },
  },

  build: {
    outDir,
    emptyOutDir: true,
    sourcemap: process.env.NODE_ENV !== 'production',
    minify: process.env.NODE_ENV === 'production' ? 'terser' : false,
    modulePreload: false,

    rollupOptions: {
      input: entryPoints,
      output: {
        // JS output goes to dist/{platform}/dist/
        entryFileNames: 'dist/[name].js',
        chunkFileNames: 'dist/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name || '';
          // CSS files go to css/
          if (name.endsWith('.css')) {
            return 'css/[name][extname]';
          }
          // Images go to images/
          if (/\.(png|jpe?g|gif|svg|ico)$/i.test(name)) {
            return 'images/[name][extname]';
          }
          // Fonts go to css/
          if (/\.(woff2?|ttf|eot)$/i.test(name)) {
            return 'css/[name][extname]';
          }
          // WASM files go to dist/
          if (name.endsWith('.wasm')) {
            return 'dist/[name][extname]';
          }
          // Default
          return 'assets/[name][extname]';
        },
      },
    },

    // Handle .wasm files as assets
    assetsInlineLimit: 0,
  },

  // Public path for assets referenced in code
  base: './',

  plugins: [
    vue(),
    UnoCSS(),
    svgLoader(),
    copyAssetsPlugin(platform),
  ],

  // Optimize deps - exclude argon2-browser from bundling (loaded in iframe)
  optimizeDeps: {
    exclude: ['argon2-browser'],
  },

  // HMR configuration for dev mode (popup, options, import pages)
  server: {
    hmr: true,
    watch: {
      usePolling: false,
    },
  },
});
