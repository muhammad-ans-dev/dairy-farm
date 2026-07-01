/**
 * Attendance Service — CRUD operations for attendance records
 */
import api from './api';

const attendanceService = {
  getAll: async () => {
    const { data } = await api.get('/attendance');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/attendance/${id}`);
    return data;
  },
  create: async (record) => {
    const { data } = await api.post('/attendance', record);
    return data;
  },
  update: async (id, record) => {
    const { data } = await api.put(`/attendance/${id}`, record);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/attendance/${id}`);
    return data;
  },
};

export default attendanceService;
