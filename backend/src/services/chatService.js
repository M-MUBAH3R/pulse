const { Op } = require('sequelize');
const { Chat, ChatMember, Message, MessageReaction, User, sequelize } = require('../models');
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
        where: { isDeleted: false },
        required: false,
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
      chatData.memberCount = chatData.ChatMembers.length;
    }
    chatData.lastMessage = chatData.Messages?.[0] || null;
    const myMembership = chatData.ChatMembers.find(m => m.userId === userId);
    chatData.unreadCount = myMembership?.unreadCount || 0;
    chatData.isMuted = myMembership?.isMuted || false;
    chatData.myRole = myMembership?.role || 'member';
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

    // System message for group creation
    await Message.create({
      chatId: newChat.id,
      senderId: userId,
      type: 'system',
      content: 'Group created',
    }, { transaction: t });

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
    where: {
      chatId,
      [Op.or]: [
        { isDeleted: false },
        { deletedForEveryone: true },
      ],
    },
    include: [
      {
        model: User,
        as: 'sender',
        attributes: ['id', 'name', 'avatar'],
      },
      {
        model: Message,
        as: 'replyTo',
        attributes: ['id', 'content', 'type', 'senderId'],
        include: [{
          model: User,
          as: 'sender',
          attributes: ['id', 'name'],
        }],
      },
      {
        model: MessageReaction,
        as: 'reactions',
        include: [{
          model: User,
          attributes: ['id', 'name'],
        }],
      },
    ],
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

const sendMessage = async (chatId, senderId, type, content, mediaUrl, metadata, options = {}) => {
  const member = await ChatMember.findOne({
    where: { chatId, userId: senderId },
  });

  if (!member) {
    throw new Error('Not a member of this chat');
  }

  // Check disappearing messages setting
  const chat = await Chat.findByPk(chatId);
  let disappearsAt = null;
  if (chat && chat.disappearingDuration) {
    disappearsAt = new Date(Date.now() + chat.disappearingDuration * 1000);
  }

  const messageData = {
    chatId,
    senderId,
    type,
    content,
    mediaUrl,
    metadata,
    replyToId: options.replyToId || null,
    isForwarded: options.isForwarded || false,
    forwardedFromId: options.forwardedFromId || null,
    disappearsAt,
    duration: options.duration || null,
    fileName: options.fileName || null,
    fileSize: options.fileSize || null,
    mimeType: options.mimeType || null,
    thumbnailUrl: options.thumbnailUrl || null,
  };

  const message = await Message.create(messageData);

  await Chat.update(
    { lastMessageAt: new Date() },
    { where: { id: chatId } }
  );

  await ChatMember.increment('unreadCount', {
    by: 1,
    where: { chatId, userId: { [Op.ne]: senderId } },
  });

  const fullMessage = await Message.findByPk(message.id, {
    include: [
      {
        model: User,
        as: 'sender',
        attributes: ['id', 'name', 'avatar'],
      },
      {
        model: Message,
        as: 'replyTo',
        attributes: ['id', 'content', 'type', 'senderId'],
        include: [{
          model: User,
          as: 'sender',
          attributes: ['id', 'name'],
        }],
      },
    ],
  });

  return fullMessage;
};

// Edit message
const editMessage = async (messageId, userId, newContent) => {
  const message = await Message.findByPk(messageId);
  if (!message) throw new Error('Message not found');
  if (message.senderId !== userId) throw new Error('Cannot edit others messages');
  if (message.type !== 'text') throw new Error('Only text messages can be edited');

  const timeDiff = Date.now() - new Date(message.createdAt).getTime();
  if (timeDiff > 15 * 60 * 1000) {
    throw new Error('Message can only be edited within 15 minutes');
  }

  await message.update({
    content: newContent,
    isEdited: true,
    editedAt: new Date(),
  });

  return message;
};

// Delete message
const deleteMessage = async (messageId, userId, forEveryone = false) => {
  const message = await Message.findByPk(messageId);
  if (!message) throw new Error('Message not found');

  if (forEveryone) {
    if (message.senderId !== userId) throw new Error('Only sender can delete for everyone');
    const timeDiff = Date.now() - new Date(message.createdAt).getTime();
    if (timeDiff > 60 * 60 * 1000) {
      throw new Error('Message can only be deleted for everyone within 1 hour');
    }
    await message.update({ deletedForEveryone: true, content: 'This message was deleted' });
  } else {
    await message.update({ isDeleted: true });
  }

  return message;
};

// Forward message
const forwardMessage = async (messageId, toChatId, userId) => {
  const original = await Message.findByPk(messageId);
  if (!original) throw new Error('Message not found');

  const forwarded = await sendMessage(
    toChatId, userId, original.type, original.content, original.mediaUrl, original.metadata,
    { isForwarded: true, forwardedFromId: original.id }
  );

  return forwarded;
};

