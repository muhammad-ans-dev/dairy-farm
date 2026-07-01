/**
 * Report Service — Aggregated data for reports and analytics
 */
import api from './api';

const withQuery = (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') query.set(key, value);
    });
    const queryString = query.toString();
    return queryString ? `?${queryString}` : '';
};

const reportService = {
    getSalesReport: async (params = {}) => {
        const { data } = await api.get(`/reports/sales${withQuery(params)}`);
        return data;
    },

    getExpenseReport: async (params = {}) => {
        const { data } = await api.get(`/reports/expenses${withQuery(params)}`);
        return data;
    },

    getVendorReport: async (params = {}) => {
        const { data } = await api.get(`/reports/vendors${withQuery(params)}`);
        return data;
    },

    getInventoryReport: async (params = {}) => {
        const { data } = await api.get(`/reports/inventory${withQuery(params)}`);
        return data;
    },

    getOrderReport: async (params = {}) => {
        const { data } = await api.get(`/reports/orders${withQuery(params)}`);
        return data;
    },

    getPaymentReport: async (params = {}) => {
        const { data } = await api.get(`/reports/payments${withQuery(params)}`);
        return data;
    },

    getDeliveryReport: async (params = {}) => {
        const { data } = await api.get(`/reports/deliveries${withQuery(params)}`);
        return data;
    },

    getMilkProductionReport: async (params = {}, requestConfig = {}) => {
        const { data } = await api.get(`/reports/milk-production${withQuery(params)}`, requestConfig);
        return data;
    },

    getProfitLossReport: async (params = {}) => {
        const { data } = await api.get(`/reports/profit-loss${withQuery(params)}`);
        return data;
    },

    getDashboardStats: async () => {
        const { data } = await api.get('/reports/dashboard');
        return data;
    },
    getDashboardSummary: async () => {
        const { data } = await api.get('/reports/dashboard/summary');
        return data;
    },

    getBranchReport: async () => {
        const { data } = await api.get('/reports/branches');
        return data;
    },

    getFinancialReport: async (params = {}) => {
        const { data } = await api.get(`/reports/financial${withQuery(params)}`);
        return data;
    },

    getSalaryReport: async (params = {}) => {
        const { data } = await api.get(`/reports/salaries${withQuery(params)}`);
        return data;
    },

    getAttendanceReport: async (params = {}) => {
        const { data } = await api.get(`/reports/attendance${withQuery(params)}`);
        return data;
    },

    getEmployeeReport: async (params = {}) => {
        const { data } = await api.get(`/reports/employees${withQuery(params)}`);
        return data;
    },
};

export default reportService;
