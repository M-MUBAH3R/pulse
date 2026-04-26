import api from './client';

export const getBalance = () => {
  return api.get('/wallet/balance');
};

export const sendMoney = (receiverId, amount, note) => {
  return api.post('/wallet/send', { receiverId, amount, note });
};

export const getTransactions = (page = 1) => {
  return api.get(`/wallet/transactions?page=${page}`);
};

export const deposit = (amount) => {
  return api.post('/wallet/deposit', { amount });
};
