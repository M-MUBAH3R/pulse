const express = require('express');
const { body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const walletService = require('../services/walletService');

const router = express.Router();

router.get('/balance', authenticate, async (req, res) => {
  try {
    const balance = await walletService.getBalance(req.userId);
    res.json(balance);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/send',
  authenticate,
  body('receiverId').isUUID().withMessage('Valid receiver ID required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('note').optional().isString(),
  validate,
  async (req, res) => {
    try {
      const { receiverId, amount, note } = req.body;
      const transaction = await walletService.sendMoney(req.userId, receiverId, amount, note);
      res.json({ transaction });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.get('/transactions', authenticate, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const transactions = await walletService.getTransactions(req.userId, page);
    res.json({ transactions });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/deposit',
  authenticate,
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  validate,
  async (req, res) => {
    try {
      const { amount } = req.body;
      const result = await walletService.deposit(req.userId, amount);
      res.json({
        balance: parseFloat(result.wallet.balance),
        transaction: result.transaction,
      });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
