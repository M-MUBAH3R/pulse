import { api } from './client';

export const sendOTP = (phone) => api.post('/auth/send-otp', { phone });
export const verifyOTP = (phone, otp) => api.post('/auth/verify-otp', { phone, otp });
export const getProfile = () => api.get('/auth/me');
export const updateProfile = (data) => api.put('/auth/profile', data);
export const updatePrivacy = (settings) => api.put('/auth/privacy', settings);
export const updatePushToken = (token) => api.put('/auth/push-token', { token });
export const enableBiometric = (publicKey) => api.post('/auth/biometric/enable', { publicKey });
export const disableBiometric = () => api.post('/auth/biometric/disable');
export const changePin = (currentPin, newPin) => api.put('/auth/pin', { currentPin, newPin });
