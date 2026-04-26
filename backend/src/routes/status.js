const express = require('express');
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const statusService = require('../services/statusService');

const router = express.Router();

router.post('/',
  authenticate,
  body('type').isIn(['text', 'image', 'video']).withMessage('Invalid status type'),
  body('content').optional().isString(),
  body('mediaUrl').optional().isString(),
  body('backgroundColor').optional().isString(),
  body('caption').optional().isString().isLength({ max: 700 }),
  validate,
  async (req, res) => {
    try {
      const { type, content, mediaUrl, thumbnailUrl, backgroundColor, caption } = req.body;
      const status = await statusService.createStatus(
        req.userId, type, content, mediaUrl, thumbnailUrl, backgroundColor, caption
      );
      res.status(201).json({ status });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.get('/mine', authenticate, async (req, res) => {
  try {
    const statuses = await statusService.getMyStatuses(req.userId);
    res.json({ statuses });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/contacts', authenticate, async (req, res) => {
  try {
    const statuses = await statusService.getContactStatuses(req.userId);
    res.json({ statuses });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/:statusId/view',
  authenticate,
  param('statusId').isUUID(),
  validate,
  async (req, res) => {
    try {
      await statusService.viewStatus(req.params.statusId, req.userId);
      res.json({ message: 'Status viewed' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.delete('/:statusId',
  authenticate,
  param('statusId').isUUID(),
  validate,
  async (req, res) => {
    try {
      const result = await statusService.deleteStatus(req.params.statusId, req.userId);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
