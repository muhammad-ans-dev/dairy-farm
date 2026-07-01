/**
 * Customer Profile Service — API calls for customer profile management
 * Uses /me endpoints for current user's profile (auto-creates if none)
 */
import api from './api';

const customerProfileService = {
  getMyProfile: async () => {
    const { data } = await api.get('/customer-profiles/me');
    return data;
  },
  update: async (profileData) => {
    const { data } = await api.put('/customer-profiles/me', profileData);
    return data;
  },
  getFavorites: async () => {
    const { data } = await api.get('/customer-profiles/me/favorites');
    return data;
  },
  addFavorite: async (productId) => {
    const { data } = await api.post(`/customer-profiles/me/favorites/${productId}`);
    return data;
  },
  removeFavorite: async (productId) => {
    const { data } = await api.delete(`/customer-profiles/me/favorites/${productId}`);
    return data;
  },
  getAll: async () => {
    const { data } = await api.get('/customer-profiles');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/customer-profiles/${id}`);
    return data;
  },
};

export default customerProfileService;
