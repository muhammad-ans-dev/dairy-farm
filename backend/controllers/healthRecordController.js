const HealthRecord = require('../models/HealthRecord');
const Animal = require('../models/Animal');
const Expense = require('../models/Expense');
const Vendor = require('../models/Vendor');
const Branch = require('../models/Branch');
const resolveBranchId = require('../utils/resolveBranch');
const { canAccessBranch, getUserBranchId } = require('../utils/accessScope');

const isBlank = (value) => value === undefined || value === null || value === '';

const toNumber = (value, fallback = 0) => {
  if (isBlank(value)) return fallback;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const buildHealthRecordPayload = (body = {}) => {
  const payload = { ...body };
  const doctorName = payload.veterinarian || payload.doctorName || '';
  if (doctorName) {
    payload.veterinarian = doctorName;
    payload.doctorName = doctorName;
  }
  return payload;
};

const populateHealthRecord = (query) =>
  query
    .populate('animal', 'tag name breed status branch')
    .populate('medicineVendor', 'name contact category status')
    .populate('expense', 'amount amountPaid balanceDue paymentStatus source');

const canAccessAnimal = (animal, req) => canAccessBranch(animal, req);

const getScopedAnimalIds = async (req) => {
  if (req.user?.role !== 'manager') return null;
  const branchId = getUserBranchId(req);
  if (!branchId) return [];
  return Animal.find({ branch: branchId }).distinct('_id');
};

const assertActiveAnimal = async (animalId, req, res) => {
  const animal = await Animal.findById(animalId).select('tag name breed status branch');
  if (!animal) {
    res.status(404).json({ message: 'Animal not found' });
    return null;
  }
  if (!canAccessAnimal(animal, req)) {
    res.status(403).json({ message: 'You can only manage health records for your assigned branch.' });
    return null;
  }
  if (animal.status !== 'active') {
    res.status(400).json({ message: 'New health records can only be added for active animals.' });
    return null;
  }
  const activeBranch = animal.branch && await Branch.exists({
    _id: animal.branch,
    isActive: true,
  });
  if (!activeBranch) {
    res.status(400).json({
      message: 'Assign this animal to an active branch before adding a health record.',
    });
    return null;
  }
  return animal;
};

const syncAnimalLastCheckup = async (animalId) => {
  if (!animalId) return;

  const latestRecord = await HealthRecord.findOne({ animal: animalId }).sort({ date: -1 }).select('date');
  if (latestRecord?.date) {
    await Animal.findByIdAndUpdate(animalId, { $set: { lastCheckup: latestRecord.date } });
  } else {
    await Animal.findByIdAndUpdate(animalId, { $unset: { lastCheckup: '' } });
  }
};

const buildPaymentFields = (existingExpense, amount, date) => {
  const amountPaid = existingExpense ? Math.min(toNumber(existingExpense.amountPaid, 0), amount) : amount;
  const balanceDue = Math.max(amount - amountPaid, 0);
  const paymentStatus = amount > 0
    ? (balanceDue <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid')
    : 'paid';

  return {
    amountPaid,
    balanceDue,
    paymentStatus,
    paymentMethod: existingExpense?.paymentMethod,
    paymentDueDate: existingExpense?.paymentDueDate,
    paidAt: paymentStatus === 'paid' ? (existingExpense?.paidAt || date || new Date()) : undefined,
  };
};

const syncHealthExpense = async (record, req) => {
  const amount = toNumber(record.treatmentCost, 0);

  if (amount <= 0) {
    await Expense.deleteMany({ healthRecord: record._id });
    if (record.expense) {
      record.expense = undefined;
      await record.save();
    }
    return null;
  }

  const [animal, vendor, existingExpense] = await Promise.all([
    Animal.findById(record.animal).select('tag name branch'),
    record.medicineVendor ? Vendor.findById(record.medicineVendor).select('name') : null,
    Expense.findOne({ healthRecord: record._id }),
  ]);

  const paidTo = vendor?.name || record.clinicOrHospitalName || record.veterinarian || record.doctorName || 'Medical Service';
  const paymentFields = buildPaymentFields(existingExpense, amount, record.date);
  const expense = await Expense.findOneAndUpdate(
    { healthRecord: record._id },
    {
      title: `${animal?.tag || animal?.name || 'Animal'} health record`,
      category: 'medical',
      amount,
      date: record.date,
      description: record.treatment || record.diagnosis || record.condition,
      paidTo,
      vendor: record.medicineVendor || null,
      source: 'animal_health',
      healthRecord: record._id,
      branch: animal?.branch || await resolveBranchId(req),
      createdBy: req.user?._id,
      ...paymentFields,
    },
    { upsert: true, new: true, runValidators: true }
  );

  if (!record.expense || record.expense.toString() !== expense._id.toString()) {
    record.expense = expense._id;
    await record.save();
  }

  return expense;
};

/**
 * @desc    Create health record
 * @route   POST /api/health-records
 * @access  Owner, Manager
 */
const createHealthRecord = async (req, res, next) => {
  try {
    const payload = buildHealthRecordPayload(req.body);
    const animal = await assertActiveAnimal(payload.animal, req, res);
    if (!animal) return;

    const record = await HealthRecord.create(payload);
    await syncAnimalLastCheckup(animal._id);
    await syncHealthExpense(record, req);

    res.status(201).json(await populateHealthRecord(HealthRecord.findById(record._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all health records
 * @route   GET /api/health-records
 * @access  Owner, Manager
 */
const getAllHealthRecords = async (req, res, next) => {
  try {
    const animalIds = await getScopedAnimalIds(req);
    const query = animalIds ? { animal: { $in: animalIds } } : {};
    const records = await populateHealthRecord(HealthRecord.find(query))
      .sort({ date: -1 });
    res.json(records);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single health record
 * @route   GET /api/health-records/:id
 * @access  Owner, Manager
 */
const getHealthRecordById = async (req, res, next) => {
  try {
    const record = await populateHealthRecord(HealthRecord.findById(req.params.id));
    if (!record) {
      return res.status(404).json({ message: 'Health record not found' });
    }
    if (req.user?.role === 'manager' && !canAccessAnimal(record.animal, req)) {
      return res.status(403).json({ message: 'You can only access health records for your assigned branch.' });
    }
    res.json(record);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update health record
 * @route   PUT /api/health-records/:id
 * @access  Owner, Manager
 */
const updateHealthRecord = async (req, res, next) => {
  try {
    const record = await HealthRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Health record not found' });
    }
    const currentAnimal = await Animal.findById(record.animal).select('branch');
    if (!currentAnimal || !canAccessAnimal(currentAnimal, req)) {
      return res.status(403).json({ message: 'You can only update health records for your assigned branch.' });
    }

    const oldAnimalId = record.animal?.toString();
    const payload = buildHealthRecordPayload(req.body);
    if (payload.animal && payload.animal !== oldAnimalId) {
      const animal = await assertActiveAnimal(payload.animal, req, res);
      if (!animal) return;
    }

    Object.entries(payload).forEach(([key, value]) => {
      record[key] = value;
    });

    await record.save();
    await syncAnimalLastCheckup(oldAnimalId);
    if (record.animal?.toString() !== oldAnimalId) {
      await syncAnimalLastCheckup(record.animal);
    }
    await syncHealthExpense(record, req);

    res.json(await populateHealthRecord(HealthRecord.findById(record._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete health record
 * @route   DELETE /api/health-records/:id
 * @access  Owner
 */
const deleteHealthRecord = async (req, res, next) => {
  try {
    const record = await HealthRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Health record not found' });
    }
    const animalId = record.animal;
    await Expense.deleteMany({ healthRecord: record._id });
    await record.deleteOne();
    await syncAnimalLastCheckup(animalId);
    res.json({ message: 'Health record deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createHealthRecord, getAllHealthRecords, getHealthRecordById, updateHealthRecord, deleteHealthRecord };
