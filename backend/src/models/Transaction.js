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
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'USD',
    },
    type: {
      type: DataTypes.ENUM('transfer', 'deposit', 'withdrawal', 'payment'),
      defaultValue: 'transfer',
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed', 'reversed'),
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
  }, {
    tableName: 'transactions',
    timestamps: true,
    indexes: [
      { fields: ['senderId'] },
      { fields: ['receiverId'] },
      { fields: ['reference'] },
    ],
  });

  return Transaction;
};
