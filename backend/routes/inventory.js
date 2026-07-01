const express = require('express');
const router = express.Router();
const {
  getInventory,
  getInventoryById,
  createInventory,
  updateInventory,
  deleteInventory,
  getLowStock,
  getInventoryMovements,
  getInventoryItemMovements,
  addStock,
  removeStock,
} = require('../controllers/inventoryController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Inventory Routes — Owner & Manager
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

// Low stock route (must come BEFORE /:id)
router.get('/low-stock', getLowStock);
router.get('/movements', getInventoryMovements);

// Inventory CRUD
router.route('/').get(getInventory).post(createInventory);
router.get('/:id/movements', getInventoryItemMovements);
router.post('/:id/stock-in', addStock);
router.post('/:id/stock-out', removeStock);
router.route('/:id').get(getInventoryById).put(updateInventory).delete(authorize('owner'), deleteInventory);

module.exports = router;
