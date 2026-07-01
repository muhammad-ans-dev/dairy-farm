const Salary = require('../models/Salary');
const SalaryAdvance = require('../models/SalaryAdvance');
const Employee = require('../models/Employee');
const resolveBranchId = require('../utils/resolveBranch');

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const VALID_MONTHS = new Set([
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]);

const VALID_ADVANCE_STATUSES = new Set(['open', 'partial', 'applied', 'cancelled']);

const getBranchId = (branch) => branch?._id || branch || null;

const getScopedBranchId = async (req) => {
  if (req.user?.role === 'manager') return resolveBranchId(req);
  return null;
};

const ensureBranchAccess = async (req, branchId) => {
  const scopedBranchId = await getScopedBranchId(req);
  if (!scopedBranchId) return;

  if (!branchId || branchId.toString() !== scopedBranchId.toString()) {
    throw createError('You can only view salary records for your assigned branch.', 403);
  }
};

const populateSalary = (query) => query
  .populate('employee', 'name phone position status salary')
  .populate('branch', 'name location')
  .populate('appliedAdvances.advance', 'amount remainingAmount status date');

const populateAdvance = (query) => query
  .populate('employee', 'name phone position status salary')
  .populate('branch', 'name location')
  .populate('applications.salary', 'month year amount status');

const getEmployeeForSalary = async (employeeId, req, { requireActive = true } = {}) => {
  const employee = await Employee.findById(employeeId).select('name phone position branch status salary');
  if (!employee) throw createError('Employee not found.', 404);
  if (requireActive && employee.status !== 'active') {
    throw createError('Salary can only be created for active employees.');
  }

  await ensureBranchAccess(req, getBranchId(employee.branch));
  return employee;
};

const normalizeNumber = (value, fieldName, { min = 0, required = false } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) throw createError(`Please enter ${fieldName}.`);
    return undefined;
  }

  const numberValue = Number(value);
  if (!Number.isFinite(numberValue) || numberValue < min) {
    throw createError(`Please enter a valid ${fieldName}.`);
  }
  return numberValue;
};

const normalizePaymentDate = (value) => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw createError('Please select a valid payment date.');
  return date;
};

const ensureNoDuplicateSalary = async ({ employeeId, month, year, excludeId }) => {
  const query = { employee: employeeId, month, year };
  if (excludeId) query._id = { $ne: excludeId };

  const existing = await Salary.findOne(query).select('_id');
  if (existing) {
    throw createError('Salary record already exists for this employee, month, and year.');
  }
};

const buildSalaryPayload = (body = {}) => {
  const payload = {};

  if (body.amount !== undefined) payload.amount = normalizeNumber(body.amount, 'salary amount', { min: 1 });
  if (body.advanceDeduction !== undefined) {
    payload.advanceDeduction = normalizeNumber(body.advanceDeduction, 'advance deduction');
  }
  if (body.amountPaid !== undefined) payload.amountPaid = normalizeNumber(body.amountPaid, 'paid amount');
  if (body.month !== undefined) {
    payload.month = body.month;
    if (!VALID_MONTHS.has(payload.month)) throw createError('Please select a valid salary month.');
  }
  if (body.year !== undefined) {
    payload.year = Number(body.year);
    if (!Number.isInteger(payload.year) || payload.year < 2000) {
      throw createError('Please enter a valid salary year.');
    }
  }
  if (body.status !== undefined) {
    payload.status = body.status;
    if (!['paid', 'partial', 'unpaid'].includes(payload.status)) {
      throw createError('Please select a valid salary status.');
    }
  }
  if (body.paymentDate !== undefined) payload.paymentDate = normalizePaymentDate(body.paymentDate);
  return payload;
};

const buildAdvancePayload = (body = {}) => {
  const amount = normalizeNumber(body.amount, 'advance amount', { min: 1, required: true });
  const date = normalizePaymentDate(body.date) || new Date();

  return {
    amount,
    date,
    reason: body.reason || '',
  };
};

const validateRequiredSalaryFields = (payload) => {
  if (!payload.month) throw createError('Please select a salary month.');
  if (!payload.year) throw createError('Please enter a salary year.');
  if (!payload.amount) throw createError('Please enter a salary amount.');
};

