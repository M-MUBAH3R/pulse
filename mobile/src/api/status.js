import { api } from './client';

export const createStatus = (type, content, mediaUrl, backgroundColor, caption) =>
  api.post('/status', { type, content, mediaUrl, backgroundColor, caption });
export const getMyStatuses = () => api.get('/status/mine');
export const getContactStatuses = () => api.get('/status/contacts');
export const viewStatus = (statusId) => api.post(`/status/${statusId}/view`);
export const deleteStatus = (statusId) => api.delete(`/status/${statusId}`);
