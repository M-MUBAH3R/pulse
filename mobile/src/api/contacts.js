import api from './client';

export const getContacts = () => {
  return api.get('/contacts');
};

export const addContact = (phone, nickname) => {
  return api.post('/contacts/add', { phone, nickname });
};

export const syncContacts = (phones) => {
  return api.post('/contacts/sync', { phones });
};

export const blockContact = (contactId) => {
  return api.put(`/contacts/${contactId}/block`);
};

export const removeContact = (contactId) => {
  return api.delete(`/contacts/${contactId}`);
};
