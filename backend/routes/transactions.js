const express = require('express');
const router = express.Router();
const { getTransactions, purchaseAnimal, sellAnimal, updateTransactionPayment } = require('../controllers/transactionController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Sales/Transaction Routes — Owner only
 * Base path: /api/sales
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

// GET /api/sales/transactions
router.get('/transactions', getTransactions);

// PUT /api/sales/transactions/:id/payment
router.put('/transactions/:id/payment', updateTransactionPayment);

// POST /api/sales/purchase
router.post('/purchase', purchaseAnimal);

// POST /api/sales/sell
router.post('/sell', sellAnimal);

module.exports = router;
