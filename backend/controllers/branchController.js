const Branch = require('../models/Branch');
const User = require('../models/User');
const Animal = require('../models/Animal');
const Inventory = require('../models/Inventory');
const InventoryMovement = require('../models/InventoryMovement');
const Order = require('../models/Order');
const Expense = require('../models/Expense');
const Product = require('../models/Product');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Salary = require('../models/Salary');
const Delivery = require('../models/Delivery');
const Transaction = require('../models/Transaction');
const Payment = require('../models/Payment');
const Feedback = require('../models/Feedback');
const Notification = require('../models/Notification');
const Supplier = require('../models/Supplier');
const { getUserBranchId } = require('../utils/accessScope');

const linkedBranchModels = [
  { key: 'users', model: User },
  { key: 'animals', model: Animal },
  { key: 'inventory', model: Inventory },
  { key: 'inventoryMovements', model: InventoryMovement },
  { key: 'orders', model: Order },
  { key: 'expenses', model: Expense },
  { key: 'products', model: Product },
  { key: 'employees', model: Employee },
  { key: 'attendance', model: Attendance },
  { key: 'salaries', model: Salary },
  { key: 'deliveries', model: Delivery },
  { key: 'transactions', model: Transaction },
  { key: 'payments', model: Payment },
  { key: 'feedback', model: Feedback },
  { key: 'notifications', model: Notification },
  { key: 'suppliers', model: Supplier },
];

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildBranchPayload = (body = {}) => {
  const payload = {};

  if (body.name !== undefined) payload.name = String(body.name).trim();
  if (body.location !== undefined) payload.location = String(body.location || '').trim();
  if (body.contactNumber !== undefined) payload.contactNumber = String(body.contactNumber || '').trim();

  if (body.manager !== undefined) {
    payload.manager = body.manager || null;
  }

  if (body.isActive !== undefined) {
    if (body.isActive === true || body.isActive === 'true') payload.isActive = true;
    if (body.isActive === false || body.isActive === 'false') payload.isActive = false;
  }

  return payload;
};

const validateDuplicateBranch = async (name, excludeId) => {
  if (!name) return;

  const query = {
    name: { $regex: `^${escapeRegExp(name)}$`, $options: 'i' },
  };

  if (excludeId) query._id = { $ne: excludeId };

  const existing = await Branch.findOne(query).select('_id name');
  if (existing) {
    throw createError('A branch with this name already exists.');
  }
};

const validateManager = async (managerId, branchId) => {
  if (!managerId) return null;

  const manager = await User.findOne({ _id: managerId, role: 'manager', status: 'active' }).select('name branch role status');
  if (!manager) {
    throw createError('Please select an active manager user for this branch.');
  }

  const assignedUserBranch = getUserBranchId(manager);
  if (assignedUserBranch && branchId && assignedUserBranch.toString() !== branchId.toString()) {
    throw createError('This manager is already assigned to another branch.');
  }

  if (assignedUserBranch && !branchId) {
    throw createError('This manager is already assigned to another branch.');
  }

  const assignedBranchQuery = { manager: managerId };
  if (branchId) assignedBranchQuery._id = { $ne: branchId };

  const assignedBranch = await Branch.findOne(assignedBranchQuery).select('name');
  if (assignedBranch) {
    throw createError(`This manager is already assigned to ${assignedBranch.name}.`);
  }

  return manager;
};

const syncManagerBranch = async (branch, previousManagerId) => {
  const currentManagerId = branch.manager ? branch.manager.toString() : null;
  const oldManagerId = previousManagerId ? previousManagerId.toString() : null;

  if (oldManagerId && oldManagerId !== currentManagerId) {
    await User.updateOne({ _id: oldManagerId, branch: branch._id }, { $unset: { branch: '' } });
  }

  if (currentManagerId) {
    await User.findByIdAndUpdate(currentManagerId, { branch: branch._id });
  }
};

const getLinkedRecordCounts = async (branchId) => {
  const entries = await Promise.all(
    linkedBranchModels.map(async ({ key, model }) => [key, await model.countDocuments({ branch: branchId })])
  );

  return Object.fromEntries(entries);
};

