const express = require('express');
const router = express.Router();
const {
  createLog,
  getAllLogs,
  getLogById,
  deleteLog,
} = require('../controllers/activityLogController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * ActivityLog Routes
 * Owner   → full (create, view, delete)
 * Manager → view only
 * Customer → no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

// Create & Delete — owner only
router.post('/', authorize('owner'), createLog);
router.delete('/:id', authorize('owner'), deleteLog);

// Read — owner and manager
router.get('/', getAllLogs);
router.get('/:id', getLogById);

module.exports = router;
