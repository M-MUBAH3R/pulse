// App Constants
export const APP_NAME = 'PULSE';

// API Configuration
export const API_BASE_URL = __DEV__
  ? 'http://localhost:3000/api'
  : 'https://api.pulse-app.com/api';

export const SOCKET_URL = __DEV__
  ? 'http://localhost:3000'
  : 'https://api.pulse-app.com';

// Colors
export const COLORS = {
  primary: '#6C63FF',
  primaryDark: '#5A52D5',
  primaryLight: '#8B85FF',
  secondary: '#00D4AA',
  secondaryDark: '#00B894',
  accent: '#FF6B6B',
  background: '#FFFFFF',
  backgroundDark: '#F5F6FA',
  surface: '#FFFFFF',
  text: '#2D3436',
  textSecondary: '#636E72',
  textLight: '#B2BEC3',
  border: '#DFE6E9',
  success: '#00B894',
  warning: '#FDCB6E',
  error: '#FF7675',
  online: '#00B894',
  sent: '#6C63FF',
  received: '#F0F0F5',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.5)',
  chatBubbleSent: '#6C63FF',
  chatBubbleReceived: '#F0F0F5',
};

// Fonts
export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  light: 'System',
};

// Sizes
export const SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
  title: 32,
  avatar: 50,
  avatarSmall: 40,
  avatarLarge: 80,
  iconSmall: 20,
  icon: 24,
  iconLarge: 32,
  borderRadius: 12,
  borderRadiusSmall: 8,
  borderRadiusLarge: 20,
  padding: 16,
  paddingSmall: 8,
  paddingLarge: 24,
};

// Storage Keys
export const STORAGE_KEYS = {
  TOKEN: '@pulse_token',
  USER: '@pulse_user',
  THEME: '@pulse_theme',
};

// Message Types
export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  FILE: 'file',
  AUDIO: 'audio',
  VIDEO: 'video',
  SYSTEM: 'system',
  PAYMENT: 'payment',
};

// Transaction Types
export const TRANSACTION_TYPES = {
  TRANSFER: 'transfer',
  DEPOSIT: 'deposit',
  WITHDRAWAL: 'withdrawal',
  PAYMENT: 'payment',
};
