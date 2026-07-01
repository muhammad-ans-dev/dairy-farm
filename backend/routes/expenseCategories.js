const express = require('express');
const router = express.Router();
const {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} = require('../controllers/expenseCategoryController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * ExpenseCategory Routes
 * Owner  → full CRUD
 * Manager → create, update, view
 * Customer → no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.route('/').get(getAllCategories).post(createCategory);
router.route('/:id').get(getCategoryById).put(updateCategory).delete(authorize('owner'), deleteCategory);

module.exports = router;
