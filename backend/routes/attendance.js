const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getAllAttendance,
  getAttendanceById,
  updateAttendance,
  deleteAttendance,
} = require('../controllers/attendanceController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Attendance Routes
 * Owner   → full CRUD
 * Manager → mark + view + update
 * Customer → no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.post('/', markAttendance);
router.get('/', getAllAttendance);
router.get('/:id', getAttendanceById);
router.put('/:id', updateAttendance);

// Delete — owner only
router.delete('/:id', authorize('owner'), deleteAttendance);

module.exports = router;
