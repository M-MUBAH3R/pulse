const express = require('express');
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const chatService = require('../services/chatService');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const chats = await chatService.getChats(req.userId, page);
    res.json({ chats });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/private',
  authenticate,
  body('targetUserId').isUUID().withMessage('Valid target user ID required'),
  validate,
  async (req, res) => {
    try {
      const chat = await chatService.createPrivateChat(req.userId, req.body.targetUserId);
      res.status(201).json({ chat });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/group',
  authenticate,
  body('name').notEmpty().withMessage('Group name is required'),
  body('memberIds').isArray({ min: 1 }).withMessage('At least one member required'),
  validate,
  async (req, res) => {
    try {
      const { name, description, memberIds } = req.body;
      const chat = await chatService.createGroupChat(req.userId, name, description, memberIds);
      res.status(201).json({ chat });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.get('/:chatId/messages',
  authenticate,
  param('chatId').isUUID(),
  validate,
  async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const messages = await chatService.getMessages(req.params.chatId, req.userId, page);
      res.json({ messages });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/:chatId/messages',
  authenticate,
  param('chatId').isUUID(),
  body('content').optional(),
  body('type').optional().isIn(['text', 'image', 'file', 'audio', 'video', 'voice', 'location', 'contact', 'sticker']),
  validate,
  async (req, res) => {
    try {
      const { type = 'text', content, mediaUrl, metadata, replyToId, duration, fileName, fileSize, mimeType, thumbnailUrl } = req.body;
      const message = await chatService.sendMessage(
        req.params.chatId, req.userId, type, content, mediaUrl, metadata,
        { replyToId, duration, fileName, fileSize, mimeType, thumbnailUrl }
      );
      res.status(201).json({ message });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Edit message
router.put('/messages/:messageId',
  authenticate,
  param('messageId').isUUID(),
  body('content').notEmpty().withMessage('Content is required'),
  validate,
  async (req, res) => {
    try {
      const message = await chatService.editMessage(req.params.messageId, req.userId, req.body.content);
      res.json({ message });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Delete message
router.delete('/messages/:messageId',
  authenticate,
  param('messageId').isUUID(),
  validate,
  async (req, res) => {
    try {
      const forEveryone = req.query.forEveryone === 'true';
      const message = await chatService.deleteMessage(req.params.messageId, req.userId, forEveryone);
      res.json({ message });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Forward message
router.post('/messages/:messageId/forward',
  authenticate,
  param('messageId').isUUID(),
  body('toChatId').isUUID().withMessage('Target chat ID required'),
  validate,
  async (req, res) => {
    try {
      const message = await chatService.forwardMessage(
        req.params.messageId, req.body.toChatId, req.userId
      );
      res.status(201).json({ message });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// React to message
router.post('/messages/:messageId/react',
  authenticate,
  param('messageId').isUUID(),
  body('emoji').notEmpty().withMessage('Emoji required'),
  validate,
  async (req, res) => {
    try {
      const result = await chatService.reactToMessage(
        req.params.messageId, req.userId, req.body.emoji
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Star message
router.post('/messages/:messageId/star',
  authenticate,
  param('messageId').isUUID(),
  validate,
  async (req, res) => {
    try {
      const result = await chatService.starMessage(req.params.messageId, req.userId);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Group admin routes
router.post('/:chatId/members',
  authenticate,
  param('chatId').isUUID(),
  body('memberIds').isArray({ min: 1 }),
  validate,
  async (req, res) => {
    try {
      const result = await chatService.addGroupMembers(
        req.params.chatId, req.userId, req.body.memberIds
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.delete('/:chatId/members/:memberId',
  authenticate,
  async (req, res) => {
    try {
      const result = await chatService.removeGroupMember(
        req.params.chatId, req.userId, req.params.memberId
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/:chatId/members/:memberId/promote',
  authenticate,
  async (req, res) => {
    try {
      const result = await chatService.promoteToAdmin(
        req.params.chatId, req.userId, req.params.memberId
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.put('/:chatId/info',
  authenticate,
  param('chatId').isUUID(),
  validate,
  async (req, res) => {
    try {
      const result = await chatService.updateGroupInfo(
        req.params.chatId, req.userId, req.body
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/:chatId/leave',
  authenticate,
  param('chatId').isUUID(),
  validate,
  async (req, res) => {
    try {
      const result = await chatService.leaveGroup(req.params.chatId, req.userId);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/:chatId/mute',
  authenticate,
  param('chatId').isUUID(),
  validate,
  async (req, res) => {
    try {
      const result = await chatService.muteChat(req.params.chatId, req.userId);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
