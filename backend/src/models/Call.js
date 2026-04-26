const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Call = sequelize.define('Call', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    chatId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    callerId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    receiverId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM('voice', 'video'),
      defaultValue: 'voice',
    },
    status: {
      type: DataTypes.ENUM('ringing', 'ongoing', 'ended', 'missed', 'declined', 'failed'),
      defaultValue: 'ringing',
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    endedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    duration: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    isGroupCall: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  }, {
    tableName: 'calls',
    timestamps: true,
    indexes: [
      { fields: ['callerId'] },
      { fields: ['receiverId'] },
      { fields: ['status'] },
    ],
  });

  return Call;
};
