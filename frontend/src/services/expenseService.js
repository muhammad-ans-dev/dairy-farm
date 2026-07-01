/**
 * Expense Service — CRUD operations for expenses
 */
import api from './api';

const expenseService = {
    getAll: async () => {
        const { data } = await api.get('/expenses');
        return data;
    },
    getById: async (id) => {
        const { data } = await api.get(`/expenses/${id}`);
        return data;
    },
    create: async (expense) => {
        const { data } = await api.post('/expenses', expense);
        return data;
    },
    update: async (id, expense) => {
        const { data } = await api.put(`/expenses/${id}`, expense);
        return data;
    },
    delete: async (id) => {
        const { data } = await api.delete(`/expenses/${id}`);
        return data;
    },
};

export default expenseService;
