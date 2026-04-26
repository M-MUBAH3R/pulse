import api from './client';

export const sendOTP = (phone) => {
  return api.post('/auth/send-otp', { phone });
};

export const verifyOTP = (phone, otp) => {
  return api.post('/auth/verify-otp', { phone, otp });
};

export const getProfile = () => {
  return api.get('/auth/me');
};

export const updateProfile = (data) => {
  return api.put('/auth/profile', data);
};
