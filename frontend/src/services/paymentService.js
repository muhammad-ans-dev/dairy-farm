/**
 * Payment Service (Frontend) — API calls for payments
 */
import api from './api';

const paymentService = {
  getAll: async () => {
    const { data } = await api.get('/payments');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/payments/${id}`);
    return data;
  },
  getByOrder: async (orderId) => {
    const { data } = await api.get(`/payments/order/${orderId}`);
    return data;
  },
  getSummary: async () => {
    const { data } = await api.get('/payments/summary');
    return data;
  },
  create: async (payment) => {
    const { data } = await api.post('/payments', payment);
    return data;
  },
  update: async (id, payment) => {
    const { data } = await api.put(`/payments/${id}`, payment);
    return data;
  },
  uploadReceipt: async (id, receipt) => {
    const { data } = await api.post(`/payments/${id}/receipt`, receipt);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/payments/${id}`);
    return data;
  },
};

export default paymentService;
