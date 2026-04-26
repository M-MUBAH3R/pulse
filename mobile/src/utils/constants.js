import { Platform } from 'react-native';

export const APP_NAME = 'PULSE';
export const APP_VERSION = '2.0.0';

const DEV_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

export const API_BASE_URL = __DEV__
  ? `${DEV_BASE_URL}/api`
  : 'https://api.pulse-app.com/api';

export const SOCKET_URL = __DEV__
  ? DEV_BASE_URL
  : 'https://api.pulse-app.com';

export const COLORS = {
  primary: '#6C63FF',
  primaryDark: '#5A52D5',
  primaryLight: '#8B85FF',
  secondary: '#2ECC71',
  accent: '#FF6B6B',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  card: '#FFFFFF',
  text: '#1A1A2E',
  textSecondary: '#6C757D',
  textLight: '#ADB5BD',
  border: '#E9ECEF',
  success: '#2ECC71',
  error: '#E74C3C',
  warning: '#F39C12',
  info: '#3498DB',
  online: '#2ECC71',
  offline: '#ADB5BD',
  sent: '#ADB5BD',
  delivered: '#6C63FF',
  read: '#2ECC71',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.5)',
  chatBubbleMine: '#6C63FF',
  chatBubbleTheirs: '#F1F0F0',
  statusGradient: ['#6C63FF', '#FF6B6B', '#F39C12', '#2ECC71'],
  frozen: '#E74C3C',
  callGreen: '#2ECC71',
  callRed: '#E74C3C',
};

export const SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 24,
  xxxl: 32,
  title: 20,
  heading: 28,
  hero: 36,
  paddingSm: 8,
  paddingMd: 16,
  paddingLg: 24,
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 20,
  radiusFull: 100,
  avatarSm: 36,
  avatarMd: 50,
  avatarLg: 80,
  avatarXl: 120,
};

export const STORAGE_KEYS = {
  TOKEN: '@pulse_token',
  USER: '@pulse_user',
  THEME: '@pulse_theme',
  WALLET_PIN: '@pulse_wallet_pin_set',
  BIOMETRIC: '@pulse_biometric',
};

export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  FILE: 'file',
  AUDIO: 'audio',
  VIDEO: 'video',
  VOICE: 'voice',
  SYSTEM: 'system',
  PAYMENT: 'payment',
  LOCATION: 'location',
  CONTACT: 'contact',
  STICKER: 'sticker',
};

export const TRANSACTION_TYPES = {
  TRANSFER: 'transfer',
  DEPOSIT: 'deposit',
  WITHDRAWAL: 'withdrawal',
  PAYMENT: 'payment',
  REQUEST: 'request',
  REFUND: 'refund',
};

export const REACTIONS = ['❤️', '😂', '😮', '😢', '🙏', '👍'];
