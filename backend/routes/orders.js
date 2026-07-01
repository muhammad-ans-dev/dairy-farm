const express = require('express');
const router = express.Router();
const {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  updateOrderStatus,
  deleteOrder,
} = require('../controllers/orderController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Order Routes — Owner & Customer
 * Customers can view their own orders and create new ones
 * Owner can do everything
 */
router.use(protect);

// Routes accessible by owner, manager, and customer
router.route('/').get(authorize('owner', 'manager', 'customer'), getOrders).post(authorize('owner', 'manager', 'customer'), createOrder);
router.get('/:id', authorize('owner', 'manager', 'customer'), getOrderById);

// Owner/Manager routes
router.put('/:id', authorize('owner', 'manager'), updateOrder);
router.put('/:id/status', authorize('owner', 'manager'), updateOrderStatus);
router.delete('/:id', authorize('owner'), deleteOrder);

module.exports = router;
