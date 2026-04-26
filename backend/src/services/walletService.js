const { Wallet, Transaction, User, PaymentRequest, AuditLog, sequelize } = require('../models');
const { Op } = require('sequelize');
const { generateReference, paginate } = require('../utils/helpers');
const { analyzeTransaction } = require('./fraudService');

const getWallet = async (userId) => {
  let wallet = await Wallet.findOne({ where: { userId } });
  if (!wallet) {
    wallet = await Wallet.create({ userId, balance: 0 });
  }
  return wallet;
};

const getBalance = async (userId) => {
  const wallet = await getWallet(userId);
  return {
    balance: parseFloat(wallet.balance),
    currency: wallet.currency,
    dailyLimit: parseFloat(wallet.dailyLimit),
    perTransactionLimit: parseFloat(wallet.perTransactionLimit),
    dailySpent: parseFloat(wallet.dailySpent),
    tier: wallet.tier,
    isFrozen: wallet.isFrozen,
    hasPin: !!wallet.pinHash,
  };
};

const setupWalletPin = async (userId, pin) => {
  const wallet = await getWallet(userId);
  await wallet.update({ pinHash: pin });

  await AuditLog.create({
    userId,
    action: 'wallet_pin_setup',
    resource: 'wallet',
    resourceId: wallet.id,
    status: 'success',
  });

  return { message: 'Wallet PIN set successfully' };
};

const verifyWalletPin = async (wallet, pin) => {
  if (!wallet.pinHash) return true;
  const isValid = await wallet.verifyPin(pin);
  if (!isValid) {
    throw new Error('Invalid wallet PIN');
  }
  return true;
};

