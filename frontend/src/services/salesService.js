/**
 * Sales Service — Purchase/sell animals and transaction history
 */
import api from './api';

const salesService = {
    getTransactions: async () => {
        const { data } = await api.get('/sales/transactions');
        return data;
    },
    purchaseAnimal: async (purchase) => {
        const { data } = await api.post('/sales/purchase', purchase);
        return data;
    },
    sellAnimal: async (sale) => {
        const { data } = await api.post('/sales/sell', sale);
        return data;
    },
    updatePayment: async (id, payment) => {
        const { data } = await api.put(`/sales/transactions/${id}/payment`, payment);
        return data;
    },
};

export default salesService;
