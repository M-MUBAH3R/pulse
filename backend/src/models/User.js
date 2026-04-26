const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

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
  }, {
    tableName: 'users',
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.pin) {
          user.pin = await bcrypt.hash(user.pin, 10);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('pin') && user.pin) {
          user.pin = await bcrypt.hash(user.pin, 10);
        }
      },
    },
  });

  User.prototype.verifyPin = async function (pin) {
    return bcrypt.compare(pin, this.pin);
  };

  User.prototype.toSafeJSON = function () {
    const values = { ...this.get() };
    delete values.pin;
    return values;
  };

  return User;
};
