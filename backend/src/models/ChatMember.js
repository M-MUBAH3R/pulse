const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ChatMember = sequelize.define('ChatMember', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    chatId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('admin', 'member'),
      defaultValue: 'member',
    },
    unreadCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    isMuted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    lastReadAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  }, {
    tableName: 'chat_members',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['chatId', 'userId'],
      },
    ],
  });

  return ChatMember;
};
