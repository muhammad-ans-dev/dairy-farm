/**
 * Employee Service — CRUD operations for employee management
 */
import api from './api';

const employeeService = {
  getAll: async () => {
    const { data } = await api.get('/employees');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/employees/${id}`);
    return data;
  },
  getProfile: async (id) => {
    const { data } = await api.get(`/employees/${id}/profile`);
    return data;
  },
  create: async (employee) => {
    const { data } = await api.post('/employees', employee);
    return data;
  },
  update: async (id, employee) => {
    const { data } = await api.put(`/employees/${id}`, employee);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/employees/${id}`);
    return data;
  },
};

export default employeeService;
