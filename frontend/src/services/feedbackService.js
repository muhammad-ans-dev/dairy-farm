/**
 * Feedback Service — API calls for reviews and feedback
 */
import api from './api';

const feedbackService = {
  getAll: async () => {
    const { data } = await api.get('/feedback');
    return data;
  },
  getPublic: async () => {
    const { data } = await api.get('/feedback/public', { skipErrorToast: true });
    return data;
  },
  getByProduct: async (productId) => {
    const { data } = await api.get(`/feedback/product/${productId}`);
    return data;
  },
  getReviewableProducts: async () => {
    const { data } = await api.get('/feedback/reviewable-products');
    return data;
  },
  create: async (feedback) => {
    const { data } = await api.post('/feedback', feedback);
    return data;
  },
  update: async (id, feedback) => {
    const { data } = await api.put(`/feedback/${id}`, feedback);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/feedback/${id}`);
    return data;
  },
};

export default feedbackService;
