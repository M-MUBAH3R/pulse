const express = require('express');
const { body, query } = require('express-validator');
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

router.post('/setup-pin',
  authenticate,
  body('pin').isLength({ min: 4, max: 6 }).isNumeric().withMessage('PIN must be 4-6 digits'),
  validate,
  async (req, res) => {
    try {
      const result = await walletService.setupWalletPin(req.userId, req.body.pin);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/send',
  authenticate,
  body('receiverId').isUUID().withMessage('Valid receiver ID required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('note').optional().isString().isLength({ max: 500 }),
  body('pin').optional().isString(),
  validate,
  async (req, res) => {
    try {
      const { receiverId, amount, note, pin } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const deviceInfo = req.headers['user-agent'];
      const transaction = await walletService.sendMoney(
        req.userId, receiverId, amount, note, pin, ipAddress, deviceInfo
      );
      res.json({ transaction });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.get('/transactions', authenticate, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const filters = {
      type: req.query.type,
      status: req.query.status,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    };
    const result = await walletService.getTransactions(req.userId, page, filters);
    res.json(result);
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
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await walletService.deposit(req.userId, req.body.amount, ipAddress);
      res.json({
        balance: parseFloat(result.wallet.balance),
        transaction: result.transaction,
      });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Payment Requests
router.post('/request',
  authenticate,
  body('payerId').isUUID().withMessage('Valid payer ID required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('note').optional().isString().isLength({ max: 500 }),
  validate,
  async (req, res) => {
    try {
      const { payerId, amount, note } = req.body;
      const request = await walletService.createPaymentRequest(req.userId, payerId, amount, note);
      res.status(201).json({ request });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.get('/requests', authenticate, async (req, res) => {
  try {
    const type = req.query.type || 'received';
    const page = parseInt(req.query.page) || 1;
    const requests = await walletService.getPaymentRequests(req.userId, type, page);
    res.json({ requests });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/requests/:requestId/respond',
  authenticate,
  body('action').isIn(['accept', 'decline']).withMessage('Action must be accept or decline'),
  body('pin').optional().isString(),
  validate,
  async (req, res) => {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await walletService.respondToPaymentRequest(
        req.params.requestId, req.userId, req.body.action, req.body.pin, ipAddress
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Account Statement
router.get('/statement', authenticate, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate required' });
    }
    const statement = await walletService.getStatement(req.userId, startDate, endDate);
    res.json(statement);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Freeze wallet
router.post('/freeze', authenticate, async (req, res) => {
  try {
    const result = await walletService.freezeWallet(req.userId, req.body.reason);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update limits
router.put('/limits',
  authenticate,
  body('dailyLimit').optional().isFloat({ min: 100 }),
  body('perTransactionLimit').optional().isFloat({ min: 10 }),
  validate,
  async (req, res) => {
    try {
      const wallet = await walletService.updateLimits(
        req.userId, req.body.dailyLimit, req.body.perTransactionLimit
      );
      res.json({ dailyLimit: wallet.dailyLimit, perTransactionLimit: wallet.perTransactionLimit });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
