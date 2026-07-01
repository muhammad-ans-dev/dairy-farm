/**
 * Delivery Service (Frontend) — Full CRUD for delivery tracking
 */
import api from './api';

const deliveryServiceFE = {
  getAll: async () => {
    const { data } = await api.get('/deliveries');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/deliveries/${id}`);
    return data;
  },
  create: async (deliveryData) => {
    const { data } = await api.post('/deliveries', deliveryData);
    return data;
  },
  update: async (id, updateData) => {
    const { data } = await api.put(`/deliveries/${id}`, updateData);
    return data;
  },
  updateStatus: async (id, updateData) => {
    const { data } = await api.put(`/deliveries/${id}`, updateData);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/deliveries/${id}`);
    return data;
  },
};

export default deliveryServiceFE;
