import { api } from './client';

export const getChats = (page = 1) => api.get(`/chats?page=${page}`);
export const createPrivateChat = (targetUserId) => api.post('/chats/private', { targetUserId });
export const createGroupChat = (name, description, memberIds) =>
  api.post('/chats/group', { name, description, memberIds });
export const getMessages = (chatId, page = 1) =>
  api.get(`/chats/${chatId}/messages?page=${page}`);
export const sendMessage = (chatId, content, type = 'text', options = {}) =>
  api.post(`/chats/${chatId}/messages`, { content, type, ...options });

// Message actions
export const editMessage = (messageId, content) =>
  api.put(`/chats/messages/${messageId}`, { content });
export const deleteMessage = (messageId, forEveryone = false) =>
  api.delete(`/chats/messages/${messageId}?forEveryone=${forEveryone}`);
export const forwardMessage = (messageId, toChatId) =>
  api.post(`/chats/messages/${messageId}/forward`, { toChatId });
export const reactToMessage = (messageId, emoji) =>
  api.post(`/chats/messages/${messageId}/react`, { emoji });
export const starMessage = (messageId) =>
  api.post(`/chats/messages/${messageId}/star`);

// Group management
export const addGroupMembers = (chatId, memberIds) =>
  api.post(`/chats/${chatId}/members`, { memberIds });
export const removeGroupMember = (chatId, memberId) =>
  api.delete(`/chats/${chatId}/members/${memberId}`);
export const promoteToAdmin = (chatId, memberId) =>
  api.post(`/chats/${chatId}/members/${memberId}/promote`);
export const updateGroupInfo = (chatId, data) =>
  api.put(`/chats/${chatId}/info`, data);
export const leaveGroup = (chatId) => api.post(`/chats/${chatId}/leave`);
export const muteChat = (chatId) => api.post(`/chats/${chatId}/mute`);
