/**
 * Cargo Marketplace: Tailwind config (V1)
 *
 * Why this file exists: it is the single source of truth for how the app looks.
 * Colors, text sizes, text weights and corner radii are REPLACED (not extended),
 * so classes like `bg-blue-500`, `text-lg` or `font-bold` do not exist.
 * If a style is not in this file, it is not part of the design.
 *
 * Written for Tailwind v3 syntax. Tailwind v4 can load this file with
 * `@config "../tailwind.config.js";` in your CSS, but check the build after switching.
 *
 * Fonts: install `@fontsource/inter` and import weights 400 and 500 in main.jsx.
 */

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],

  theme: {
    // ---------- Colors (replaced) ----------
    // Each group follows the same pattern:
    //   DEFAULT = solid color (buttons, dots)
    //   soft    = light background (pills, banners, selected items)
    //   ink     = text that sits on the soft background
    //   line    = border that goes with the soft background
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',

      // Neutrals
      page: '#F8FAFC', // sidebar, auth page backdrop, summary boxes, incoming chat bubbles, row hover
      surface: '#FFFFFF', // app background, cards, tables, inputs
      line: {
        DEFAULT: '#E2E8F0', // card and table borders, dividers
        strong: '#CBD5E1', // input borders, total-row divider
      },
      ink: {
        DEFAULT: '#0F172A', // main text
        soft: '#475569', // secondary text, table headers, form labels
        muted: '#64748B', // captions, helper text, timestamps
      },

      // Accent (blue): primary action, active nav item, in-transit states, my chat bubbles
      accent: {
        DEFAULT: '#2563EB',
        hover: '#1D4ED8',
        soft: '#EFF6FF',
        ink: '#1D4ED8',
        line: '#BFDBFE',
      },

      // Success (green): confirmed, delivered, active, open, verified
      success: {
        DEFAULT: '#059646',
        soft: '#ECFDF5',
        ink: '#04955b',
        line: '#3afd64',
      },

      // Warning (amber): held, pending, full, hold countdown banner
      warning: {
        DEFAULT: '#D97706',
        soft: '#FFFBEB',
        ink: '#B45309',
        line: '#FDE68A',
      },

      // Danger (red): expired, suspended, errors, destructive buttons
      danger: {
        DEFAULT: '#DC2626',
        soft: '#FEF2F2',
        ink: '#B91C1C',
        line: '#FECACA',
      },

      // Neutral pill (rejected, inactive, draft)
      neutral: {
        soft: '#F1F5F9',
        ink: '#475569',
      },
    },

    // ---------- Typography (replaced) ----------
    fontFamily: {
      sans: [
        'Inter',
        'ui-sans-serif',
        'system-ui',
        '-apple-system',
        'Segoe UI',
        'Roboto',
        'sans-serif',
      ],
    },
    // Only these sizes exist. Weight is baked into the larger ones.
    fontSize: {
      caption: ['11px', { lineHeight: '16px' }], // hints, timestamps, cap labels
      small: ['12px', { lineHeight: '16px' }], // table cells, form fields, buttons, pills
      body: ['13px', { lineHeight: '20px' }], // default text
      title: ['15px', { lineHeight: '22px', fontWeight: '500' }], // top bar title, card titles
      heading: ['16px', { lineHeight: '24px', fontWeight: '500' }], // auth card headings
      display: ['22px', { lineHeight: '28px', fontWeight: '500' }], // hold countdown, delivery code, stat numbers
    },
    // Two weights only, same as the wireframes.
    fontWeight: {
      normal: '400',
      medium: '500',
    },

    // ---------- Corners (replaced) ----------
    borderRadius: {
      none: '0',
      control: '6px', // buttons, inputs, selects
      banner: '8px', // banners, alerts, summary boxes
      card: '12px', // cards, auth card, chat panel
      full: '9999px', // pills, chips, avatars
    },

    extend: {
      // ---------- Layout sizes ----------
      width: {
        sidebar: '14rem', // 224px
      },
      height: {
        topbar: '3.5rem', // 56px
      },
      maxWidth: {
        auth: '22.5rem', // login, signup, email pages
        form: '64rem', // container form, booking form, profile
        page: '80rem', // table pages
      },
      minHeight: {
        chat: '28rem',
      },
      gridTemplateColumns: {
        booking: 'minmax(0, 1fr) minmax(0, 1fr)', // booking page: details left, chat right
        form: 'minmax(0, 1.5fr) minmax(0, 1fr)', // form left, live summary right
        inbox: '15rem minmax(0, 1fr)', // messages: thread list left, chat right
      },

      // ---------- Elevation ----------
      // The app is flat. Only floating things (user menu, modal, toast) get a shadow.
      boxShadow: {
        float: '0 4px 16px rgba(21, 83, 228, 0.08)',
      },
    },
  },

  plugins: [],
};
