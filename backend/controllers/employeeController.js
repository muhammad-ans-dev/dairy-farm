const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Salary = require('../models/Salary');
const SalaryAdvance = require('../models/SalaryAdvance');
const resolveBranchId = require('../utils/resolveBranch');

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const getBranchId = (branch) => branch?._id || branch || null;

const populateEmployee = (query) => query.populate('branch', 'name location isActive');

const populateSalaryRecord = (query) => query
  .populate('branch', 'name location')
  .populate('appliedAdvances.advance', 'amount remainingAmount status date');

const populateAdvanceRecord = (query) => query
  .populate('branch', 'name location')
  .populate('applications.salary', 'month year amount status');

const getScopedBranchId = async (req) => {
  if (req.user?.role === 'manager') return resolveBranchId(req);
  return null;
};

const buildEmployeePayload = (body = {}) => {
  const allowed = [
    'name',
    'phone',
    'cnic',
    'position',
    'department',
    'salary',
    'joiningDate',
    'address',
    'emergencyContact',
    'status',
  ];

  return allowed.reduce((payload, field) => {
    if (body[field] !== undefined) payload[field] = body[field];
    return payload;
  }, {});
};

const ensureEmployeeAccess = async (req, employee) => {
  const scopedBranchId = await getScopedBranchId(req);
  if (!scopedBranchId) return;

  const employeeBranchId = getBranchId(employee.branch);
  if (!employeeBranchId || employeeBranchId.toString() !== scopedBranchId.toString()) {
    throw createError('You can only manage employees for your assigned branch.', 403);
  }
};

/**
 * @desc    Create employee
 * @route   POST /api/employees
 * @access  Owner, Manager
 */
const createEmployee = async (req, res, next) => {
  try {
    const payload = buildEmployeePayload(req.body);
    payload.branch = await resolveBranchId(req);

    const employee = await Employee.create(payload);
    const populated = await populateEmployee(Employee.findById(employee._id));
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all employees
 * @route   GET /api/employees
 * @access  Owner, Manager
 */
const getAllEmployees = async (req, res, next) => {
  try {
    const scopedBranchId = await getScopedBranchId(req);
    const query = scopedBranchId ? { branch: scopedBranchId } : {};

    const employees = await populateEmployee(Employee.find(query))
      .sort({ status: 1, name: 1 });
    res.json(employees);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single employee
 * @route   GET /api/employees/:id
 * @access  Owner, Manager
 */
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await populateEmployee(Employee.findById(req.params.id));
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    await ensureEmployeeAccess(req, employee);
    res.json(employee);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get employee profile with attendance, salary, and advance history
 * @route   GET /api/employees/:id/profile
 * @access  Owner, Manager
 */
const getEmployeeProfile = async (req, res, next) => {
  try {
    const employee = await populateEmployee(Employee.findById(req.params.id));
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    await ensureEmployeeAccess(req, employee);

    const employeeId = employee._id;
    const [
      attendance,
      salaries,
      advances,
      attendanceStats,
      salaryStats,
      openAdvanceStats,
    ] = await Promise.all([
      Attendance.find({ employee: employeeId }).sort({ date: -1 }).limit(12),
      populateSalaryRecord(Salary.find({ employee: employeeId }).sort({ year: -1, createdAt: -1 }).limit(12)),
      populateAdvanceRecord(SalaryAdvance.find({ employee: employeeId }).sort({ date: -1, createdAt: -1 }).limit(12)),
      Attendance.aggregate([
        { $match: { employee: employeeId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Salary.aggregate([
        { $match: { employee: employeeId } },
        {
          $group: {
            _id: null,
            grossSalary: { $sum: '$amount' },
            advanceDeducted: { $sum: { $ifNull: ['$advanceDeduction', 0] } },
            netPayable: { $sum: { $ifNull: ['$netPayable', '$amount'] } },
            paidAmount: { $sum: { $ifNull: ['$amountPaid', { $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0] }] } },
            balanceDue: { $sum: { $ifNull: ['$balanceDue', { $cond: [{ $eq: ['$status', 'unpaid'] }, '$amount', 0] }] } },
            records: { $sum: 1 },
          },
        },
      ]),
      SalaryAdvance.aggregate([
        { $match: { employee: employeeId, status: { $in: ['open', 'partial'] } } },
        {
          $group: {
            _id: null,
            openAdvanceBalance: { $sum: '$remainingAmount' },
            openAdvances: { $sum: 1 },
          },
        },
      ]),
    ]);

    const attendanceMap = attendanceStats.reduce((map, item) => {
      map[item._id] = item.count;
      return map;
    }, {});

    res.json({
      employee,
      attendance,
      salaries,
      advances,
      derivedStats: {
        attendance: {
          present: attendanceMap.present || 0,
          absent: attendanceMap.absent || 0,
          leave: attendanceMap.leave || 0,
        },
        salary: salaryStats[0] || {
          grossSalary: 0,
          advanceDeducted: 0,
          netPayable: 0,
          paidAmount: 0,
          balanceDue: 0,
          records: 0,
        },
        advances: openAdvanceStats[0] || {
          openAdvanceBalance: 0,
          openAdvances: 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update employee
 * @route   PUT /api/employees/:id
 * @access  Owner, Manager
 */
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    await ensureEmployeeAccess(req, employee);

    const payload = buildEmployeePayload(req.body);
    if (req.user?.role === 'owner' && req.body.branch) {
      payload.branch = await resolveBranchId(req);
    }
    if (!employee.branch && !payload.branch) {
      payload.branch = await resolveBranchId(req);
    }

    Object.assign(employee, payload);
    await employee.save();

    const populated = await populateEmployee(Employee.findById(employee._id));
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Deactivate employee
 * @route   DELETE /api/employees/:id
 * @access  Owner
 */
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const [attendanceCount, salaryCount] = await Promise.all([
      Attendance.countDocuments({ employee: employee._id }),
      Salary.countDocuments({ employee: employee._id }),
    ]);

    employee.status = 'inactive';
    await employee.save();

    res.json({
      message: attendanceCount || salaryCount
        ? 'Employee deactivated. Attendance and salary history is preserved.'
        : 'Employee deactivated successfully.',
      linkedCounts: { attendance: attendanceCount, salaries: salaryCount },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEmployee,
  getAllEmployees,
  getEmployeeById,
  getEmployeeProfile,
  updateEmployee,
  deleteEmployee,
};
