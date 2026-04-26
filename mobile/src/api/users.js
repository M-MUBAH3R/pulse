import { api } from './client';

export const searchUsers = (query) => api.get(`/users/search?q=${encodeURIComponent(query)}`);
export const getUserProfile = (userId) => api.get(`/users/${userId}`);
