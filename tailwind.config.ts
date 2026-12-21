import type { Config } from 'tailwindcss';
import { THEME_COLORS } from './lib/theme';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-nunito)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        hp: {
          primary: THEME_COLORS.primary,
          'primary-hover': THEME_COLORS.primaryHover,
          'primary-light': THEME_COLORS.primaryLight,
          'primary-soft': THEME_COLORS.primarySoft,
          bg: THEME_COLORS.background,
          surface: THEME_COLORS.surface,
          'surface-muted': THEME_COLORS.surfaceMuted,
          border: THEME_COLORS.border,
          text: THEME_COLORS.textPrimary,
          'text-secondary': THEME_COLORS.textSecondary,
          'text-muted': THEME_COLORS.textMuted,
          safe: THEME_COLORS.safe,
          'safe-bg': THEME_COLORS.safeBg,
          'safe-border': THEME_COLORS.safeBorder,
          warning: THEME_COLORS.warning,
          'warning-text': THEME_COLORS.warningText,
          'warning-bg': THEME_COLORS.warningBg,
          'warning-border': THEME_COLORS.warningBorder,
          critical: THEME_COLORS.critical,
          'critical-bg': THEME_COLORS.criticalBg,
          'critical-border': THEME_COLORS.criticalBorder,
          expired: THEME_COLORS.expired,
          'expired-bg': THEME_COLORS.expiredBg,
          'expired-border': THEME_COLORS.expiredBorder,
          reuse: THEME_COLORS.reuse,
          'reuse-hover': THEME_COLORS.reuseHover,
          'reuse-bg': THEME_COLORS.reuseBg,
          'reuse-soft': THEME_COLORS.reuseSoft,
          'reuse-border': THEME_COLORS.reuseBorder,
        },
      },
      borderRadius: {
        card: '16px',
        'card-lg': '20px',
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(30, 41, 32, 0.06), 0 1px 3px rgba(30, 41, 32, 0.04)',
        'card-hover': '0 6px 20px -4px rgba(30, 41, 32, 0.1), 0 2px 6px rgba(30, 41, 32, 0.05)',
        nav: '0 -2px 16px rgba(30, 41, 32, 0.06)',
      },
    },
  },
  plugins: [],
};

export default config;
