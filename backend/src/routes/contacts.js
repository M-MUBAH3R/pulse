const express = require('express');
const { body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { User, Contact } = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const contacts = await Contact.findAll({
      where: { userId: req.userId, isBlocked: false },
      include: [{
        model: User,
        as: 'contactUser',
        attributes: ['id', 'name', 'phone', 'avatar', 'about', 'isOnline', 'lastSeen'],
      }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ contacts });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/add',
  authenticate,
  body('phone').notEmpty().withMessage('Phone number is required'),
  validate,
  async (req, res) => {
    try {
      const { phone, nickname } = req.body;

      const contactUser = await User.findOne({ where: { phone } });
      if (!contactUser) {
        return res.status(404).json({ error: 'User not found with this phone number' });
      }

      if (contactUser.id === req.userId) {
        return res.status(400).json({ error: 'Cannot add yourself as a contact' });
      }

      const existing = await Contact.findOne({
        where: { userId: req.userId, contactId: contactUser.id },
      });

      if (existing) {
        return res.status(409).json({ error: 'Contact already exists' });
      }

      const contact = await Contact.create({
        userId: req.userId,
        contactId: contactUser.id,
        nickname,
      });

      const fullContact = await Contact.findByPk(contact.id, {
        include: [{
          model: User,
          as: 'contactUser',
          attributes: ['id', 'name', 'phone', 'avatar', 'about', 'isOnline', 'lastSeen'],
        }],
      });

      res.status(201).json({ contact: fullContact });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/sync',
  authenticate,
  body('phones').isArray().withMessage('Phone numbers array required'),
  validate,
  async (req, res) => {
    try {
      const { phones } = req.body;

      const users = await User.findAll({
        where: {
          phone: { [Op.in]: phones },
          id: { [Op.ne]: req.userId },
        },
        attributes: ['id', 'name', 'phone', 'avatar', 'about', 'isOnline', 'lastSeen'],
      });

      res.json({ users });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.put('/:contactId/block', authenticate, async (req, res) => {
  try {
    const contact = await Contact.findOne({
      where: { userId: req.userId, contactId: req.params.contactId },
    });

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    await contact.update({ isBlocked: !contact.isBlocked });
    res.json({ contact });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:contactId', authenticate, async (req, res) => {
  try {
    const deleted = await Contact.destroy({
      where: { userId: req.userId, contactId: req.params.contactId },
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({ message: 'Contact removed' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
