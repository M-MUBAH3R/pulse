const { Sequelize } = require('sequelize');
const dbConfig = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const config = dbConfig[env];

const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  {
    host: config.host,
    port: config.port,
    dialect: config.dialect,
    logging: config.logging,
    pool: config.pool,
  }
);

const User = require('./User')(sequelize);
const Chat = require('./Chat')(sequelize);
const ChatMember = require('./ChatMember')(sequelize);
const Message = require('./Message')(sequelize);
const Wallet = require('./Wallet')(sequelize);
const Transaction = require('./Transaction')(sequelize);
const Contact = require('./Contact')(sequelize);

// Associations
User.hasMany(ChatMember, { foreignKey: 'userId' });
ChatMember.belongsTo(User, { foreignKey: 'userId' });

Chat.hasMany(ChatMember, { foreignKey: 'chatId' });
ChatMember.belongsTo(Chat, { foreignKey: 'chatId' });

Chat.hasMany(Message, { foreignKey: 'chatId' });
Message.belongsTo(Chat, { foreignKey: 'chatId' });

User.hasMany(Message, { foreignKey: 'senderId' });
Message.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });

User.hasOne(Wallet, { foreignKey: 'userId' });
Wallet.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Transaction, { as: 'sentTransactions', foreignKey: 'senderId' });
User.hasMany(Transaction, { as: 'receivedTransactions', foreignKey: 'receiverId' });
Transaction.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });
Transaction.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId' });

User.hasMany(Contact, { foreignKey: 'userId' });
Contact.belongsTo(User, { as: 'contactUser', foreignKey: 'contactId' });

module.exports = {
  sequelize,
  Sequelize,
  User,
  Chat,
  ChatMember,
  Message,
  Wallet,
  Transaction,
  Contact,
};
