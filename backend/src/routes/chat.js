const express = require('express');
const { body, param, query } = require('express-validator');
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
  body('type').optional().isIn(['text', 'image', 'file', 'audio', 'video']),
  validate,
  async (req, res) => {
    try {
      const { type = 'text', content, mediaUrl, metadata } = req.body;
      const message = await chatService.sendMessage(
        req.params.chatId, req.userId, type, content, mediaUrl, metadata
      );
      res.status(201).json({ message });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
