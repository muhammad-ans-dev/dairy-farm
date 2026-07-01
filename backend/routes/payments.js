const express = require('express');
const router = express.Router();
const {
  createPayment,
  getPaymentSummary,
  getAllPayments,
  getPaymentById,
  getPaymentByOrderId,
  updatePayment,
  uploadPaymentReceipt,
  deletePayment,
} = require('../controllers/paymentController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Payment Routes
 * Owner    - full CRUD
 * Manager  - view only
 * Customer - view own payment records only
 */
router.use(protect);

// Create - owner only. Customer COD payment records are created with the order.
router.post('/', authorize('owner'), createPayment);

// Read - all authenticated roles
router.get('/summary', authorize('owner', 'manager'), getPaymentSummary);
router.get('/', getAllPayments);
router.get('/order/:orderId', getPaymentByOrderId);
router.get('/:id', getPaymentById);

// Update & Delete - owner only
router.put('/:id', authorize('owner'), updatePayment);
router.post('/:id/receipt', authorize('customer'), uploadPaymentReceipt);
router.delete('/:id', authorize('owner'), deletePayment);

module.exports = router;
