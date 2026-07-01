/**
 * Health Record Service — API calls for animal health records
 */
import api from './api';

const healthRecordService = {
  getAll: async () => {
    const { data } = await api.get('/health-records');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/health-records/${id}`);
    return data;
  },
  create: async (record) => {
    const { data } = await api.post('/health-records', record);
    return data;
  },
  update: async (id, record) => {
    const { data } = await api.put(`/health-records/${id}`, record);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/health-records/${id}`);
    return data;
  },
};

export default healthRecordService;