const sendMoney = async (senderId, receiverId, amount, note, pin, ipAddress, deviceInfo) => {
  if (senderId === receiverId) {
    throw new Error('Cannot send money to yourself');
  }

  if (amount <= 0) {
    throw new Error('Amount must be greater than 0');
  }

  const receiver = await User.findByPk(receiverId);
  if (!receiver) {
    throw new Error('Recipient not found');
  }

  // Fraud analysis
  const fraudResult = await analyzeTransaction(senderId, receiverId, amount);
  if (fraudResult.shouldBlock) {
    await AuditLog.create({
      userId: senderId,
      action: 'transaction_blocked',
      resource: 'wallet',
      details: { amount, receiverId, fraudScore: fraudResult.fraudScore, flags: fraudResult.flags },
      ipAddress,
      status: 'suspicious',
    });
    throw new Error('Transaction blocked for security. Please contact support.');
  }

  const result = await sequelize.transaction(async (t) => {
    const senderWallet = await Wallet.findOne({
      where: { userId: senderId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!senderWallet) throw new Error('Wallet not found');
    if (senderWallet.isFrozen) throw new Error('Your wallet is frozen. Contact support.');
    if (!senderWallet.isActive) throw new Error('Your wallet is inactive');

    // Verify PIN
    await verifyWalletPin(senderWallet, pin);

    // Check limits
    if (!senderWallet.checkTransactionLimit(amount)) {
      throw new Error(`Amount exceeds per-transaction limit of $${senderWallet.perTransactionLimit}`);
    }
    if (!senderWallet.checkDailyLimit(amount)) {
      throw new Error(`Amount exceeds daily spending limit of $${senderWallet.dailyLimit}`);
    }

    if (parseFloat(senderWallet.balance) < amount) {
      throw new Error('Insufficient balance');
    }

    let receiverWallet = await Wallet.findOne({
      where: { userId: receiverId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!receiverWallet) {
      receiverWallet = await Wallet.create(
        { userId: receiverId, balance: 0 },
        { transaction: t }
      );
    }

    // Update balances
    const newSenderBalance = parseFloat(senderWallet.balance) - amount;
    const now = new Date();
    const resetAt = new Date(senderWallet.dailySpentResetAt);
    const dailySpent = now.toDateString() === resetAt.toDateString()
      ? parseFloat(senderWallet.dailySpent) + amount
      : amount;

    await senderWallet.update({
      balance: newSenderBalance,
      dailySpent,
      dailySpentResetAt: now.toDateString() !== resetAt.toDateString() ? now : senderWallet.dailySpentResetAt,
      lastTransactionAt: now,
    }, { transaction: t });

    await receiverWallet.update({
      balance: parseFloat(receiverWallet.balance) + amount,
      lastTransactionAt: now,
    }, { transaction: t });

    const transaction = await Transaction.create({
      senderId,
      receiverId,
      amount,
      type: 'transfer',
      status: 'completed',
      note,
      reference: generateReference(),
      flagged: fraudResult.isFlagged,
      flagReason: fraudResult.isFlagged ? fraudResult.flagReason : null,
      ipAddress,
      deviceInfo,
      completedAt: now,
    }, { transaction: t });

    return transaction;
  });

  // Audit log
  await AuditLog.create({
    userId: senderId,
    action: 'money_sent',
    resource: 'transaction',
    resourceId: result.id,
    details: { amount, receiverId, reference: result.reference },
    ipAddress,
    status: fraudResult.isFlagged ? 'suspicious' : 'success',
  });

  return result;
};

const getTransactions = async (userId, page = 1, filters = {}) => {
  const { offset, limit } = paginate(page);

  const where = {
    [Op.or]: [
      { senderId: userId },
      { receiverId: userId },
    ],
  };

  if (filters.type) where.type = filters.type;
  if (filters.status) where.status = filters.status;
  if (filters.startDate && filters.endDate) {
    where.createdAt = {
      [Op.between]: [new Date(filters.startDate), new Date(filters.endDate)],
    };
  }

  const { count, rows: transactions } = await Transaction.findAndCountAll({
    where,
    include: [
      { model: User, as: 'sender', attributes: ['id', 'name', 'avatar', 'phone'] },
      { model: User, as: 'receiver', attributes: ['id', 'name', 'avatar', 'phone'] },
    ],
    order: [['createdAt', 'DESC']],
    offset,
    limit,
  });

  return {
    transactions: transactions.map(txn => {
      const data = txn.toJSON();
      data.direction = data.senderId === userId ? 'sent' : 'received';
      return data;
    }),
    total: count,
    page,
    totalPages: Math.ceil(count / limit),
  };
};

const deposit = async (userId, amount, ipAddress) => {
  if (amount <= 0) throw new Error('Amount must be greater than 0');

  const result = await sequelize.transaction(async (t) => {
    let wallet = await Wallet.findOne({
      where: { userId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!wallet) {
      wallet = await Wallet.create({ userId, balance: 0 }, { transaction: t });
    }

    await wallet.update({
      balance: parseFloat(wallet.balance) + amount,
      lastTransactionAt: new Date(),
    }, { transaction: t });

    const transaction = await Transaction.create({
      senderId: userId,
      receiverId: userId,
      amount,
      type: 'deposit',
      status: 'completed',
      note: 'Deposit to wallet',
      reference: generateReference(),
      ipAddress,
      completedAt: new Date(),
    }, { transaction: t });

    return { wallet, transaction };
  });

  await AuditLog.create({
    userId,
    action: 'deposit',
    resource: 'transaction',
    resourceId: result.transaction.id,
    details: { amount },
    ipAddress,
    status: 'success',
  });

  return result;
};

// Payment Requests
const createPaymentRequest = async (requesterId, payerId, amount, note) => {
  if (requesterId === payerId) throw new Error('Cannot request money from yourself');
  if (amount <= 0) throw new Error('Amount must be greater than 0');

  const payer = await User.findByPk(payerId);
  if (!payer) throw new Error('User not found');

  const request = await PaymentRequest.create({
    requesterId,
    payerId,
    amount,
    note,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return request;
};

const respondToPaymentRequest = async (requestId, payerId, action, pin, ipAddress) => {
  const request = await PaymentRequest.findByPk(requestId, {
    include: [
      { model: User, as: 'requester', attributes: ['id', 'name'] },
    ],
  });

  if (!request) throw new Error('Payment request not found');
  if (request.payerId !== payerId) throw new Error('Unauthorized');
  if (request.status !== 'pending') throw new Error('Request already processed');
  if (request.expiresAt && new Date() > request.expiresAt) {
    await request.update({ status: 'expired' });
    throw new Error('Payment request has expired');
  }

  if (action === 'decline') {
    await request.update({ status: 'declined' });
    return { message: 'Payment request declined' };
  }

  if (action === 'accept') {
    const transaction = await sendMoney(
      payerId, request.requesterId, parseFloat(request.amount),
      request.note || `Payment for request #${requestId.slice(0, 8)}`,
      pin, ipAddress
    );
    await request.update({ status: 'accepted', transactionId: transaction.id });
    return { message: 'Payment sent', transaction };
  }

  throw new Error('Invalid action');
};

const getPaymentRequests = async (userId, type = 'received', page = 1) => {
  const { offset, limit } = paginate(page);

  const where = type === 'received'
    ? { payerId: userId }
    : { requesterId: userId };

  const requests = await PaymentRequest.findAll({
    where,
    include: [
      { model: User, as: 'requester', attributes: ['id', 'name', 'avatar', 'phone'] },
      { model: User, as: 'payer', attributes: ['id', 'name', 'avatar', 'phone'] },
    ],
    order: [['createdAt', 'DESC']],
    offset,
    limit,
  });

  return requests;
};

// Account statement
const getStatement = async (userId, startDate, endDate) => {
  const transactions = await Transaction.findAll({
    where: {
      [Op.or]: [{ senderId: userId }, { receiverId: userId }],
      createdAt: { [Op.between]: [new Date(startDate), new Date(endDate)] },
      status: 'completed',
    },
    include: [
      { model: User, as: 'sender', attributes: ['id', 'name', 'phone'] },
      { model: User, as: 'receiver', attributes: ['id', 'name', 'phone'] },
    ],
    order: [['createdAt', 'ASC']],
  });

  let runningBalance = 0;
  const wallet = await getWallet(userId);

  // Calculate opening balance by reversing all transactions
  let totalIn = 0;
  let totalOut = 0;
  const statement = transactions.map(txn => {
    const data = txn.toJSON();
    data.direction = data.senderId === userId ? 'sent' : 'received';
    if (data.direction === 'received') {
      totalIn += parseFloat(data.amount);
    } else {
      totalOut += parseFloat(data.amount);
    }
    return data;
  });

  return {
    period: { startDate, endDate },
    currentBalance: parseFloat(wallet.balance),
    totalIncoming: totalIn,
    totalOutgoing: totalOut,
    netChange: totalIn - totalOut,
    transactionCount: statement.length,
    transactions: statement,
  };
};

// Freeze/unfreeze wallet
const freezeWallet = async (userId, reason) => {
  const wallet = await getWallet(userId);
  await wallet.update({ isFrozen: true });

  await AuditLog.create({
    userId,
    action: 'wallet_frozen',
    resource: 'wallet',
    resourceId: wallet.id,
    details: { reason },
    status: 'success',
  });

  return { message: 'Wallet frozen successfully' };
};

const unfreezeWallet = async (userId) => {
  const wallet = await getWallet(userId);
  await wallet.update({ isFrozen: false });

  await AuditLog.create({
    userId,
    action: 'wallet_unfrozen',
    resource: 'wallet',
    resourceId: wallet.id,
    status: 'success',
  });

  return { message: 'Wallet unfrozen successfully' };
};

// Update transaction limits
const updateLimits = async (userId, dailyLimit, perTransactionLimit) => {
  const wallet = await getWallet(userId);
  const updates = {};
  if (dailyLimit !== undefined) updates.dailyLimit = dailyLimit;
  if (perTransactionLimit !== undefined) updates.perTransactionLimit = perTransactionLimit;

  await wallet.update(updates);
  return wallet;
};

module.exports = {
  getWallet,
  getBalance,
  setupWalletPin,
  sendMoney,
  getTransactions,
  deposit,
  createPaymentRequest,
  respondToPaymentRequest,
  getPaymentRequests,
  getStatement,
  freezeWallet,
  unfreezeWallet,
  updateLimits,
};