const getBranchQueryForUser = (req) => {
  if (req.user?.role !== 'manager') return {};

  const branchId = getUserBranchId(req.user);
  if (!branchId) return { _id: null };

  return { _id: branchId };
};

const ensureManagerCanReadBranch = (req, branchId) => {
  if (req.user?.role !== 'manager') return;

  const userBranchId = getUserBranchId(req.user);
  if (!userBranchId || userBranchId.toString() !== branchId.toString()) {
    throw createError('You can only view your assigned branch.', 403);
  }
};

/**
 * @desc    Create branch
 * @route   POST /api/branches
 * @access  Owner
 */
const createBranch = async (req, res, next) => {
  try {
    const payload = buildBranchPayload(req.body);

    await validateDuplicateBranch(payload.name);
    await validateManager(payload.manager);

    if (payload.isActive === false && payload.manager) {
      throw createError('Activate the branch before assigning a manager.');
    }

    const branch = await Branch.create(payload);
    await syncManagerBranch(branch);

    const populated = await Branch.findById(branch._id).populate('manager', 'name email role status');
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all branches
 * @route   GET /api/branches
 * @access  Owner, Manager
 */
const getAllBranches = async (req, res, next) => {
  try {
    const branches = await Branch.find(getBranchQueryForUser(req))
      .populate('manager', 'name email role status branch')
      .sort({ isActive: -1, createdAt: -1 });
    res.json(branches);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single branch
 * @route   GET /api/branches/:id
 * @access  Owner, Manager
 */
const getBranchById = async (req, res, next) => {
  try {
    ensureManagerCanReadBranch(req, req.params.id);

    const branch = await Branch.findById(req.params.id).populate('manager', 'name email role status branch');
    if (!branch) {
      return res.status(404).json({ message: 'Branch not found' });
    }
    res.json(branch);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update branch
 * @route   PUT /api/branches/:id
 * @access  Owner
 */
const updateBranch = async (req, res, next) => {
  try {
    const branch = await Branch.findById(req.params.id);
    if (!branch) {
      return res.status(404).json({ message: 'Branch not found' });
    }

    const payload = buildBranchPayload(req.body);
    const previousManagerId = branch.manager;

    if (payload.name) await validateDuplicateBranch(payload.name, branch._id);

    const finalIsActive = payload.isActive !== undefined ? payload.isActive : branch.isActive;
    if (!finalIsActive && payload.manager) {
      throw createError('Activate the branch before assigning a manager.');
    }

    if (payload.isActive === false && branch.isActive) {
      const activeBranchCount = await Branch.countDocuments({ isActive: true });
      if (activeBranchCount <= 1) {
        throw createError('At least one active branch is required.');
      }
      payload.manager = null;
    }

    if (payload.manager) {
      await validateManager(payload.manager, branch._id);
    }

    Object.assign(branch, payload);
    await branch.save();
    await syncManagerBranch(branch, previousManagerId);

    const populated = await Branch.findById(branch._id).populate('manager', 'name email role status branch');
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Deactivate branch
 * @route   DELETE /api/branches/:id
 * @access  Owner
 */
const deleteBranch = async (req, res, next) => {
  try {
    const branch = await Branch.findById(req.params.id);
    if (!branch) {
      return res.status(404).json({ message: 'Branch not found' });
    }

    if (!branch.isActive) {
      return res.json({ message: 'Branch is already inactive' });
    }

    const activeBranchCount = await Branch.countDocuments({ isActive: true });
    if (activeBranchCount <= 1) {
      throw createError('At least one active branch is required.');
    }

    const previousManagerId = branch.manager;
    const linkedCounts = await getLinkedRecordCounts(branch._id);

    branch.isActive = false;
    branch.manager = null;
    await branch.save();
    await syncManagerBranch(branch, previousManagerId);

    res.json({
      message: 'Branch deactivated successfully. Existing records are kept for history.',
      linkedCounts,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createBranch, getAllBranches, getBranchById, updateBranch, deleteBranch };
