const express = require('express');
const router = express.Router();
const {
  createSalary,
  getAllSalaries,
  getSalaryById,
  updateSalary,
  deleteSalary,
  createSalaryAdvance,
  getSalaryAdvances,
  cancelSalaryAdvance,
} = require('../controllers/salaryController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Salary Routes
 * Owner: full payroll access
 * Manager: view records for assigned branch
 * Customer: no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.get('/', getAllSalaries);
router.get('/advances', getSalaryAdvances);
router.post('/advances', authorize('owner'), createSalaryAdvance);
router.delete('/advances/:id', authorize('owner'), cancelSalaryAdvance);
router.get('/:id', getSalaryById);

router.post('/', authorize('owner'), createSalary);
router.put('/:id', authorize('owner'), updateSalary);
router.delete('/:id', authorize('owner'), deleteSalary);

module.exports = router;
