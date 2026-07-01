const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const { cacheResponse } = require('../middleware/responseCache');

/**
 * Product Routes
 * GET (list/detail) — Owner, Manager, Customer (all authenticated users)
 * POST, PUT         — Owner, Manager
 * DELETE            — Owner only
 */
// Public — anyone can browse products (no auth required)
router.get(
  '/public',
  cacheResponse({ ttlSeconds: 60, visibility: 'public', staleWhileRevalidateSeconds: 300 }),
  getProducts
);

router.use(protect);

// Read — all authenticated roles can browse products
router.get('/', getProducts);
router.get('/:id', getProductById);

// Create & Update — owner and manager
router.post('/', authorize('owner', 'manager'), createProduct);
router.put('/:id', authorize('owner', 'manager'), updateProduct);

// Delete — owner only
router.delete('/:id', authorize('owner'), deleteProduct);

module.exports = router;
