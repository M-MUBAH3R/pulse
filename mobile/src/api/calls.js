import { api } from './client';

export const initiateCall = (receiverId, type) =>
  api.post('/calls/initiate', { receiverId, type });
export const answerCall = (callId) => api.put(`/calls/${callId}/answer`);
export const declineCall = (callId) => api.put(`/calls/${callId}/decline`);
export const endCall = (callId) => api.put(`/calls/${callId}/end`);
export const getCallHistory = (page = 1) => api.get(`/calls/history?page=${page}`);
