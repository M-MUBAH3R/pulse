const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const authService = require('../services/authService');
const { User } = require('../models');

const router = express.Router();

router.post('/send-otp',
  body('phone').notEmpty().withMessage('Phone number is required'),
  validate,
  async (req, res) => {
    try {
      const result = await authService.sendOTP(req.body.phone);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/verify-otp',
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  validate,
  async (req, res) => {
    try {
      const result = await authService.verifyOTP(req.body.phone, req.body.otp);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.put('/profile', authenticate,
  body('name').optional().isLength({ min: 1, max: 100 }),
  body('about').optional().isLength({ max: 500 }),
  validate,
  async (req, res) => {
    try {
      const { name, about, avatar } = req.body;
      const updates = {};
      if (name) updates.name = name;
      if (about !== undefined) updates.about = about;
      if (avatar) updates.avatar = avatar;

      await req.user.update(updates);
      res.json({ user: req.user.toSafeJSON() });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
