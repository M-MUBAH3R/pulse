const { Op } = require('sequelize');
const { Chat, ChatMember, Message, User, sequelize } = require('../models');
const { paginate } = require('../utils/helpers');

const getChats = async (userId, page = 1) => {
  const { offset, limit } = paginate(page);

  const memberChats = await ChatMember.findAll({
    where: { userId },
    attributes: ['chatId'],
  });

  const chatIds = memberChats.map(m => m.chatId);

  const chats = await Chat.findAll({
    where: { id: chatIds },
    include: [
      {
        model: ChatMember,
        include: [{
          model: User,
          attributes: ['id', 'name', 'avatar', 'isOnline', 'lastSeen'],
        }],
      },
      {
        model: Message,
        limit: 1,
        order: [['createdAt', 'DESC']],
        include: [{
          model: User,
          as: 'sender',
          attributes: ['id', 'name'],
        }],
      },
    ],
    order: [['lastMessageAt', 'DESC']],
    offset,
    limit,
  });

  return chats.map(chat => {
    const chatData = chat.toJSON();
    if (chat.type === 'private') {
      const otherMember = chatData.ChatMembers.find(m => m.userId !== userId);
      if (otherMember && otherMember.User) {
        chatData.displayName = otherMember.User.name;
        chatData.displayAvatar = otherMember.User.avatar;
        chatData.isOnline = otherMember.User.isOnline;
      }
    } else {
      chatData.displayName = chatData.name;
      chatData.displayAvatar = chatData.avatar;
    }
    chatData.lastMessage = chatData.Messages?.[0] || null;
    const myMembership = chatData.ChatMembers.find(m => m.userId === userId);
    chatData.unreadCount = myMembership?.unreadCount || 0;
    return chatData;
  });
};

const createPrivateChat = async (userId, targetUserId) => {
  const existingMemberships = await ChatMember.findAll({
    where: { userId: [userId, targetUserId] },
    attributes: ['chatId', 'userId'],
  });

  const chatCountMap = {};
  for (const m of existingMemberships) {
    chatCountMap[m.chatId] = (chatCountMap[m.chatId] || 0) + 1;
  }
  const existingChatId = Object.keys(chatCountMap).find(id => chatCountMap[id] === 2);

  if (existingChatId) {
    const existingChat = await Chat.findByPk(existingChatId);
    if (existingChat && existingChat.type === 'private') {
      return existingChat;
    }
  }

  const chat = await sequelize.transaction(async (t) => {
    const newChat = await Chat.create({ type: 'private', createdBy: userId }, { transaction: t });

    await ChatMember.bulkCreate([
      { chatId: newChat.id, userId, role: 'admin' },
      { chatId: newChat.id, userId: targetUserId, role: 'admin' },
    ], { transaction: t });

    return newChat;
  });

  return chat;
};

const createGroupChat = async (userId, name, description, memberIds) => {
  const chat = await sequelize.transaction(async (t) => {
    const newChat = await Chat.create(
      { type: 'group', name, description, createdBy: userId },
      { transaction: t }
    );

    const allMembers = [userId, ...memberIds.filter(id => id !== userId)];
    await ChatMember.bulkCreate(
      allMembers.map((id, index) => ({
        chatId: newChat.id,
        userId: id,
        role: index === 0 ? 'admin' : 'member',
      })),
      { transaction: t }
    );

    return newChat;
  });

  return chat;
};

const getMessages = async (chatId, userId, page = 1) => {
  const member = await ChatMember.findOne({
    where: { chatId, userId },
  });

  if (!member) {
    throw new Error('Not a member of this chat');
  }

  const { offset, limit } = paginate(page, 50);

  const messages = await Message.findAll({
    where: { chatId, isDeleted: false },
    include: [{
      model: User,
      as: 'sender',
      attributes: ['id', 'name', 'avatar'],
    }],
    order: [['createdAt', 'DESC']],
    offset,
    limit,
  });

  await ChatMember.update(
    { unreadCount: 0, lastReadAt: new Date() },
    { where: { chatId, userId } }
  );

  return messages.reverse();
};

const sendMessage = async (chatId, senderId, type, content, mediaUrl, metadata) => {
  const member = await ChatMember.findOne({
    where: { chatId, userId: senderId },
  });

  if (!member) {
    throw new Error('Not a member of this chat');
  }

  const message = await Message.create({
    chatId,
    senderId,
    type,
    content,
    mediaUrl,
    metadata,
  });

  await Chat.update(
    { lastMessageAt: new Date() },
    { where: { id: chatId } }
  );

  await ChatMember.increment('unreadCount', {
    by: 1,
    where: { chatId, userId: { [Op.ne]: senderId } },
  });

  const fullMessage = await Message.findByPk(message.id, {
    include: [{
      model: User,
      as: 'sender',
      attributes: ['id', 'name', 'avatar'],
    }],
  });

  return fullMessage;
};

module.exports = {
  getChats,
  createPrivateChat,
  createGroupChat,
  getMessages,
  sendMessage,
};
