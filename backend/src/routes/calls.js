const express = require('express');
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { Call, User } = require('../models');
const { Op } = require('sequelize');
const { paginate } = require('../utils/helpers');

const router = express.Router();

router.post('/initiate',
  authenticate,
  body('receiverId').isUUID().withMessage('Valid receiver ID required'),
  body('type').isIn(['voice', 'video']).withMessage('Type must be voice or video'),
  validate,
  async (req, res) => {
    try {
      const { receiverId, type } = req.body;

      const receiver = await User.findByPk(receiverId);
      if (!receiver) return res.status(404).json({ error: 'User not found' });

      const call = await Call.create({
        callerId: req.userId,
        receiverId,
        type,
        status: 'ringing',
      });

      res.status(201).json({ call });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.put('/:callId/answer', authenticate, async (req, res) => {
  try {
    const call = await Call.findByPk(req.params.callId);
    if (!call) return res.status(404).json({ error: 'Call not found' });
    if (call.receiverId !== req.userId) return res.status(403).json({ error: 'Unauthorized' });

    await call.update({ status: 'ongoing', startedAt: new Date() });
    res.json({ call });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:callId/decline', authenticate, async (req, res) => {
  try {
    const call = await Call.findByPk(req.params.callId);
    if (!call) return res.status(404).json({ error: 'Call not found' });
    if (call.receiverId !== req.userId) return res.status(403).json({ error: 'Unauthorized' });

    await call.update({ status: 'declined', endedAt: new Date() });
    res.json({ call });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:callId/end', authenticate, async (req, res) => {
  try {
    const call = await Call.findByPk(req.params.callId);
    if (!call) return res.status(404).json({ error: 'Call not found' });
    if (call.callerId !== req.userId && call.receiverId !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const endedAt = new Date();
    const duration = call.startedAt
      ? Math.round((endedAt - new Date(call.startedAt)) / 1000)
      : 0;

    await call.update({ status: 'ended', endedAt, duration });
    res.json({ call });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/history', authenticate, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const { offset, limit } = paginate(page);

    const calls = await Call.findAll({
      where: {
        [Op.or]: [
          { callerId: req.userId },
          { receiverId: req.userId },
        ],
      },
      include: [
        { model: User, as: 'caller', attributes: ['id', 'name', 'avatar', 'phone'] },
        { model: User, as: 'receiver', attributes: ['id', 'name', 'avatar', 'phone'] },
      ],
      order: [['createdAt', 'DESC']],
      offset,
      limit,
    });

    res.json({
      calls: calls.map(call => {
        const data = call.toJSON();
        data.direction = data.callerId === req.userId ? 'outgoing' : 'incoming';
        return data;
      }),
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
