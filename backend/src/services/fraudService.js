const { Transaction, Wallet, AuditLog, User } = require('../models');
const { Op } = require('sequelize');

const FRAUD_RULES = {
  rapidTransactions: { threshold: 5, windowMinutes: 10, score: 30 },
  highAmount: { threshold: 1000, score: 20 },
  newAccountLargeTransfer: { accountAgeDays: 1, amountThreshold: 200, score: 40 },
  unusualHours: { startHour: 1, endHour: 5, score: 15 },
  multipleRecipients: { threshold: 5, windowMinutes: 30, score: 25 },
};

const analyzeTransaction = async (senderId, receiverId, amount) => {
  let fraudScore = 0;
  const flags = [];

  // Rule 1: Rapid transactions
  const recentTxns = await Transaction.count({
    where: {
      senderId,
      createdAt: {
        [Op.gte]: new Date(Date.now() - FRAUD_RULES.rapidTransactions.windowMinutes * 60 * 1000),
      },
      status: 'completed',
    },
  });

  if (recentTxns >= FRAUD_RULES.rapidTransactions.threshold) {
    fraudScore += FRAUD_RULES.rapidTransactions.score;
    flags.push('rapid_transactions');
  }

  // Rule 2: High amount single transaction
  if (parseFloat(amount) >= FRAUD_RULES.highAmount.threshold) {
    fraudScore += FRAUD_RULES.highAmount.score;
    flags.push('high_amount');
  }

  // Rule 3: New account making large transfers
  const sender = await User.findByPk(senderId);
  if (sender) {
    const accountAgeDays = (Date.now() - new Date(sender.createdAt).getTime()) / (1000 * 60 * 60 * 24);
    if (accountAgeDays <= FRAUD_RULES.newAccountLargeTransfer.accountAgeDays &&
        parseFloat(amount) >= FRAUD_RULES.newAccountLargeTransfer.amountThreshold) {
      fraudScore += FRAUD_RULES.newAccountLargeTransfer.score;
      flags.push('new_account_large_transfer');
    }
  }

  // Rule 4: Unusual hours
  const hour = new Date().getHours();
  if (hour >= FRAUD_RULES.unusualHours.startHour && hour <= FRAUD_RULES.unusualHours.endHour) {
    fraudScore += FRAUD_RULES.unusualHours.score;
    flags.push('unusual_hours');
  }

  // Rule 5: Multiple different recipients in short time
  const uniqueRecipients = await Transaction.count({
    where: {
      senderId,
      createdAt: {
        [Op.gte]: new Date(Date.now() - FRAUD_RULES.multipleRecipients.windowMinutes * 60 * 1000),
      },
    },
    distinct: true,
    col: 'receiverId',
  });

  if (uniqueRecipients >= FRAUD_RULES.multipleRecipients.threshold) {
    fraudScore += FRAUD_RULES.multipleRecipients.score;
    flags.push('multiple_recipients');
  }

  const isFlagged = fraudScore >= 50;

  // Update wallet fraud score
  await Wallet.update(
    { fraudScore },
    { where: { userId: senderId } }
  );

  // Log suspicious activity
  if (isFlagged) {
    await AuditLog.create({
      userId: senderId,
      action: 'transaction_flagged',
      resource: 'wallet',
      details: { fraudScore, flags, amount, receiverId },
      status: 'suspicious',
    });
  }

  return {
    fraudScore,
    isFlagged,
    flags,
    shouldBlock: fraudScore >= 80,
    flagReason: flags.join(', '),
  };
};

module.exports = { analyzeTransaction };
