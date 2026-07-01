const ActivityLog = require('../models/ActivityLog');

/**
 * @desc    Create activity log
 * @route   POST /api/activity-logs
 * @access  Owner
 */
const createLog = async (req, res, next) => {
  try {
    const log = await ActivityLog.create(req.body);
    res.status(201).json(log);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all activity logs
 * @route   GET /api/activity-logs
 * @access  Owner, Manager
 */
const getAllLogs = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find()
      .populate('user', 'name email role')
      .sort({ createdAt: -1 });
    res.json(logs);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single activity log
 * @route   GET /api/activity-logs/:id
 * @access  Owner, Manager
 */
const getLogById = async (req, res, next) => {
  try {
    const log = await ActivityLog.findById(req.params.id)
      .populate('user', 'name email role');
    if (!log) {
      return res.status(404).json({ message: 'Activity log not found' });
    }
    res.json(log);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete activity log
 * @route   DELETE /api/activity-logs/:id
 * @access  Owner
 */
const deleteLog = async (req, res, next) => {
  try {
    const log = await ActivityLog.findById(req.params.id);
    if (!log) {
      return res.status(404).json({ message: 'Activity log not found' });
    }
    await log.deleteOne();
    res.json({ message: 'Activity log deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createLog, getAllLogs, getLogById, deleteLog };
