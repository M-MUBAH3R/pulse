const jwt = require('jsonwebtoken');
const config = require('../config/app');
const { User, Wallet } = require('../models');
const { generateOTP, formatPhone } = require('../utils/helpers');

// In-memory OTP store (use Redis in production)
const otpStore = new Map();

const sendOTP = async (phone) => {
  const formattedPhone = formatPhone(phone);
  const otp = generateOTP();

  otpStore.set(formattedPhone, {
    otp,
    expiresAt: Date.now() + config.otp.expiryMinutes * 60 * 1000,
  });

  // In production, integrate with SMS provider (Twilio, etc.)
  console.log(`[DEV] OTP for ${formattedPhone}: ${otp}`);

  return { message: 'OTP sent successfully' };
};

const verifyOTP = async (phone, otp) => {
  const formattedPhone = formatPhone(phone);
  const stored = otpStore.get(formattedPhone);

  if (!stored) {
    throw new Error('OTP not found. Please request a new one.');
  }

  if (Date.now() > stored.expiresAt) {
    otpStore.delete(formattedPhone);
    throw new Error('OTP expired. Please request a new one.');
  }

  // In development, accept "123456" as a universal OTP
  if (config.nodeEnv === 'development' && otp === '123456') {
    otpStore.delete(formattedPhone);
    return await getOrCreateUser(formattedPhone);
  }

  if (stored.otp !== otp) {
    throw new Error('Invalid OTP');
  }

  otpStore.delete(formattedPhone);
  return await getOrCreateUser(formattedPhone);
};

const getOrCreateUser = async (phone) => {
  let user = await User.findOne({ where: { phone } });
  let isNewUser = false;

  if (!user) {
    user = await User.create({
      phone,
      name: `User ${phone.slice(-4)}`,
    });

    await Wallet.create({
      userId: user.id,
      balance: 100.00, // Welcome bonus for demo
    });

    isNewUser = true;
  }

  const token = jwt.sign(
    { userId: user.id, phone: user.phone },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );

  return {
    token,
    user: user.toSafeJSON(),
    isNewUser,
  };
};

module.exports = { sendOTP, verifyOTP };
