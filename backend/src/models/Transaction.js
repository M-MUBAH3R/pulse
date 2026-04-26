const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Transaction = sequelize.define('Transaction', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    senderId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    receiverId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: {
        min: 0.01,
      },
    },
    fee: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.00,
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'USD',
    },
    type: {
      type: DataTypes.ENUM('transfer', 'deposit', 'withdrawal', 'payment', 'request', 'refund'),
      defaultValue: 'transfer',
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed', 'reversed', 'cancelled'),
      defaultValue: 'pending',
    },
    note: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    reference: {
      type: DataTypes.STRING(100),
      unique: true,
    },
    receiptUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    flagged: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    flagReason: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    deviceInfo: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    reversedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  }, {
    tableName: 'transactions',
    timestamps: true,
    indexes: [
      { fields: ['senderId'] },
      { fields: ['receiverId'] },
      { fields: ['reference'] },
      { fields: ['status'] },
      { fields: ['flagged'] },
      { fields: ['createdAt'] },
    ],
  });

  return Transaction;
};
