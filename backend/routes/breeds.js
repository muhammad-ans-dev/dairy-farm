const express = require('express');
const router = express.Router();
const {
  createBreed,
  getAllBreeds,
  getBreedById,
  updateBreed,
  deleteBreed,
} = require('../controllers/breedController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Breed Routes
 * GET    — all authenticated users
 * POST/PUT — Owner, Manager
 * DELETE — Owner only
 */
router.use(protect);

// Read — all roles
router.get('/', getAllBreeds);
router.get('/:id', getBreedById);

// Create & Update — owner and manager
router.post('/', authorize('owner', 'manager'), createBreed);
router.put('/:id', authorize('owner', 'manager'), updateBreed);

// Delete — owner only
router.delete('/:id', authorize('owner'), deleteBreed);

module.exports = router;
