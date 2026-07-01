/**
 * Product Service — CRUD operations for product management
 */
import api from './api';

const productService = {
  getAll: async () => {
    const { data } = await api.get('/products');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/products/${id}`);
    return data;
  },
  create: async (product) => {
    const { data } = await api.post('/products', product);
    return data;
  },
  update: async (id, product) => {
    const { data } = await api.put(`/products/${id}`, product);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/products/${id}`);
    return data;
  },
};

export default productService;
