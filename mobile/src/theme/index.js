export const COLORS = {
  primary: '#0F62FE',     // Vibrant blue
  primaryLight: '#E8F1FF',// Soft light blue for tag background
  primaryDark: '#0043CE', // Deep navy/blue accent
  accent: '#39D353',      // Success / green accent
  warning: '#F1C21B',     // Warning / yellow
  error: '#DA1E28',       // Error / red
  background: '#F4F7FC',  // Sleek light grey-blue background
  surface: '#FFFFFF',     // White cards
  text: '#161616',        // Charcoal black for text
  textSecondary: '#525252',// Slate grey for captions
  textMuted: '#8D8D8D',   // Light muted grey
  border: '#E0E6ED',      // Divider color
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const SHADOWS = {
  soft: {
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  medium: {
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
};

export const TYPOGRAPHY = {
  h1: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    color: COLORS.text,
  },
  h2: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    color: COLORS.text,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    color: COLORS.text,
  },
  body: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 22,
    color: COLORS.text,
  },
  bodySecondary: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    color: COLORS.textMuted,
  },
  button: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
};

export const LAYOUT = {
  borderRadius: 16,
  borderRadiusLarge: 24,
  borderRadiusSmall: 8,
  touchTargetHeight: 52, // Large touch targets
};
