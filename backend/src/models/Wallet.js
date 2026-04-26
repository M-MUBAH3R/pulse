const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Wallet = sequelize.define('Wallet', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },
    balance: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.00,
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'USD',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    pinHash: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  }, {
    tableName: 'wallets',
    timestamps: true,
  });

  return Wallet;
};
