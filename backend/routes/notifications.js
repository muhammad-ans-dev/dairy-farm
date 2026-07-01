const express = require('express');
const router = express.Router();
const {
  createNotification,
  getAllNotifications,
  getMyNotifications,
  getUnreadCount,
  markAllRead,
  getNotificationById,
  updateNotification,
  deleteNotification,
} = require('../controllers/notificationController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Notification Routes
 * Owner    → full CRUD
 * Manager  → view + mark as read
 * Customer → view + mark as read
 */
router.use(protect);

// User-specific routes (must be before /:id to avoid conflict)
router.get('/my', getMyNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/mark-all-read', markAllRead);

// Create — owner only
router.post('/', authorize('owner'), createNotification);

// Read & Update (mark read) — all roles
router.get('/', getAllNotifications);
router.get('/:id', getNotificationById);
router.put('/:id', updateNotification);

// Delete — owner only
router.delete('/:id', authorize('owner'), deleteNotification);

module.exports = router;
