const express = require('express');
const { query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { User } = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

router.get('/search',
  authenticate,
  query('q').isLength({ min: 1 }).withMessage('Search query required'),
  validate,
  async (req, res) => {
    try {
      const searchQuery = req.query.q;

      const users = await User.findAll({
        where: {
          [Op.and]: [
            { id: { [Op.ne]: req.userId } },
            { isActive: true },
            {
              [Op.or]: [
                { name: { [Op.iLike]: `%${searchQuery}%` } },
                { phone: { [Op.like]: `%${searchQuery}%` } },
              ],
            },
          ],
        },
        attributes: ['id', 'name', 'phone', 'avatar', 'about', 'isOnline', 'lastSeen'],
        limit: 20,
      });

      res.json({ users });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.get('/:userId', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.params.userId, {
      attributes: ['id', 'name', 'phone', 'avatar', 'about', 'isOnline', 'lastSeen', 'isVerified'],
    });

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
