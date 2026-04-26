import { api } from './client';

export const getBalance = () => api.get('/wallet/balance');
export const setupWalletPin = (pin) => api.post('/wallet/setup-pin', { pin });
export const sendMoney = (receiverId, amount, note, pin) =>
  api.post('/wallet/send', { receiverId, amount, note, pin });
export const getTransactions = (page = 1, filters = {}) => {
  const params = new URLSearchParams({ page: page.toString(), ...filters });
  return api.get(`/wallet/transactions?${params}`);
};
export const deposit = (amount) => api.post('/wallet/deposit', { amount });

// Payment requests
export const createPaymentRequest = (payerId, amount, note) =>
  api.post('/wallet/request', { payerId, amount, note });
export const getPaymentRequests = (type = 'received', page = 1) =>
  api.get(`/wallet/requests?type=${type}&page=${page}`);
export const respondToPaymentRequest = (requestId, action, pin) =>
  api.post(`/wallet/requests/${requestId}/respond`, { action, pin });

// Statement
export const getStatement = (startDate, endDate) =>
  api.get(`/wallet/statement?startDate=${startDate}&endDate=${endDate}`);

// Freeze
export const freezeWallet = (reason) => api.post('/wallet/freeze', { reason });

// Limits
export const updateLimits = (dailyLimit, perTransactionLimit) =>
  api.put('/wallet/limits', { dailyLimit, perTransactionLimit });
