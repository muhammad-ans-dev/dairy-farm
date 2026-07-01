/**
 * Animal Service — CRUD operations for animals
 */
import api from './api';

const animalService = {
    getAll: async () => {
        const { data } = await api.get('/animals');
        return data;
    },
    getMilkEligible: async () => {
        const { data } = await api.get('/animals/milk-eligible', { skipErrorToast: true });
        return data;
    },
    getById: async (id) => {
        const { data } = await api.get(`/animals/${id}`);
        return data;
    },
    create: async (animal) => {
        const { data } = await api.post('/animals', animal);
        return data;
    },
    update: async (id, animal) => {
        const { data } = await api.put(`/animals/${id}`, animal);
        return data;
    },
    delete: async (id) => {
        const { data } = await api.delete(`/animals/${id}`);
        return data;
    },
    getMilkRecords: async () => {
        const { data } = await api.get('/animals/milk-records');
        return data;
    },
    addMilkRecord: async (record) => {
        const { data } = await api.post('/animals/milk-records', record, { skipErrorToast: true });
        return data;
    },
    getProfile: async (id) => {
        const { data } = await api.get(`/animals/${id}/profile`);
        return data;
    },
};

export default animalService;
