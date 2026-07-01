/**
 * Vaccination Service — API calls for animal vaccinations
 */
import api from './api';

const vaccinationService = {
  getAll: async () => {
    const { data } = await api.get('/vaccinations');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/vaccinations/${id}`);
    return data;
  },
  create: async (record) => {
    const { data } = await api.post('/vaccinations', record);
    return data;
  },
  update: async (id, record) => {
    const { data } = await api.put(`/vaccinations/${id}`, record);
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/vaccinations/${id}`);
    return data;
  },
};

export default vaccinationService;
