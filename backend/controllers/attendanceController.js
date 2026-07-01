const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const resolveBranchId = require('../utils/resolveBranch');

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const getBranchId = (branch) => branch?._id || branch || null;

const normalizeDate = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    throw createError('Please select a valid attendance date.');
  }
  date.setHours(0, 0, 0, 0);
  return date;
};

const buildTimeOnDate = (date, value) => {
  if (!value) return undefined;

  if (value instanceof Date || String(value).includes('T')) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) throw createError('Please enter a valid time.');
    return parsed;
  }

  const [hours, minutes] = String(value).split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw createError('Please enter a valid time.');
  }

  const time = new Date(date);
  time.setHours(hours, minutes, 0, 0);
  return time;
};

const getScopedBranchId = async (req) => {
  if (req.user?.role === 'manager') return resolveBranchId(req);
  return null;
};

const ensureBranchAccess = async (req, branchId) => {
  const scopedBranchId = await getScopedBranchId(req);
  if (!scopedBranchId) return;

  if (!branchId || branchId.toString() !== scopedBranchId.toString()) {
    throw createError('You can only manage attendance for your assigned branch.', 403);
  }
};

const getEmployeeForAttendance = async (employeeId, req, { requireActive = true } = {}) => {
  const employee = await Employee.findById(employeeId).select('name phone position branch status');
  if (!employee) throw createError('Employee not found.', 404);
  if (requireActive && employee.status !== 'active') {
    throw createError('Attendance can only be marked for active employees.');
  }

  await ensureBranchAccess(req, getBranchId(employee.branch));
  return employee;
};

const populateAttendance = (query) => query
  .populate('employee', 'name phone position status')
  .populate('branch', 'name location');

const ensureNoDuplicateAttendance = async ({ employeeId, date, excludeId }) => {
  const query = { employee: employeeId, date };
  if (excludeId) query._id = { $ne: excludeId };

  const existing = await Attendance.findOne(query).select('_id');
  if (existing) {
    throw createError('Attendance is already marked for this employee on this date.');
  }
};

/**
 * @desc    Mark attendance
 * @route   POST /api/attendance
 * @access  Owner, Manager
 */
const markAttendance = async (req, res, next) => {
  try {
    const employee = await getEmployeeForAttendance(req.body.employee, req);
    const date = normalizeDate(req.body.date);

    await ensureNoDuplicateAttendance({ employeeId: employee._id, date });

    const attendance = await Attendance.create({
      employee: employee._id,
      employeeName: employee.name,
      branch: getBranchId(employee.branch),
      date,
      status: req.body.status || 'present',
      checkIn: buildTimeOnDate(date, req.body.checkIn),
      checkOut: buildTimeOnDate(date, req.body.checkOut),
    });

    const populated = await populateAttendance(Attendance.findById(attendance._id));
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all attendance records
 * @route   GET /api/attendance
 * @access  Owner, Manager
 */
const getAllAttendance = async (req, res, next) => {
  try {
    const scopedBranchId = await getScopedBranchId(req);
    const query = scopedBranchId ? { branch: scopedBranchId } : {};

    const records = await populateAttendance(Attendance.find(query))
      .sort({ date: -1, createdAt: -1 });
    res.json(records);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single attendance record
 * @route   GET /api/attendance/:id
 * @access  Owner, Manager
 */
const getAttendanceById = async (req, res, next) => {
  try {
    const record = await populateAttendance(Attendance.findById(req.params.id));
    if (!record) return res.status(404).json({ message: 'Attendance record not found' });

    await ensureBranchAccess(req, getBranchId(record.branch));
    res.json(record);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update attendance record
 * @route   PUT /api/attendance/:id
 * @access  Owner, Manager
 */
const updateAttendance = async (req, res, next) => {
  try {
    const record = await Attendance.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Attendance record not found' });

    await ensureBranchAccess(req, getBranchId(record.branch));

    const employeeId = req.body.employee || record.employee;
    const employee = req.body.employee
      ? await getEmployeeForAttendance(req.body.employee, req)
      : await Employee.findById(employeeId).select('name branch status');

    if (req.body.employee && !employee) throw createError('Employee not found.', 404);

    const date = req.body.date ? normalizeDate(req.body.date) : normalizeDate(record.date);
    await ensureNoDuplicateAttendance({ employeeId, date, excludeId: record._id });

    if (employee) {
      record.employee = employee._id;
      record.employeeName = employee.name;
      record.branch = getBranchId(employee.branch);
    }
    record.date = date;
    if (req.body.status !== undefined) record.status = req.body.status;
    if (req.body.checkIn !== undefined) record.checkIn = buildTimeOnDate(date, req.body.checkIn);
    if (req.body.checkOut !== undefined) record.checkOut = buildTimeOnDate(date, req.body.checkOut);

    await record.save();

    const populated = await populateAttendance(Attendance.findById(record._id));
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete attendance record
 * @route   DELETE /api/attendance/:id
 * @access  Owner
 */
const deleteAttendance = async (req, res, next) => {
  try {
    const record = await Attendance.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Attendance record not found' });

    await record.deleteOne();
    res.json({ message: 'Attendance record deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { markAttendance, getAllAttendance, getAttendanceById, updateAttendance, deleteAttendance };
