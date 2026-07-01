/**
 * Order Service — CRUD operations for orders with delivery and payment support
 */
import api from './api';

const PUBLIC_PRODUCT_CACHE_MS = 60 * 1000;
let publicProducts = null;
let publicProductsFetchedAt = 0;
let publicProductsRequest = null;

const orderService = {
  getProducts: async () => {
    const { data } = await api.get('/products');
    return data;
  },
  getPublicProducts: async ({ force = false } = {}) => {
    const isFresh = publicProducts && Date.now() - publicProductsFetchedAt < PUBLIC_PRODUCT_CACHE_MS;
    if (!force && isFresh) return publicProducts;
    if (!force && publicProductsRequest) return publicProductsRequest;

    publicProductsRequest = api.get('/products/public', {
      skipErrorToast: true,
      skipAuthRedirect: true,
    })
      .then(({ data }) => {
        publicProducts = data;
        publicProductsFetchedAt = Date.now();
        return data;
      })
      .finally(() => {
        publicProductsRequest = null;
      });

    return publicProductsRequest;
  },
  getAll: async () => {
    const { data } = await api.get('/orders');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/orders/${id}`);
    return data;
  },
  create: async (order) => {
    // order includes: items, total, customer, deliveryAddress, phone, email, comments, paymentMethod
    const { data } = await api.post('/orders', order);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await api.put(`/orders/${id}/status`, { status });
    return data;
  },
  update: async (id, orderData) => {
    const { data } = await api.put(`/orders/${id}`, orderData);
    return data;
  },
  getMyOrders: async () => {
    const { data } = await api.get('/orders');
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/orders/${id}`);
    return data;
  },
};

export default orderService;
