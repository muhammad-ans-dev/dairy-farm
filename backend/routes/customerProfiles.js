const express = require('express');
const router = express.Router();
const {
  createProfile,
  getAllProfiles,
  getProfileById,
  getMyProfile,
  updateMyProfile,
  getMyFavorites,
  addFavoriteProduct,
  removeFavoriteProduct,
  updateProfile,
  deleteProfile,
} = require('../controllers/customerProfileController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

router.use(protect);

// My Profile — any authenticated user (must be BEFORE /:id routes)
router.get('/me', getMyProfile);
router.put('/me', updateMyProfile);
router.get('/me/favorites', getMyFavorites);
router.post('/me/favorites/:productId', addFavoriteProduct);
router.delete('/me/favorites/:productId', removeFavoriteProduct);

// Create — owner and customer
router.post('/', authorize('owner', 'customer'), createProfile);

// Read — all authenticated
router.get('/', getAllProfiles);
router.get('/:id', getProfileById);

// Update — owner and customer
router.put('/:id', authorize('owner', 'customer'), updateProfile);

// Delete — owner only
router.delete('/:id', authorize('owner'), deleteProfile);

module.exports = router;
