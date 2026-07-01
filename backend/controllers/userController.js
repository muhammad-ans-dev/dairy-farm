const User = require('../models/User');
const Branch = require('../models/Branch');

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const getBranchId = (branch) => branch?._id || branch || null;

const validateAssignableBranch = async (branchId, userId) => {
  if (!branchId) return null;

  const branch = await Branch.findOne({ _id: branchId, isActive: true }).select('name manager isActive');
  if (!branch) {
    throw createError('Please select an active branch.');
  }

  const assignedManager = getBranchId(branch.manager);
  if (assignedManager && (!userId || assignedManager.toString() !== userId.toString())) {
    throw createError(`This branch is already managed by another user.`);
  }

  return branch;
};

const syncUserManagedBranch = async (user) => {
  if (user.role !== 'manager' || user.status !== 'active' || !user.branch) {
    if (user.branch) {
      user.branch = undefined;
      await user.save();
    }
    await Branch.updateMany({ manager: user._id }, { $unset: { manager: '' } });
    return;
  }

  const branch = await validateAssignableBranch(user.branch, user._id);
  await Branch.updateMany({ manager: user._id }, { $unset: { manager: '' } });
  branch.manager = user._id;
  await branch.save();
};

const toUserResponse = async (userId) => User.findById(userId).select('-password').populate('branch', 'name location isActive');

/**
 * @desc    Get all users
 * @route   GET /api/users
 * @access  Owner only
 */
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('-password')
      .populate('branch', 'name location isActive')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single user by ID
 * @route   GET /api/users/:id
 * @access  Owner only
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('branch', 'name location isActive');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new user (admin creates)
 * @route   POST /api/users
 * @access  Owner only
 */
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, status, branch } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email, and password' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const userData = { name, email, password, role, status };

    if (role === 'manager' && status !== 'inactive' && branch) {
      await validateAssignableBranch(branch);
      userData.branch = branch;
    }

    const user = await User.create(userData);
    await syncUserManagedBranch(user);

    const userResponse = await toUserResponse(user._id);
    res.status(201).json(userResponse);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user
 * @route   PUT /api/users/:id
 * @access  Owner only
 */
const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, status, branch } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const nextRole = role || user.role;
    const nextStatus = status || user.status;

    if (branch && nextRole === 'manager' && nextStatus !== 'inactive') {
      await validateAssignableBranch(branch, user._id);
    }

    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;
    if (status) user.status = status;

    if (nextRole === 'manager' && nextStatus !== 'inactive') {
      if (branch !== undefined) user.branch = branch || undefined;
    } else {
      user.branch = undefined;
    }

    // If password is being updated, it will be hashed by pre-save hook
    if (req.body.password) user.password = req.body.password;

    await user.save();
    await syncUserManagedBranch(user);

    const userResponse = await toUserResponse(user._id);
    res.json(userResponse);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete user
 * @route   DELETE /api/users/:id
 * @access  Owner only
 */
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Branch.updateMany({ manager: user._id }, { $unset: { manager: '' } });
    await user.deleteOne();
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUserById, createUser, updateUser, deleteUser };
