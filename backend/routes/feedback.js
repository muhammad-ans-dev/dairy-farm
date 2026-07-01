const express = require('express');
const router = express.Router();
const {
  createFeedback,
  getAllFeedback,
  getReviewableProducts,
  getPublicFeedback,
  getFeedbackByProduct,
  getFeedbackById,
  updateFeedback,
  deleteFeedback,
} = require('../controllers/feedbackController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const { cacheResponse } = require('../middleware/responseCache');

/**
 * Feedback Routes
 * Public   → view public reviews
 * Customer → create, view own
 * Owner    → full CRUD
 */

// Public routes (no auth required)
router.get(
  '/public',
  cacheResponse({ ttlSeconds: 60, visibility: 'public', staleWhileRevalidateSeconds: 300 }),
  getPublicFeedback
);
router.get(
  '/product/:productId',
  cacheResponse({ ttlSeconds: 60, visibility: 'public', staleWhileRevalidateSeconds: 300 }),
  getFeedbackByProduct
);

// Protected routes
router.use(protect);

router.route('/')
  .get(getAllFeedback)
  .post(authorize('owner', 'manager', 'customer'), createFeedback);

router.get('/reviewable-products', authorize('customer'), getReviewableProducts);

router.route('/:id')
  .get(getFeedbackById)
  .put(authorize('owner', 'manager', 'customer'), updateFeedback)
  .delete(authorize('owner', 'customer'), deleteFeedback);

module.exports = router;
