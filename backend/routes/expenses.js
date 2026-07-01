const express = require('express');
const router = express.Router();
const {
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Expense Routes — Owner & Manager
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.route('/').get(getExpenses).post(createExpense);
router.route('/:id').get(getExpenseById).put(updateExpense).delete(deleteExpense);

module.exports = router;
