import io from 'socket.io-client';
import { SOCKET_URL } from '../utils/constants';

let socket = null;

export const connectSocket = (token) => {
  if (socket?.connected) return;

  socket = io(SOCKET_URL, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    timeout: 10000,
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

export const sendSocketMessage = (chatId, content, type = 'text', options = {}) => {
  if (socket?.connected) {
    socket.emit('message:send', {
      chatId,
      content,
      type,
      ...options,
    });
  }
};

export const startTyping = (chatId) => {
  if (socket?.connected) {
    socket.emit('typing:start', { chatId });
  }
};

export const stopTyping = (chatId) => {
  if (socket?.connected) {
    socket.emit('typing:stop', { chatId });
  }
};

export const markAsRead = (chatId, messageId) => {
  if (socket?.connected) {
    socket.emit('message:read', { chatId, messageId });
  }
};

export const joinChat = (chatId) => {
  if (socket?.connected) {
    socket.emit('chat:join', { chatId });
  }
};

export const leaveChat = (chatId) => {
  if (socket?.connected) {
    socket.emit('chat:leave', { chatId });
  }
};

export const initiateCall = (receiverId, type) => {
  if (socket?.connected) {
    socket.emit('call:initiate', { receiverId, type });
  }
};

export const answerCall = (callId) => {
  if (socket?.connected) {
    socket.emit('call:answer', { callId });
  }
};

export const declineCall = (callId) => {
  if (socket?.connected) {
    socket.emit('call:decline', { callId });
  }
};

export const endCall = (callId) => {
  if (socket?.connected) {
    socket.emit('call:end', { callId });
  }
};
