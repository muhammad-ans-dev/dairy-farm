const express = require('express');
const router = express.Router();
const {
  createHealthRecord,
  getAllHealthRecords,
  getHealthRecordById,
  updateHealthRecord,
  deleteHealthRecord,
} = require('../controllers/healthRecordController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * HealthRecord Routes
 * Owner  → full CRUD
 * Manager → create, update, view
 * Customer → no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.route('/').get(getAllHealthRecords).post(createHealthRecord);
router.route('/:id').get(getHealthRecordById).put(updateHealthRecord).delete(authorize('owner'), deleteHealthRecord);

module.exports = router;
