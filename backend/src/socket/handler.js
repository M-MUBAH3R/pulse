const jwt = require('jsonwebtoken');
const config = require('../config/app');
const { User, ChatMember, Message, MessageReaction, Call } = require('../models');
const chatService = require('../services/chatService');

const onlineUsers = new Map();

const setupSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findByPk(decoded.userId);
      if (!user) return next(new Error('User not found'));

      socket.userId = decoded.userId;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;

    // Mark user online
    onlineUsers.set(userId, socket.id);
    await User.update({ isOnline: true, lastSeen: new Date() }, { where: { id: userId } });
    io.emit('user:online', { userId });

    // Join user's chat rooms
    const memberships = await ChatMember.findAll({
      where: { userId },
      attributes: ['chatId'],
    });
    for (const m of memberships) {
      socket.join(m.chatId);
    }

    // Send message
    socket.on('message:send', async (data) => {
      try {
        const { chatId, content, type = 'text', mediaUrl, metadata, replyToId, duration, fileName, fileSize, mimeType, thumbnailUrl } = data;
        const message = await chatService.sendMessage(
          chatId, userId, type, content, mediaUrl, metadata,
          { replyToId, duration, fileName, fileSize, mimeType, thumbnailUrl }
        );
        io.to(chatId).emit('message:new', message);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Edit message
    socket.on('message:edit', async (data) => {
      try {
        const { messageId, content } = data;
        const message = await chatService.editMessage(messageId, userId, content);
        const fullMessage = await Message.findByPk(messageId);
        io.to(fullMessage.chatId).emit('message:edited', message);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Delete message
    socket.on('message:delete', async (data) => {
      try {
        const { messageId, forEveryone } = data;
        const message = await Message.findByPk(messageId);
        const chatId = message.chatId;
        await chatService.deleteMessage(messageId, userId, forEveryone);
        if (forEveryone) {
          io.to(chatId).emit('message:deleted', { messageId, chatId });
        } else {
          socket.emit('message:deleted', { messageId, chatId });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Message reactions
    socket.on('message:react', async (data) => {
      try {
        const { messageId, emoji } = data;
        const result = await chatService.reactToMessage(messageId, userId, emoji);
        const message = await Message.findByPk(messageId);
        io.to(message.chatId).emit('message:reaction', {
          messageId,
          userId,
          userName: socket.user.name,
          emoji,
          action: result.action,
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Typing indicators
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

    // Read receipts
    socket.on('message:read', async (data) => {
      try {
        const { chatId, messageId } = data;
        await ChatMember.update(
          { unreadCount: 0, lastReadAt: new Date() },
          { where: { chatId, userId } }
        );
        if (messageId) {
          await Message.update(
            { status: 'read' },
            { where: { chatId, status: { [require('sequelize').Op.ne]: 'read' } } }
          );
        }
        socket.to(chatId).emit('message:read', { chatId, userId, messageId });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Join chat room
    socket.on('chat:join', (data) => {
      socket.join(data.chatId);
    });

    // Leave chat room
    socket.on('chat:leave', (data) => {
      socket.leave(data.chatId);
    });

    // Call signaling
    socket.on('call:initiate', async (data) => {
      try {
        const { receiverId, type } = data;
        const call = await Call.create({
          callerId: userId,
          receiverId,
          type,
          status: 'ringing',
        });

        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('call:incoming', {
            call: call.toJSON(),
            caller: {
              id: userId,
              name: socket.user.name,
              avatar: socket.user.avatar,
            },
          });
        }

        socket.emit('call:initiated', { call });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('call:answer', async (data) => {
      try {
        const { callId } = data;
        const call = await Call.findByPk(callId);
        if (!call) return;

        await call.update({ status: 'ongoing', startedAt: new Date() });

        const callerSocketId = onlineUsers.get(call.callerId);
        if (callerSocketId) {
          io.to(callerSocketId).emit('call:answered', { callId });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('call:decline', async (data) => {
      try {
        const { callId } = data;
        const call = await Call.findByPk(callId);
        if (!call) return;

        await call.update({ status: 'declined', endedAt: new Date() });

        const callerSocketId = onlineUsers.get(call.callerId);
        if (callerSocketId) {
          io.to(callerSocketId).emit('call:declined', { callId });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('call:end', async (data) => {
      try {
        const { callId } = data;
        const call = await Call.findByPk(callId);
        if (!call) return;

        const endedAt = new Date();
        const duration = call.startedAt
          ? Math.round((endedAt - new Date(call.startedAt)) / 1000)
          : 0;

        await call.update({ status: 'ended', endedAt, duration });

        const otherUserId = call.callerId === userId ? call.receiverId : call.callerId;
        const otherSocketId = onlineUsers.get(otherUserId);
        if (otherSocketId) {
          io.to(otherSocketId).emit('call:ended', { callId, duration });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // WebRTC signaling
    socket.on('webrtc:offer', (data) => {
      const targetSocketId = onlineUsers.get(data.targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:offer', {
          offer: data.offer,
          callId: data.callId,
          fromUserId: userId,
        });
      }
    });

    socket.on('webrtc:answer', (data) => {
      const targetSocketId = onlineUsers.get(data.targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:answer', {
          answer: data.answer,
          callId: data.callId,
          fromUserId: userId,
        });
      }
    });

    socket.on('webrtc:ice-candidate', (data) => {
      const targetSocketId = onlineUsers.get(data.targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:ice-candidate', {
          candidate: data.candidate,
          callId: data.callId,
          fromUserId: userId,
        });
      }
    });

    // Payment notification
    socket.on('payment:sent', (data) => {
      const receiverSocketId = onlineUsers.get(data.receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('payment:received', {
          senderId: userId,
          senderName: socket.user.name,
          amount: data.amount,
          note: data.note,
        });
      }
    });

    // Payment request notification
    socket.on('payment:request', (data) => {
      const payerSocketId = onlineUsers.get(data.payerId);
      if (payerSocketId) {
        io.to(payerSocketId).emit('payment:requested', {
          requesterId: userId,
          requesterName: socket.user.name,
          amount: data.amount,
          note: data.note,
          requestId: data.requestId,
        });
      }
    });

    // Disconnect
    socket.on('disconnect', async () => {
      onlineUsers.delete(userId);
      await User.update(
        { isOnline: false, lastSeen: new Date() },
        { where: { id: userId } }
      );
      io.emit('user:offline', { userId, lastSeen: new Date() });
    });
  });
};

module.exports = { setupSocket };
