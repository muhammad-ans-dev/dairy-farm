/**
 * Salary Service — CRUD operations for salary records
 */
import api from './api';

const salaryService = {
  getAll: async () => {
    const { data } = await api.get('/salaries');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/salaries/${id}`);
    return data;
  },
  getAdvances: async (params = {}) => {
    const { data } = await api.get('/salaries/advances', { params });
    return data;
  },
  createAdvance: async (advance) => {
    const { data } = await api.post('/salaries/advances', advance);
    return data;
  },
  cancelAdvance: async (id) => {
    const { data } = await api.delete(`/salaries/advances/${id}`);
    return data;
  },
  create: async (salary) => {
    const { data } = await api.post('/salaries', salary);
    return data;
  },
  update: async (id, salary) => {
    const { data } = await api.put(`/salaries/${id}`, salary);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/salaries/${id}`);
    return data;
  },
};

export default salaryService;
