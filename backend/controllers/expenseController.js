const Expense = require('../models/Expense');
const InventoryMovement = require('../models/InventoryMovement');
const Transaction = require('../models/Transaction');
const HealthRecord = require('../models/HealthRecord');
const Vaccination = require('../models/Vaccination');
const Animal = require('../models/Animal');
const Vendor = require('../models/Vendor');
const resolveBranchId = require('../utils/resolveBranch');
const { canAccessBranch, getScopedBranchQuery } = require('../utils/accessScope');

const editableFields = [
  'title',
  'category',
  'amount',
  'date',
  'description',
  'paidTo',
  'vendor',
  'invoiceNumber',
  'paymentStatus',
  'amountPaid',
  'paymentMethod',
  'paymentDueDate',
];

const isBlank = (value) => value === undefined || value === null || value === '';

const toNumber = (value, fallback = 0) => {
  if (isBlank(value)) return fallback;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const pickEditableFields = (body) =>
  editableFields.reduce((data, field) => {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      data[field] = body[field];
    }
    return data;
  }, {});

const computePayment = (data) => {
  const amount = toNumber(data.amount);
  const hasPaymentInput = !isBlank(data.paymentStatus) || !isBlank(data.amountPaid);
  let amountPaid = hasPaymentInput ? toNumber(data.amountPaid, 0) : amount;
  const requestedStatus = data.paymentStatus || (hasPaymentInput ? undefined : 'paid');

  if (requestedStatus === 'paid') amountPaid = amount;
  if (requestedStatus === 'unpaid') amountPaid = 0;
  if (amountPaid > amount) amountPaid = amount;

  const balanceDue = Math.max(amount - amountPaid, 0);
  const paymentStatus = amount > 0
    ? (balanceDue <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid')
    : requestedStatus || 'paid';

  return {
    amount,
    amountPaid,
    balanceDue,
    paymentStatus,
    paidAt: paymentStatus === 'paid' ? (data.paidAt || data.date || new Date()) : undefined,
  };
};

const normalizeExpenseData = async (body) => {
  const data = pickEditableFields(body);

  if (Object.prototype.hasOwnProperty.call(data, 'amount')) {
    data.amount = toNumber(data.amount);
  }

  if (data.vendor === '') data.vendor = undefined;
  if (data.paymentDueDate === '') data.paymentDueDate = undefined;
  if (data.paymentMethod === '') data.paymentMethod = undefined;

  if (data.vendor && !data.paidTo) {
    const vendor = await Vendor.findById(data.vendor).select('name');
    if (vendor) data.paidTo = vendor.name;
  }

  const payment = computePayment(data);
  return { ...data, ...payment };
};

const populateExpense = (query) =>
  query
    .populate('branch', 'name location')
    .populate('vendor', 'name contact email category status')
    .populate({
      path: 'inventoryMovement',
      select: 'inventory quantity unit type invoiceNumber',
      populate: { path: 'inventory', select: 'name category unit' },
    })
    .populate('transaction', 'type animalTag breed price party paymentStatus amountPaid balanceDue')
    .populate('healthRecord', 'animal condition treatment treatmentCost medicineVendor')
    .populate('vaccination', 'animal vaccineName cost medicineVendor')
    .populate('createdBy', 'name role');

const syncMovementPayment = async (expense) => {
  if (expense.source !== 'inventory_purchase' || !expense.inventoryMovement) return;

  await InventoryMovement.findByIdAndUpdate(expense.inventoryMovement, {
    vendor: expense.vendor,
    vendorName: expense.paidTo,
    invoiceNumber: expense.invoiceNumber,
    totalCost: expense.amount,
    amountPaid: expense.amountPaid,
    balanceDue: expense.balanceDue,
    paymentStatus: expense.paymentStatus,
    paymentDueDate: expense.paymentDueDate,
    paymentMethod: expense.paymentMethod,
    paidAt: expense.paidAt,
  });
};

const syncTransactionPayment = async (expense) => {
  if (expense.source !== 'animal_purchase' || !expense.transaction) return;

  await Transaction.findByIdAndUpdate(expense.transaction, {
    party: expense.paidTo,
    vendor: expense.vendor,
    invoiceNumber: expense.invoiceNumber,
    price: expense.amount,
    paymentStatus: expense.paymentStatus,
    amountPaid: expense.amountPaid,
    balanceDue: expense.balanceDue,
    paymentMethod: expense.paymentMethod,
    paymentDueDate: expense.paymentDueDate,
    paidAt: expense.paidAt,
  });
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

const syncHealthRecordExpense = async (expense) => {
  if (expense.source !== 'animal_health' || !expense.healthRecord) return;

  const record = await HealthRecord.findByIdAndUpdate(
    expense.healthRecord,
    {
      treatmentCost: expense.amount,
      medicineVendor: expense.vendor || null,
      date: expense.date,
      expense: expense._id,
    },
    { new: true }
  ).select('animal');

  if (record?.animal) {
    await syncAnimalLastCheckup(record.animal);
  }
};

const syncVaccinationExpense = async (expense) => {
  if (expense.source !== 'animal_vaccination' || !expense.vaccination) return;

  await Vaccination.findByIdAndUpdate(expense.vaccination, {
      cost: expense.amount,
      medicineVendor: expense.vendor || null,
    date: expense.date,
    expense: expense._id,
  });
};

/**
 * @desc    Get all expenses
 * @route   GET /api/expenses
 * @access  Owner, Manager
 */
const getExpenses = async (req, res, next) => {
  try {
    const expenses = await populateExpense(
      Expense.find(getScopedBranchQuery(req)).sort({ date: -1, createdAt: -1 })
    );
    res.json(expenses);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single expense
 * @route   GET /api/expenses/:id
 * @access  Owner, Manager
 */
const getExpenseById = async (req, res, next) => {
  try {
    const expense = await populateExpense(Expense.findById(req.params.id));
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    if (!canAccessBranch(expense, req)) {
      return res.status(403).json({ message: 'You can only access expenses from your assigned branch.' });
    }
    res.json(expense);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create expense
 * @route   POST /api/expenses
 * @access  Owner, Manager
 */
const createExpense = async (req, res, next) => {
  try {
    const expenseData = await normalizeExpenseData(req.body);
    expenseData.branch = await resolveBranchId(req);
    expenseData.source = 'manual';
    expenseData.createdBy = req.user?._id;

    const expense = await Expense.create(expenseData);
    res.status(201).json(await populateExpense(Expense.findById(expense._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update expense
 * @route   PUT /api/expenses/:id
 * @access  Owner, Manager
 */
const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    if (!canAccessBranch(expense, req)) {
      return res.status(403).json({ message: 'You can only update expenses from your assigned branch.' });
    }

    const mergedData = {
      ...expense.toObject(),
      ...req.body,
    };

    if (
      isBlank(expense.paymentStatus) &&
      !Object.prototype.hasOwnProperty.call(req.body, 'paymentStatus') &&
      !Object.prototype.hasOwnProperty.call(req.body, 'amountPaid')
    ) {
      delete mergedData.amountPaid;
      delete mergedData.balanceDue;
    }

    const updateData = await normalizeExpenseData(mergedData);

    Object.entries(updateData).forEach(([key, value]) => {
      expense[key] = value;
    });

    await expense.save();
    await syncMovementPayment(expense);
    await syncTransactionPayment(expense);
    await syncHealthRecordExpense(expense);
    await syncVaccinationExpense(expense);

    res.json(await populateExpense(Expense.findById(expense._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete expense
 * @route   DELETE /api/expenses/:id
 * @access  Owner, Manager
 */
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    if (!canAccessBranch(expense, req)) {
      return res.status(403).json({ message: 'You can only delete expenses from your assigned branch.' });
    }

    if (expense.source !== 'manual') {
      return res.status(400).json({
        message: 'This expense is synced from another module. Edit the source record or update its payment instead of deleting it here.',
      });
    }

    await expense.deleteOne();
    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getExpenses, getExpenseById, createExpense, updateExpense, deleteExpense };
