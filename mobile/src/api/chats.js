import api from './client';

export const getChats = (page = 1) => {
  return api.get(`/chats?page=${page}`);
};

export const createPrivateChat = (targetUserId) => {
  return api.post('/chats/private', { targetUserId });
};

export const createGroupChat = (name, description, memberIds) => {
  return api.post('/chats/group', { name, description, memberIds });
};

export const getMessages = (chatId, page = 1) => {
  return api.get(`/chats/${chatId}/messages?page=${page}`);
};

export const sendMessage = (chatId, content, type = 'text') => {
  return api.post(`/chats/${chatId}/messages`, { content, type });
};
