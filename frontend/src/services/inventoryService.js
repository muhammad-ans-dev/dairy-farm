/**
 * Inventory Service — CRUD operations for inventory items
 */
import api from './api';

const inventoryService = {
    getAll: async () => {
        const { data } = await api.get('/inventory');
        return data;
    },
    getById: async (id) => {
        const { data } = await api.get(`/inventory/${id}`);
        return data;
    },
    create: async (item) => {
        const { data } = await api.post('/inventory', item);
        return data;
    },
    update: async (id, item) => {
        const { data } = await api.put(`/inventory/${id}`, item);
        return data;
    },
    delete: async (id) => {
        const { data } = await api.delete(`/inventory/${id}`);
        return data;
    },
    getLowStock: async () => {
        const { data } = await api.get('/inventory/low-stock');
        return data;
    },
    getMovements: async (params = {}) => {
        const { data } = await api.get('/inventory/movements', { params });
        return data;
    },
    getItemMovements: async (id) => {
        const { data } = await api.get(`/inventory/${id}/movements`);
        return data;
    },
    stockIn: async (id, movementData) => {
        const { data } = await api.post(`/inventory/${id}/stock-in`, movementData);
        return data;
    },
    stockOut: async (id, movementData) => {
        const { data } = await api.post(`/inventory/${id}/stock-out`, movementData);
        return data;
    },
};

export default inventoryService;
