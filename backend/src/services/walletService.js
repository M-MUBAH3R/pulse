const { Wallet, Transaction, User, sequelize } = require('../models');
const { generateReference } = require('../utils/helpers');
const { paginate } = require('../utils/helpers');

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
  };
};

const sendMoney = async (senderId, receiverId, amount, note) => {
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

  const result = await sequelize.transaction(async (t) => {
    const senderWallet = await Wallet.findOne({
      where: { userId: senderId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!senderWallet) {
      throw new Error('Sender wallet not found');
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

    await senderWallet.update(
      { balance: parseFloat(senderWallet.balance) - amount },
      { transaction: t }
    );

    await receiverWallet.update(
      { balance: parseFloat(receiverWallet.balance) + amount },
      { transaction: t }
    );

    const transaction = await Transaction.create({
      senderId,
      receiverId,
      amount,
      type: 'transfer',
      status: 'completed',
      note,
      reference: generateReference(),
    }, { transaction: t });

    return transaction;
  });

  return result;
};

const getTransactions = async (userId, page = 1) => {
  const { offset, limit } = paginate(page);

  const { Op } = require('sequelize');
  const transactions = await Transaction.findAll({
    where: {
      [Op.or]: [
        { senderId: userId },
        { receiverId: userId },
      ],
    },
    include: [
      {
        model: User,
        as: 'sender',
        attributes: ['id', 'name', 'avatar', 'phone'],
      },
      {
        model: User,
        as: 'receiver',
        attributes: ['id', 'name', 'avatar', 'phone'],
      },
    ],
    order: [['createdAt', 'DESC']],
    offset,
    limit,
  });

  return transactions.map(txn => {
    const data = txn.toJSON();
    data.direction = data.senderId === userId ? 'sent' : 'received';
    return data;
  });
};

const deposit = async (userId, amount) => {
  if (amount <= 0) {
    throw new Error('Amount must be greater than 0');
  }

  const result = await sequelize.transaction(async (t) => {
    let wallet = await Wallet.findOne({
      where: { userId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!wallet) {
      wallet = await Wallet.create(
        { userId, balance: 0 },
        { transaction: t }
      );
    }

    await wallet.update(
      { balance: parseFloat(wallet.balance) + amount },
      { transaction: t }
    );

    const transaction = await Transaction.create({
      senderId: userId,
      receiverId: userId,
      amount,
      type: 'deposit',
      status: 'completed',
      note: 'Deposit to wallet',
      reference: generateReference(),
    }, { transaction: t });

    return { wallet, transaction };
  });

  return result;
};

module.exports = {
  getWallet,
  getBalance,
  sendMoney,
  getTransactions,
  deposit,
};
