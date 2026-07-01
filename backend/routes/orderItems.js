const express = require('express');
const router = express.Router();
const {
  createOrderItem,
  getAllOrderItems,
  getOrderItemById,
  updateOrderItem,
  deleteOrderItem,
} = require('../controllers/orderItemController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * OrderItem Routes
 * POST   — Owner, Customer
 * GET    — Owner, Manager
 * PUT    — Owner
 * DELETE — Owner
 */
router.use(protect);

router.post('/', authorize('owner', 'customer'), createOrderItem);
router.get('/', authorize('owner', 'manager'), getAllOrderItems);
router.get('/:id', authorize('owner', 'manager'), getOrderItemById);
router.put('/:id', authorize('owner'), updateOrderItem);
router.delete('/:id', authorize('owner'), deleteOrderItem);

module.exports = router;
