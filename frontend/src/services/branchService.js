/**
 * Branch Service — CRUD operations for branches
 */
import api from './api';

const branchService = {
  getAll: async () => {
    const { data } = await api.get('/branches');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/branches/${id}`);
    return data;
  },
  create: async (branch) => {
    const { data } = await api.post('/branches', branch);
    return data;
  },
  update: async (id, branch) => {
    const { data } = await api.put(`/branches/${id}`, branch);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/branches/${id}`);
    return data;
  },
};

export default branchService;
