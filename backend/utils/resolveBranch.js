const Branch = require('../models/Branch');

const getBranchId = (branch) => branch?._id || branch || null;

const createBranchError = (message) => Object.assign(new Error(message), { statusCode: 400 });

/**
 * Resolves branch for branch-required CRUD entities.
 * Priority: manager's assigned branch -> payload branch -> owner's assigned fallback -> first active branch -> auto-created default branch.
 */
const resolveBranchId = async (req) => {
  const userBranch = getBranchId(req.user?.branch);
  if (req.user?.role === 'manager' && userBranch) {
    const activeUserBranch = await Branch.exists({ _id: userBranch, isActive: true });
    if (!activeUserBranch) {
      throw createBranchError('Your assigned branch is inactive. Please contact the owner.');
    }
    return userBranch;
  }

  if (req.user?.role === 'manager') {
    throw createBranchError('Please ask the owner to assign your account to a branch.');
  }

  if (req.body?.branch) {
    const activePayloadBranch = await Branch.exists({ _id: req.body.branch, isActive: true });
    if (!activePayloadBranch) {
      throw createBranchError('Please select an active branch.');
    }
    return req.body.branch;
  }

  if (userBranch) {
    const activeUserBranch = await Branch.exists({ _id: userBranch, isActive: true });
    if (!activeUserBranch) {
      throw createBranchError('Your assigned branch is inactive. Please contact the owner.');
    }
    return userBranch;
  }

  const existingBranch = await Branch.findOne({ isActive: true }).sort({ createdAt: 1 }).select('_id');
  if (existingBranch) return existingBranch._id;

  const defaultBranch = await Branch.create({
    name: 'Main Branch',
    location: 'Head Office',
    isActive: true,
  });

  return defaultBranch._id;
};

module.exports = resolveBranchId;

