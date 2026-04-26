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
const Status = require('./Status')(sequelize);
const StatusView = require('./StatusView')(sequelize);
const PaymentRequest = require('./PaymentRequest')(sequelize);
const MessageReaction = require('./MessageReaction')(sequelize);
const Call = require('./Call')(sequelize);
const AuditLog = require('./AuditLog')(sequelize);

// User <-> Chat associations
User.hasMany(ChatMember, { foreignKey: 'userId' });
ChatMember.belongsTo(User, { foreignKey: 'userId' });

Chat.hasMany(ChatMember, { foreignKey: 'chatId' });
ChatMember.belongsTo(Chat, { foreignKey: 'chatId' });

Chat.hasMany(Message, { foreignKey: 'chatId' });
Message.belongsTo(Chat, { foreignKey: 'chatId' });

User.hasMany(Message, { foreignKey: 'senderId' });
Message.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });

// Message self-reference (replies)
Message.belongsTo(Message, { as: 'replyTo', foreignKey: 'replyToId' });
Message.hasMany(Message, { as: 'replies', foreignKey: 'replyToId' });

// Message reactions
Message.hasMany(MessageReaction, { foreignKey: 'messageId', as: 'reactions' });
MessageReaction.belongsTo(Message, { foreignKey: 'messageId' });
MessageReaction.belongsTo(User, { foreignKey: 'userId' });

// Wallet
User.hasOne(Wallet, { foreignKey: 'userId' });
Wallet.belongsTo(User, { foreignKey: 'userId' });

// Transactions
User.hasMany(Transaction, { as: 'sentTransactions', foreignKey: 'senderId' });
User.hasMany(Transaction, { as: 'receivedTransactions', foreignKey: 'receiverId' });
Transaction.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });
Transaction.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId' });

// Contacts
User.hasMany(Contact, { foreignKey: 'userId' });
Contact.belongsTo(User, { as: 'contactUser', foreignKey: 'contactId' });

// Status / Stories
User.hasMany(Status, { foreignKey: 'userId' });
Status.belongsTo(User, { foreignKey: 'userId' });
Status.hasMany(StatusView, { foreignKey: 'statusId' });
StatusView.belongsTo(Status, { foreignKey: 'statusId' });
StatusView.belongsTo(User, { as: 'viewer', foreignKey: 'viewerId' });

// Payment Requests
User.hasMany(PaymentRequest, { as: 'sentRequests', foreignKey: 'requesterId' });
User.hasMany(PaymentRequest, { as: 'receivedRequests', foreignKey: 'payerId' });
PaymentRequest.belongsTo(User, { as: 'requester', foreignKey: 'requesterId' });
PaymentRequest.belongsTo(User, { as: 'payer', foreignKey: 'payerId' });
PaymentRequest.belongsTo(Transaction, { foreignKey: 'transactionId' });

// Calls
User.hasMany(Call, { as: 'outgoingCalls', foreignKey: 'callerId' });
User.hasMany(Call, { as: 'incomingCalls', foreignKey: 'receiverId' });
Call.belongsTo(User, { as: 'caller', foreignKey: 'callerId' });
Call.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId' });
Call.belongsTo(Chat, { foreignKey: 'chatId' });

// Audit Logs
User.hasMany(AuditLog, { foreignKey: 'userId' });
AuditLog.belongsTo(User, { foreignKey: 'userId' });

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
  Status,
  StatusView,
  PaymentRequest,
  MessageReaction,
  Call,
  AuditLog,
};