const calculateSalaryFields = (payload, existing = {}) => {
  const grossAmount = payload.amount !== undefined ? payload.amount : Number(existing.amount) || 0;
  const advanceDeduction = payload.advanceDeduction !== undefined
    ? payload.advanceDeduction
    : Number(existing.advanceDeduction) || 0;

  if (advanceDeduction > grossAmount) {
    throw createError('Advance deduction cannot be greater than the salary amount.');
  }

  const netPayable = Math.max(grossAmount - advanceDeduction, 0);
  let amountPaid;

  if (payload.amountPaid !== undefined) {
    amountPaid = payload.amountPaid;
  } else if (payload.status === 'paid') {
    amountPaid = netPayable;
  } else if (payload.status === 'unpaid') {
    amountPaid = 0;
  } else if (existing._id) {
    amountPaid = Math.min(Number(existing.amountPaid) || (existing.status === 'paid' ? netPayable : 0), netPayable);
  } else {
    amountPaid = 0;
  }

  if (amountPaid > netPayable) {
    throw createError('Paid amount cannot be greater than net payable salary.');
  }

  const balanceDue = Math.max(netPayable - amountPaid, 0);
  const status = balanceDue <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid';
  const paymentDate = amountPaid > 0
    ? (payload.paymentDate || existing.paymentDate || new Date())
    : undefined;

  return {
    amount: grossAmount,
    advanceDeduction,
    netPayable,
    amountPaid,
    balanceDue,
    status,
    paymentDate,
  };
};

const getAvailableAdvanceTotal = async (employeeId) => {
  const advances = await SalaryAdvance.find({
    employee: employeeId,
    status: { $in: ['open', 'partial'] },
    remainingAmount: { $gt: 0 },
  }).select('amount appliedAmount remainingAmount');

  return advances.reduce((sum, advance) => {
    const remaining = advance.remainingAmount ?? Math.max((advance.amount || 0) - (advance.appliedAmount || 0), 0);
    return sum + remaining;
  }, 0);
};

const assertAdvanceBalance = async (employeeId, deductionAmount) => {
  if (!deductionAmount) return;

  const available = await getAvailableAdvanceTotal(employeeId);
  if (deductionAmount > available) {
    throw createError(`Advance deduction cannot exceed available advance balance (${available}).`);
  }
};

const releaseAppliedAdvances = async (salary) => {
  if (!salary.appliedAdvances?.length) return;

  await Promise.all(salary.appliedAdvances.map(async (link) => {
    const advance = await SalaryAdvance.findById(link.advance);
    if (!advance) return;

    advance.applications = (advance.applications || []).filter((application) => (
      application.salary?.toString() !== salary._id.toString()
    ));
    await advance.save();
  }));

  salary.appliedAdvances = [];
};

const applyAdvancesToSalary = async (salary, deductionAmount) => {
  if (!deductionAmount) return [];

  let remainingToApply = deductionAmount;
  const appliedAdvances = [];
  const advances = await SalaryAdvance.find({
    employee: salary.employee,
    status: { $in: ['open', 'partial'] },
    remainingAmount: { $gt: 0 },
  }).sort({ date: 1, createdAt: 1 });

  for (const advance of advances) {
    if (remainingToApply <= 0) break;

    const available = advance.remainingAmount ?? Math.max((advance.amount || 0) - (advance.appliedAmount || 0), 0);
    const amountToApply = Math.min(available, remainingToApply);
    if (amountToApply <= 0) continue;

    advance.applications.push({
      salary: salary._id,
      amount: amountToApply,
      appliedAt: new Date(),
    });
    await advance.save();

    appliedAdvances.push({ advance: advance._id, amount: amountToApply });
    remainingToApply -= amountToApply;
  }

  if (remainingToApply > 0) {
    throw createError('Could not apply the full advance deduction. Please refresh and try again.');
  }

  return appliedAdvances;
};

/**
 * @desc    Create salary advance
 * @route   POST /api/salaries/advances
 * @access  Owner
 */
