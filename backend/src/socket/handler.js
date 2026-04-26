const jwt = require('jsonwebtoken');
const config = require('../config/app');
const { User, ChatMember } = require('../models');
const chatService = require('../services/chatService');

const onlineUsers = new Map();

const setupSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, config.jwt.secret);
      const user = await User.findByPk(decoded.userId);

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    console.log(`User connected: ${userId}`);

    onlineUsers.set(userId, socket.id);
    await User.update({ isOnline: true }, { where: { id: userId } });

    // Notify contacts about online status
    socket.broadcast.emit('user:online', { userId });

    // Join all chat rooms
    const memberships = await ChatMember.findAll({
      where: { userId },
      attributes: ['chatId'],
    });
    memberships.forEach(m => socket.join(m.chatId));

    // Handle sending messages
    socket.on('message:send', async (data) => {
      try {
        const { chatId, type = 'text', content, mediaUrl, metadata } = data;
        const message = await chatService.sendMessage(chatId, userId, type, content, mediaUrl, metadata);

        io.to(chatId).emit('message:new', {
          message: message.toJSON(),
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Handle typing indicator
    socket.on('typing:start', (data) => {
      socket.to(data.chatId).emit('typing:start', {
        chatId: data.chatId,
        userId,
        userName: socket.user.name,
      });
    });

    socket.on('typing:stop', (data) => {
      socket.to(data.chatId).emit('typing:stop', {
        chatId: data.chatId,
        userId,
      });
    });

    // Handle message read receipts
    socket.on('message:read', async (data) => {
      const { chatId, messageId } = data;
      try {
        await ChatMember.update(
          { unreadCount: 0, lastReadAt: new Date() },
          { where: { chatId, userId } }
        );

        socket.to(chatId).emit('message:read', {
          chatId,
          userId,
          messageId,
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Handle joining a new chat room
    socket.on('chat:join', (data) => {
      socket.join(data.chatId);
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${userId}`);
      onlineUsers.delete(userId);
      await User.update(
        { isOnline: false, lastSeen: new Date() },
        { where: { id: userId } }
      );
      socket.broadcast.emit('user:offline', { userId });
    });
  });
};

const getOnlineUsers = () => onlineUsers;

module.exports = { setupSocket, getOnlineUsers };
