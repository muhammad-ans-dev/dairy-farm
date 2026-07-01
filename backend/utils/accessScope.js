const getUserFromRequestOrUser = (reqOrUser) => reqOrUser?.user || reqOrUser || {};

const getUserBranchId = (reqOrUser) => {
  const user = getUserFromRequestOrUser(reqOrUser);
  return user?.branch?._id || user?.branch || null;
};

const isManager = (reqOrUser) => getUserFromRequestOrUser(reqOrUser)?.role === 'manager';

const getScopedBranchQuery = (reqOrUser, branchField = 'branch') => {
  if (!isManager(reqOrUser)) return {};

  const branchId = getUserBranchId(reqOrUser);
  return branchId ? { [branchField]: branchId } : { _id: null };
};

const canAccessBranch = (doc, reqOrUser, branchField = 'branch') => {
  if (!isManager(reqOrUser)) return true;

  const branchId = getUserBranchId(reqOrUser);
  const docBranchId = doc?.[branchField]?._id || doc?.[branchField];
  return Boolean(branchId && docBranchId && String(docBranchId) === String(branchId));
};

module.exports = {
  canAccessBranch,
  getScopedBranchQuery,
  getUserBranchId,
  isManager,
};