const createSalaryAdvance = async (req, res, next) => {
  try {
    const employee = await getEmployeeForSalary(req.body.employee, req);
    const payload = buildAdvancePayload(req.body);

    const advance = await SalaryAdvance.create({
      ...payload,
      employee: employee._id,
      employeeName: employee.name,
      branch: getBranchId(employee.branch),
      remainingAmount: payload.amount,
      createdBy: req.user?._id,
    });

    res.status(201).json(await populateAdvance(SalaryAdvance.findById(advance._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get salary advances
 * @route   GET /api/salaries/advances
 * @access  Owner, Manager
 */
const getSalaryAdvances = async (req, res, next) => {
  try {
    const scopedBranchId = await getScopedBranchId(req);
    const query = scopedBranchId ? { branch: scopedBranchId } : {};

    if (req.query.employee) query.employee = req.query.employee;
    if (req.query.status) {
      if (!VALID_ADVANCE_STATUSES.has(req.query.status)) {
        throw createError('Please select a valid advance status.');
      }
      query.status = req.query.status === 'open' ? { $in: ['open', 'partial'] } : req.query.status;
    }

    const advances = await populateAdvance(SalaryAdvance.find(query))
      .sort({ date: -1, createdAt: -1 });
    res.json(advances);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel unapplied salary advance
 * @route   DELETE /api/salaries/advances/:id
 * @access  Owner
 */
const cancelSalaryAdvance = async (req, res, next) => {
  try {
    const advance = await SalaryAdvance.findById(req.params.id);
    if (!advance) return res.status(404).json({ message: 'Salary advance not found' });

    await ensureBranchAccess(req, getBranchId(advance.branch));
    if (advance.appliedAmount > 0) {
      throw createError('Applied advances cannot be cancelled. Edit the salary record first.');
    }

    advance.status = 'cancelled';
    advance.remainingAmount = 0;
    await advance.save();

    res.json(await populateAdvance(SalaryAdvance.findById(advance._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create salary record
 * @route   POST /api/salaries
 * @access  Owner
 */
const createSalary = async (req, res, next) => {
  try {
    const employee = await getEmployeeForSalary(req.body.employee, req);
    const payload = buildSalaryPayload(req.body);
    validateRequiredSalaryFields(payload);

    await ensureNoDuplicateSalary({
      employeeId: employee._id,
      month: payload.month,
      year: payload.year,
    });

    const salaryFields = calculateSalaryFields(payload);
    await assertAdvanceBalance(employee._id, salaryFields.advanceDeduction);

    const salary = await Salary.create({
      ...payload,
      ...salaryFields,
      employee: employee._id,
      employeeName: employee.name,
      branch: getBranchId(employee.branch),
    });

    salary.appliedAdvances = await applyAdvancesToSalary(salary, salary.advanceDeduction);
    await salary.save();

    const populated = await populateSalary(Salary.findById(salary._id));
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all salary records
 * @route   GET /api/salaries
 * @access  Owner, Manager
 */
const getAllSalaries = async (req, res, next) => {
  try {
    const scopedBranchId = await getScopedBranchId(req);
    const query = scopedBranchId ? { branch: scopedBranchId } : {};

    const salaries = await populateSalary(Salary.find(query))
      .sort({ year: -1, createdAt: -1 });
    res.json(salaries);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single salary record
 * @route   GET /api/salaries/:id
 * @access  Owner, Manager
 */
const getSalaryById = async (req, res, next) => {
  try {
    const salary = await populateSalary(Salary.findById(req.params.id));
    if (!salary) return res.status(404).json({ message: 'Salary record not found' });

    await ensureBranchAccess(req, getBranchId(salary.branch));
    res.json(salary);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update salary
 * @route   PUT /api/salaries/:id
 * @access  Owner
 */
const updateSalary = async (req, res, next) => {
  try {
    const salary = await Salary.findById(req.params.id);
    if (!salary) return res.status(404).json({ message: 'Salary record not found' });

    await ensureBranchAccess(req, getBranchId(salary.branch));

    const employeeId = req.body.employee || salary.employee;
    const employee = req.body.employee
      ? await getEmployeeForSalary(req.body.employee, req, { requireActive: false })
      : await Employee.findById(employeeId).select('name branch status');

    const payload = buildSalaryPayload(req.body);
    const finalMonth = payload.month || salary.month;
    const finalYear = payload.year || salary.year;

    await ensureNoDuplicateSalary({
      employeeId,
      month: finalMonth,
      year: finalYear,
      excludeId: salary._id,
    });

    const salaryFields = calculateSalaryFields(payload, salary);

    await releaseAppliedAdvances(salary);

    Object.assign(salary, payload, salaryFields);
    if (employee) {
      salary.employee = employee._id;
      salary.employeeName = employee.name;
      salary.branch = getBranchId(employee.branch);
    }

    await assertAdvanceBalance(salary.employee, salary.advanceDeduction);
    salary.appliedAdvances = await applyAdvancesToSalary(salary, salary.advanceDeduction);
    await salary.save();

    const populated = await populateSalary(Salary.findById(salary._id));
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete salary record
 * @route   DELETE /api/salaries/:id
 * @access  Owner
 */
const deleteSalary = async (req, res, next) => {
  try {
    const salary = await Salary.findById(req.params.id);
    if (!salary) return res.status(404).json({ message: 'Salary record not found' });

    await releaseAppliedAdvances(salary);
    await salary.deleteOne();
    res.json({ message: 'Salary record deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSalary,
  getAllSalaries,
  getSalaryById,
  updateSalary,
  deleteSalary,
  createSalaryAdvance,
  getSalaryAdvances,
  cancelSalaryAdvance,
};
