import { defineConfig, presetWind, presetIcons } from 'unocss';

export default defineConfig({
  presets: [
    presetWind(),
    presetIcons({
      scale: 1.2,
      warn: true,
    }),
  ],

  // Content sources for class scanning
  content: {
    filesystem: [
      'src/**/*.{vue,ts}',
    ],
  },

  // Theme tokens (default values, overridden by CSS custom properties per theme)
  theme: {
    colors: {
      primary: 'var(--color-primary)',
      'primary-hover': 'var(--color-primary-hover)',
      secondary: 'var(--color-secondary)',
      bg: 'var(--color-bg)',
      surface: 'var(--color-surface)',
      'surface-hover': 'var(--color-surface-hover)',
      text: 'var(--color-text)',
      'text-secondary': 'var(--color-text-secondary)',
      'text-inverse': 'var(--color-text-inverse)',
      border: 'var(--color-border)',
      'border-light': 'var(--color-border-light)',
      warning: 'var(--color-warning)',
      'warning-light': 'var(--color-warning-light)',
      error: 'var(--color-error)',
      success: 'var(--color-success)',
      info: 'var(--color-info)',
      'overlay-dark': 'var(--color-overlay-dark)',
      'overlay-light': 'var(--color-overlay-light)',
      'yellow-highlight': 'var(--color-yellow-highlight)',
      'yellow-highlight-hover': 'var(--color-yellow-highlight-hover)',
      'search-text': 'var(--color-search-text)',
      'search-bg': 'var(--color-search-bg)',
      'search-hint': 'var(--color-search-hint)',
      'menu-hover': 'var(--color-menu-hover)',
      code: 'var(--color-code)',
      'code-timeout': 'var(--color-code-timeout)',
      'code-timeout-light': 'var(--color-code-timeout-light)',
      icon: 'var(--color-icon)',
      'icon-hover': 'var(--color-icon-hover)',
    },
    spacing: {
      xs: 'var(--spacing-xs)',
      sm: 'var(--spacing-sm)',
      md: 'var(--spacing-md)',
      lg: 'var(--spacing-lg)',
      xl: 'var(--spacing-xl)',
    },
    borderRadius: {
      sm: 'var(--radius-sm)',
      md: 'var(--radius-md)',
      lg: 'var(--radius-lg)',
      full: 'var(--radius-full)',
    },
    boxShadow: {
      sm: 'var(--shadow-sm)',
      md: 'var(--shadow-md)',
      lg: 'var(--shadow-lg)',
      none: 'var(--shadow-none)',
    },
  },

  // Shortcuts for reusable component patterns
  shortcuts: {
    // Buttons
    'btn': 'px-xl py-md rounded-sm border border-border bg-surface text-secondary text-center cursor-pointer hover:text-text transition-colors duration-150',
    'btn-primary': 'btn bg-primary text-text-inverse border-primary hover:bg-primary-hover',
    'btn-small': 'btn text-xs mx-xl py-sm px-lg',
    'btn-icon': 'cursor-pointer fill-icon hover:fill-icon-hover transition-colors duration-150',

    // Cards
    'card': 'border border-border bg-surface rounded-sm p-md relative',
    'card-flat': 'border border-border-light bg-surface rounded-lg p-md relative',

    // Inputs
    'input-base': 'block mx-md my-lg px-md py-xs w-[260px] border-none border-b border-b-text bg-border-light outline-none text-text',
    'input-search': 'bg-transparent border-none w-full h-full text-search-text font-sans',

    // Header
    'app-header': 'h-[38px] leading-[38px] relative text-center text-base text-text bg-surface border-b border-border shadow-sm',

    // Layout
    'popup-body': 'w-[320px] h-[480px] overflow-hidden font-sans text-base cursor-default select-none',
    'page-overlay': 'absolute inset-0 z-100',
    'content-scroll': 'overflow-x-hidden overflow-y-hidden hover:overflow-y-scroll bg-bg',

    // Entry / OTP code
    'entry-card': 'border border-border bg-surface rounded-md p-md relative mx-md my-sm cursor-pointer block shadow-sm hover:shadow-md transition-shadow duration-200',
    'entry-code': 'text-4xl text-code select-text font-mono w-[80%] py-xs',
    'entry-issuer': 'text-xs text-text w-[80%] truncate py-xs',
    'entry-code-timeout': 'text-code-timeout animate-twinkling',

    // Menu
    'menu-container': 'w-[320px] h-[480px] absolute top-0',
    'menu-list': 'mx-md rounded-md border border-border bg-surface shadow-sm overflow-hidden',
    'menu-item': 'relative p-md text-base cursor-pointer grid grid-cols-[30px_auto] border-b border-border text-secondary hover:bg-menu-hover hover:text-text transition-colors duration-150',

    // Modal / Info panel
    'modal-panel': 'absolute w-[300px] p-md text-text border border-border bg-surface shadow-md rounded-md z-[1000]',
    'info-panel': 'absolute h-[460px] w-[300px] p-md text-text bg-surface shadow-lg rounded-md left-[10px] z-[100]',

    // Icons
    'icon-base': 'fill-icon align-middle [&>svg]:h-4 [&>svg]:w-4',
    'icon-action': 'icon-base cursor-pointer hover:fill-icon-hover transition-colors duration-150',

    // Notification
    'notification-toast': 'absolute left-[60px] w-[200px] h-[60px] leading-[60px] text-center bg-overlay-dark text-text-inverse text-xl rounded-md shadow-md',

    // Utilities
    'transition-fade': 'transition-opacity duration-200 ease-in-out',
    'transition-slide': 'transition-all duration-200 ease-out',
  },

  // Custom rules for theme-specific patterns
  rules: [
    // Timer animation for OTP countdown
    ['animate-timer', { 'animation': 'timer linear infinite' }],
    // Twinkling animation for timeout codes
    ['animate-twinkling', { 'animation': 'twinkling 1s infinite ease-in-out' }],
    // Flash animation for accessibility timeout
    ['animate-flash', { 'animation': 'flash 1s infinite' }],
    // Glint animation for dark theme timeout
    ['animate-glint', { 'animation': 'glint 1s infinite' }],
  ],

  // Safelist classes that may be dynamically applied
  safelist: [
    'theme-normal',
    'theme-dark',
    'theme-accessibility',
    'theme-simple',
    'theme-compact',
    'theme-flat',
  ],

  // Preflights for keyframe animations and base styles
  preflights: [
    {
      getCSS: () => `
        @keyframes timer {
          to { stroke-dashoffset: -25.12; }
        }
        @keyframes twinkling {
          0% { color: #eea59c; }
          100% { color: #dd4b39; }
        }
        @keyframes flash {
          0%, 33% { opacity: 0; }
          33.1%, 100% { opacity: 1; }
        }
        @keyframes glint {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.15; }
        }
        @keyframes fadeshow {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes fadehide {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes fadein {
          0% { opacity: 0; top: 110px; }
          100% { opacity: 1; top: 10px; }
        }
        @keyframes fadeout {
          0% { opacity: 1; top: 10px; }
          100% { opacity: 0; top: 110px; }
        }
        @keyframes slidein {
          0% { opacity: 0; left: -55px; }
          100% { opacity: 1; left: 0; }
        }
        @keyframes slideout {
          0% { opacity: 1; left: 0; }
          100% { opacity: 0; left: -55px; }
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        [v-cloak] {
          display: none;
        }

        @font-face {
          font-family: "Droid Sans Mono";
          font-style: normal;
          font-weight: 400;
          src: url("/css/DroidSansMono.woff2") format("woff2");
          unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC,
            U+2000-206F, U+2074, U+20AC, U+2212, U+2215, U+E0FF, U+EFFD, U+F000;
        }

        /* Scrollbar styles */
        ::-webkit-scrollbar {
          width: 10px;
          background: var(--color-border-light);
        }
        ::-webkit-scrollbar-thumb {
          background-color: var(--color-icon);
          border: 2px solid var(--color-border-light);
          border-radius: 5px;
        }

        /* Dark theme scrollbar */
        .theme-dark ::-webkit-scrollbar {
          background: #1e1e1e;
        }
        .theme-dark ::-webkit-scrollbar-thumb {
          background-color: rgba(255, 255, 255, 0.5);
          border: 2px solid #1e1e1e;
        }

        /* Accessibility theme scrollbar */
        .theme-accessibility ::-webkit-scrollbar {
          background: black;
        }
        .theme-accessibility ::-webkit-scrollbar-thumb {
          background-color: white;
          border: 2px solid black;
        }

        /* Simple/Compact theme scrollbar */
        .theme-simple ::-webkit-scrollbar,
        .theme-compact ::-webkit-scrollbar {
          background-color: white;
        }
        .theme-simple ::-webkit-scrollbar-thumb,
        .theme-compact ::-webkit-scrollbar-thumb {
          border: 2px solid white;
        }

        /* Theme-specific timeout animations */
        .theme-dark .entry-code-timeout {
          animation: glint 1s infinite !important;
        }
        .theme-accessibility .entry-code-timeout {
          animation: flash 1s infinite !important;
        }

        /* SVG pointer events */
        svg {
          pointer-events: none;
        }

        /* Page transition classes */
        .page-fade-enter-active,
        .page-fade-leave-active {
          transition: opacity 200ms ease, transform 200ms ease;
        }
        .page-fade-enter-from {
          opacity: 0;
          transform: translateY(8px);
        }
        .page-fade-leave-to {
          opacity: 0;
          transform: translateY(-8px);
        }

        .slide-enter-active,
        .slide-leave-active {
          transition: transform 200ms ease-out, opacity 200ms ease-out;
        }
        .slide-enter-from {
          transform: translateX(-100%);
          opacity: 0;
        }
        .slide-leave-to {
          transform: translateX(-100%);
          opacity: 0;
        }

        /* Focus styles */
        body :focus {
          outline: auto;
        }
        .hideoutline * {
          outline: none !important;
        }

        /* Links */
        a {
          color: var(--color-primary);
        }
      `,
    },
  ],
});
