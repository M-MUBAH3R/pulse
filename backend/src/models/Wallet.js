const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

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
      validate: {
        min: 0,
      },
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'USD',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isFrozen: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    pinHash: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    dailyLimit: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 5000.00,
    },
    perTransactionLimit: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 2000.00,
    },
    dailySpent: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.00,
    },
    dailySpentResetAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    tier: {
      type: DataTypes.ENUM('basic', 'standard', 'premium'),
      defaultValue: 'basic',
    },
    kycStatus: {
      type: DataTypes.ENUM('none', 'pending', 'verified', 'rejected'),
      defaultValue: 'none',
    },
    fraudScore: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    lastTransactionAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  }, {
    tableName: 'wallets',
    timestamps: true,
    hooks: {
      beforeCreate: async (wallet) => {
        if (wallet.pinHash && !wallet.pinHash.startsWith('$2')) {
          wallet.pinHash = await bcrypt.hash(wallet.pinHash, 12);
        }
      },
      beforeUpdate: async (wallet) => {
        if (wallet.changed('pinHash') && wallet.pinHash && !wallet.pinHash.startsWith('$2')) {
          wallet.pinHash = await bcrypt.hash(wallet.pinHash, 12);
        }
      },
    },
  });

  Wallet.prototype.verifyPin = async function (pin) {
    if (!this.pinHash) return true;
    return bcrypt.compare(pin, this.pinHash);
  };

  Wallet.prototype.checkDailyLimit = function (amount) {
    const now = new Date();
    const resetAt = new Date(this.dailySpentResetAt);
    if (now.toDateString() !== resetAt.toDateString()) {
      return parseFloat(amount) <= parseFloat(this.dailyLimit);
    }
    return (parseFloat(this.dailySpent) + parseFloat(amount)) <= parseFloat(this.dailyLimit);
  };

  Wallet.prototype.checkTransactionLimit = function (amount) {
    return parseFloat(amount) <= parseFloat(this.perTransactionLimit);
  };

  return Wallet;
};
