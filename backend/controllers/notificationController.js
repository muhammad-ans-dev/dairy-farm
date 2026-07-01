const Notification = require('../models/Notification');

/** Helper: check if user is owner or manager */
const isAdmin = (user) => ['owner', 'manager'].includes(user.role);

/**
 * @desc    Create notification
 * @route   POST /api/notifications
 * @access  Owner
 */
const createNotification = async (req, res, next) => {
  try {
    // Owner allowlist
    const { user, title, message, type, isRead, link, branch } = req.body;
    const notifData = { user, title, message, type, isRead, link, branch };
    const notification = await Notification.create(notifData);
    res.status(201).json(notification);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all notifications
 * @route   GET /api/notifications
 * @access  Owner, Manager only
 */
const getAllNotifications = async (req, res, next) => {
  try {
    if (!isAdmin(req.user)) {
      return res.status(403).json({ message: 'Not authorized to access this resource' });
    }
    const notifications = await Notification.find()
      .populate('user', 'name email role')
      .populate('branch', 'name location')
      .sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get my notifications (user-specific + global)
 * @route   GET /api/notifications/my
 * @access  All authenticated
 */
const getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      $or: [{ user: req.user._id }, { user: null }, { user: { $exists: false } }],
    })
      .populate('branch', 'name location')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get unread count
 * @route   GET /api/notifications/unread-count
 * @access  All authenticated
 */
const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      $or: [{ user: req.user._id }, { user: null }, { user: { $exists: false } }],
      isRead: false,
    });
    res.json({ count });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all as read
 * @route   PUT /api/notifications/mark-all-read
 * @access  All authenticated
 */
const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        $or: [{ user: req.user._id }, { user: null }, { user: { $exists: false } }],
        isRead: false,
      },
      { isRead: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single notification
 * @route   GET /api/notifications/:id
 * @access  Owner, Manager, or notification owner
 */
const getNotificationById = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id)
      .populate('user', 'name email role');
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    // Customers can only view their own or global notifications
    if (req.user.role === 'customer') {
      const isOwner = notification.user && notification.user._id.toString() === req.user.id;
      const isGlobal = !notification.user;
      if (!isOwner && !isGlobal) {
        return res.status(403).json({ message: 'Not authorized to access this resource' });
      }
    }

    res.json(notification);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update notification (mark as read)
 * @route   PUT /api/notifications/:id
 * @access  Owner, Manager, or notification owner
 */
const updateNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    let updateData;

    // Customers can only update their own or global notifications
    if (req.user.role === 'customer') {
      const isOwner = notification.user && notification.user.toString() === req.user.id;
      const isGlobal = !notification.user;
      if (!isOwner && !isGlobal) {
        return res.status(403).json({ message: 'Not authorized to update this notification' });
      }
      // Customers can only mark as read
      const { isRead } = req.body;
      updateData = { isRead };
    } else {
      // Admin allowlist — cannot reassign user or branch
      const { title, message, type, isRead, link } = req.body;
      updateData = { title, message, type, isRead, link };
    }

    const updated = await Notification.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete notification
 * @route   DELETE /api/notifications/:id
 * @access  Owner
 */
const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    await notification.deleteOne();
    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createNotification,
  getAllNotifications,
  getMyNotifications,
  getUnreadCount,
  markAllRead,
  getNotificationById,
  updateNotification,
  deleteNotification,
};
