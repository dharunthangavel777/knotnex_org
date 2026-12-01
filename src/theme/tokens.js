/**
 * KnotNex Shared Web Design System Tokens
 * Authoritative source: KnotNex Flutter User App (app_colors.dart, app_text_styles.dart, app_constants.dart, app_theme.dart)
 */

export const colors = {
  // Brand Primary
  primary: '#6336EB',
  primaryVariant: '#4F27C8',
  primaryLight: '#EFEBFD',
  primaryMuted: '#CFC1F9',
  primarySurface: '#F5F3FF',

  // Dark Theme
  darkPrimary: '#9E7AFF',
  darkBackground: '#121212',
  darkSurface: '#1E1E1E',

  // Neutrals
  white: '#FCFCFC',
  pureWhite: '#FFFFFF',
  black: '#000000',
  background: '#F5F5F5',
  surface: '#FFFFFF',

  // Text
  textPrimary: '#1A1A2E',
  textSecondary: '#4B5563',
  textHint: '#9CA3AF',
  textOnPrimary: '#FFFFFF',

  // Borders & Dividers
  border: '#E5E7EB',
  divider: '#E5E7EB',

  // Status
  success: '#16A34A',
  successSurface: '#DCFCE7',
  successText: '#15803D',

  warning: '#D97706',
  warningSurface: '#FEF3C7',
  warningText: '#B45309',

  error: '#DC2626',
  errorSurface: '#FEE2E2',
  errorText: '#B91C1C',

  info: '#2563EB',
  infoSurface: '#DBEAFE',
  infoText: '#1D4ED8',

  neutral: '#6B7280',
  neutralSurface: '#F3F4F6',
  neutralText: '#374151',

  // Input Fields
  inputFill: '#F5F3FF',
  inputBorder: '#CDC7E5',
  inputFocusBorder: '#6336EB',
  inputIconColor: '#CFC1F9',
};

export const typography = {
  fontFamily: "'Google Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  monoFamily: "'JetBrains Mono', monospace",
  scale: {
    displayXL: { size: '32px', weight: 700, lineHeight: '40px', letterSpacing: '-0.5px' },
    displayLarge: { size: '28px', weight: 700, lineHeight: '36px', letterSpacing: '-0.3px' },
    displayMedium: { size: '24px', weight: 700, lineHeight: '32px', letterSpacing: '-0.2px' },
    screenTitle: { size: '20px', weight: 700, lineHeight: '28px' },
    pageTitle: { size: '18px', weight: 600, lineHeight: '26px' },
    sectionHeading: { size: '16px', weight: 600, lineHeight: '24px' },
    cardTitle: { size: '14px', weight: 500, lineHeight: '20px' },
    bodyLarge: { size: '14px', weight: 400, lineHeight: '21px' },
    bodyMedium: { size: '13px', weight: 400, lineHeight: '19px' },
    bodySmall: { size: '12px', weight: 400, lineHeight: '16px' },
  },
};

export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  xxl: '48px',
};

export const radius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  pill: '32px',
  full: '9999px',
};

export const shadows = {
  card: '0 2px 8px rgba(0, 0, 0, 0.04)',
  cardHover: '0 8px 24px rgba(99, 54, 235, 0.10)',
  buttonPrimary: '0 6px 18px -4px rgba(99, 54, 235, 0.35)',
  modal: '0 24px 48px -12px rgba(26, 26, 46, 0.20)',
};

export const theme = { colors, typography, spacing, radius, shadows };
export default theme;
