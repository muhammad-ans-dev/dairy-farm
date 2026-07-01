/**
 * Vendor Service — CRUD operations for vendors/suppliers
 */
import api from './api';

const vendorService = {
    getAll: async () => {
        const { data } = await api.get('/vendors');
        return data;
    },
    getById: async (id) => {
        const { data } = await api.get(`/vendors/${id}`);
        return data;
    },
    getProfile: async (id) => {
        const { data } = await api.get(`/vendors/${id}/profile`);
        return data;
    },
    create: async (vendor) => {
        const { data } = await api.post('/vendors', vendor);
        return data;
    },
    update: async (id, vendor) => {
        const { data } = await api.put(`/vendors/${id}`, vendor);
        return data;
    },
    delete: async (id) => {
        const { data } = await api.delete(`/vendors/${id}`);
        return data;
    },
};

export default vendorService;
