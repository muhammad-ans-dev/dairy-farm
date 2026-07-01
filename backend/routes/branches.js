const express = require('express');
const router = express.Router();
const {
  createBranch,
  getAllBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
} = require('../controllers/branchController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Branch Routes
 * Owner   → full CRUD
 * Manager → view only
 * Customer → no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

// Read — owner and manager
router.get('/', getAllBranches);
router.get('/:id', getBranchById);

// Create, Update, Delete — owner only
router.post('/', authorize('owner'), createBranch);
router.put('/:id', authorize('owner'), updateBranch);
router.delete('/:id', authorize('owner'), deleteBranch);

module.exports = router;
