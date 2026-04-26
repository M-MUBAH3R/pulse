const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const authService = require('../services/authService');
const { User, AuditLog } = require('../models');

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
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await authService.verifyOTP(req.body.phone, req.body.otp);

      await AuditLog.create({
        userId: result.user.id,
        action: 'login',
        resource: 'auth',
        ipAddress,
        userAgent: req.headers['user-agent'],
        status: 'success',
      });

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

// Privacy settings
router.put('/privacy', authenticate,
  body('privacyLastSeen').optional().isIn(['everyone', 'contacts', 'nobody']),
  body('privacyProfilePhoto').optional().isIn(['everyone', 'contacts', 'nobody']),
  body('privacyAbout').optional().isIn(['everyone', 'contacts', 'nobody']),
  body('privacyReadReceipts').optional().isBoolean(),
  validate,
  async (req, res) => {
    try {
      const updates = {};
      const fields = ['privacyLastSeen', 'privacyProfilePhoto', 'privacyAbout', 'privacyReadReceipts'];
      for (const field of fields) {
        if (req.body[field] !== undefined) updates[field] = req.body[field];
      }
      await req.user.update(updates);
      res.json({ user: req.user.toSafeJSON() });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Push notifications
router.put('/push-token', authenticate,
  body('token').notEmpty().withMessage('Push token is required'),
  validate,
  async (req, res) => {
    try {
      await req.user.update({
        pushToken: req.body.token,
        notificationsEnabled: true,
      });
      res.json({ message: 'Push token updated' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Biometric auth
router.post('/biometric/enable', authenticate,
  body('publicKey').notEmpty().withMessage('Public key required'),
  validate,
  async (req, res) => {
    try {
      await req.user.update({
        biometricEnabled: true,
        biometricPublicKey: req.body.publicKey,
      });
      res.json({ message: 'Biometric authentication enabled' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/biometric/disable', authenticate, async (req, res) => {
  try {
    await req.user.update({
      biometricEnabled: false,
      biometricPublicKey: null,
    });
    res.json({ message: 'Biometric authentication disabled' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Change PIN
router.put('/pin', authenticate,
  body('currentPin').optional(),
  body('newPin').isLength({ min: 4, max: 6 }).isNumeric().withMessage('PIN must be 4-6 digits'),
  validate,
  async (req, res) => {
    try {
      if (req.user.pin) {
        if (!req.body.currentPin) {
          return res.status(400).json({ error: 'Current PIN is required' });
        }
        const valid = await req.user.verifyPin(req.body.currentPin);
        if (!valid) {
          return res.status(400).json({ error: 'Current PIN is incorrect' });
        }
      }
      await req.user.update({ pin: req.body.newPin });

      await AuditLog.create({
        userId: req.userId,
        action: 'pin_changed',
        resource: 'auth',
        status: 'success',
      });

      res.json({ message: 'PIN updated successfully' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
