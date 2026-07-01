const express = require('express');
const router = express.Router();
const {
  createEmployee,
  getAllEmployees,
  getEmployeeById,
  getEmployeeProfile,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Employee Routes
 * Owner   → full CRUD
 * Manager → full CRUD (own branch)
 * Customer → no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.get('/', getAllEmployees);
router.get('/:id/profile', getEmployeeProfile);
router.get('/:id', getEmployeeById);
router.post('/', createEmployee);
router.put('/:id', updateEmployee);
router.delete('/:id', authorize('owner'), deleteEmployee);

module.exports = router;
