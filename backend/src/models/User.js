const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    about: {
      type: DataTypes.STRING(500),
      defaultValue: 'Hey there! I am using PULSE',
    },
    avatar: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    pin: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    biometricEnabled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    biometricPublicKey: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    isOnline: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    lastSeen: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    privacyLastSeen: {
      type: DataTypes.ENUM('everyone', 'contacts', 'nobody'),
      defaultValue: 'everyone',
    },
    privacyProfilePhoto: {
      type: DataTypes.ENUM('everyone', 'contacts', 'nobody'),
      defaultValue: 'everyone',
    },
    privacyAbout: {
      type: DataTypes.ENUM('everyone', 'contacts', 'nobody'),
      defaultValue: 'everyone',
    },
    privacyReadReceipts: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    notificationsEnabled: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    pushToken: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    loginAttempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    lockUntil: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  }, {
    tableName: 'users',
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.pin) {
          user.pin = await bcrypt.hash(user.pin, 12);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('pin') && user.pin) {
          user.pin = await bcrypt.hash(user.pin, 12);
        }
      },
    },
  });

  User.prototype.verifyPin = async function (pin) {
    if (this.lockUntil && this.lockUntil > new Date()) {
      throw new Error('Account temporarily locked. Try again later.');
    }
    const isValid = await bcrypt.compare(pin, this.pin);
    if (!isValid) {
      const attempts = this.loginAttempts + 1;
      const updates = { loginAttempts: attempts };
      if (attempts >= 5) {
        updates.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
        updates.loginAttempts = 0;
      }
      await this.update(updates);
      return false;
    }
    if (this.loginAttempts > 0) {
      await this.update({ loginAttempts: 0, lockUntil: null });
    }
    return true;
  };

  User.prototype.toSafeJSON = function () {
    const values = { ...this.get() };
    delete values.pin;
    delete values.biometricPublicKey;
    delete values.pushToken;
    delete values.loginAttempts;
    delete values.lockUntil;
    return values;
  };

  return User;
};
