import { io } from 'socket.io-client';
import { SOCKET_URL } from '../utils/constants';

let socket = null;

export const connectSocket = (token) => {
  if (socket?.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('Socket connected');
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error.message);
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

export const sendSocketMessage = (chatId, content, type = 'text') => {
  if (socket?.connected) {
    socket.emit('message:send', { chatId, content, type });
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
