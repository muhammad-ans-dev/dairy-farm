/**
 * User Service — CRUD operations for user management
 */
import api from './api';

const userService = {
    getAll: async () => {
        const { data } = await api.get('/users');
        return data;
    },
    getById: async (id) => {
        const { data } = await api.get(`/users/${id}`);
        return data;
    },
    create: async (user) => {
        const { data } = await api.post('/users', user);
        return data;
    },
    update: async (id, user) => {
        const { data } = await api.put(`/users/${id}`, user);
        return data;
    },
    delete: async (id) => {
        const { data } = await api.delete(`/users/${id}`);
        return data;
    },
};

export default userService;