// React to message
const reactToMessage = async (messageId, userId, emoji) => {
  const message = await Message.findByPk(messageId);
  if (!message) throw new Error('Message not found');

  const existing = await MessageReaction.findOne({
    where: { messageId, userId, emoji },
  });

  if (existing) {
    await existing.destroy();
    return { action: 'removed', emoji };
  }

  await MessageReaction.create({ messageId, userId, emoji });
  return { action: 'added', emoji };
};

// Star message
const starMessage = async (messageId, userId) => {
  const message = await Message.findByPk(messageId);
  if (!message) throw new Error('Message not found');

  await message.update({ isStarred: !message.isStarred });
  return { starred: message.isStarred };
};

// Group admin controls
const addGroupMembers = async (chatId, adminId, memberIds) => {
  const adminMember = await ChatMember.findOne({
    where: { chatId, userId: adminId, role: 'admin' },
  });
  if (!adminMember) throw new Error('Only admins can add members');

  const chat = await Chat.findByPk(chatId);
  if (chat.type !== 'group') throw new Error('Not a group chat');

  const newMembers = memberIds.map(id => ({
    chatId,
    userId: id,
    role: 'member',
  }));

  await ChatMember.bulkCreate(newMembers, {
    ignoreDuplicates: true,
  });

  // System message
  const addedUsers = await User.findAll({
    where: { id: memberIds },
    attributes: ['name'],
  });
  const names = addedUsers.map(u => u.name).join(', ');

  await Message.create({
    chatId,
    senderId: adminId,
    type: 'system',
    content: `${names} added to group`,
  });

  return { message: 'Members added' };
};

const removeGroupMember = async (chatId, adminId, memberId) => {
  const adminMember = await ChatMember.findOne({
    where: { chatId, userId: adminId, role: 'admin' },
  });
  if (!adminMember) throw new Error('Only admins can remove members');

  if (adminId === memberId) throw new Error('Cannot remove yourself');

  await ChatMember.destroy({
    where: { chatId, userId: memberId },
  });

  const removedUser = await User.findByPk(memberId, { attributes: ['name'] });

  await Message.create({
    chatId,
    senderId: adminId,
    type: 'system',
    content: `${removedUser?.name || 'User'} was removed`,
  });

  return { message: 'Member removed' };
};

const promoteToAdmin = async (chatId, adminId, memberId) => {
  const adminMember = await ChatMember.findOne({
    where: { chatId, userId: adminId, role: 'admin' },
  });
  if (!adminMember) throw new Error('Only admins can promote members');

  await ChatMember.update(
    { role: 'admin' },
    { where: { chatId, userId: memberId } }
  );

  const promotedUser = await User.findByPk(memberId, { attributes: ['name'] });

  await Message.create({
    chatId,
    senderId: adminId,
    type: 'system',
    content: `${promotedUser?.name || 'User'} is now an admin`,
  });

  return { message: 'Member promoted to admin' };
};

const updateGroupInfo = async (chatId, adminId, updates) => {
  const adminMember = await ChatMember.findOne({
    where: { chatId, userId: adminId, role: 'admin' },
  });
  if (!adminMember) throw new Error('Only admins can update group info');

  const allowed = {};
  if (updates.name) allowed.name = updates.name;
  if (updates.description !== undefined) allowed.description = updates.description;
  if (updates.avatar) allowed.avatar = updates.avatar;

  await Chat.update(allowed, { where: { id: chatId } });
  return { message: 'Group updated' };
};

const leaveGroup = async (chatId, userId) => {
  const member = await ChatMember.findOne({
    where: { chatId, userId },
  });
  if (!member) throw new Error('Not a member of this chat');

  await member.destroy();

  const user = await User.findByPk(userId, { attributes: ['name'] });

  await Message.create({
    chatId,
    senderId: userId,
    type: 'system',
    content: `${user?.name || 'User'} left the group`,
  });

  return { message: 'Left group' };
};

const muteChat = async (chatId, userId) => {
  const member = await ChatMember.findOne({
    where: { chatId, userId },
  });
  if (!member) throw new Error('Not a member of this chat');

  await member.update({ isMuted: !member.isMuted });
  return { muted: member.isMuted };
};

module.exports = {
  getChats,
  createPrivateChat,
  createGroupChat,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  forwardMessage,
  reactToMessage,
  starMessage,
  addGroupMembers,
  removeGroupMember,
  promoteToAdmin,
  updateGroupInfo,
  leaveGroup,
  muteChat,
};
