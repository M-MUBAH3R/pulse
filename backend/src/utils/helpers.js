const crypto = require('crypto');

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const generateReference = () => {
  return `TXN-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

const formatPhone = (phone) => {
  return phone.replace(/[^\d+]/g, '');
};

const paginate = (page = 1, limit = 20) => {
  const offset = (page - 1) * limit;
  return { offset, limit: Math.min(limit, 100) };
};

module.exports = {
  generateOTP,
  generateReference,
  formatPhone,
  paginate,
};
