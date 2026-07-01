const Transaction = require('../models/Transaction');
const Animal = require('../models/Animal');
const Expense = require('../models/Expense');
const Vendor = require('../models/Vendor');
const Branch = require('../models/Branch');
const resolveBranchId = require('../utils/resolveBranch');
const { canAccessBranch, getScopedBranchQuery } = require('../utils/accessScope');
const {
  ensureUniqueAnimalTag,
  findAnimalByTag,
  normalizeAnimalTag,
} = require('../utils/animalTag');

const paymentMethods = ['cash', 'bank_transfer', 'card', 'cheque', 'other'];

const isBlank = (value) => value === undefined || value === null || value === '';

const toNumber = (value, fallback = 0) => {
  if (isBlank(value)) return fallback;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const computePayment = (body, fallbackAmount) => {
  const price = toNumber(body.price, fallbackAmount);
  const hasPaymentInput = !isBlank(body.paymentStatus) || !isBlank(body.amountPaid);
  const requestedStatus = body.paymentStatus || (hasPaymentInput ? undefined : 'paid');
  let amountPaid = hasPaymentInput ? toNumber(body.amountPaid, 0) : price;

  if (requestedStatus === 'paid') amountPaid = price;
  if (requestedStatus === 'unpaid') amountPaid = 0;
  if (amountPaid > price) amountPaid = price;

  const balanceDue = Math.max(price - amountPaid, 0);
  const paymentStatus = price > 0
    ? (balanceDue <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid')
    : requestedStatus || 'paid';

  return {
    price,
    amountPaid,
    balanceDue,
    paymentStatus,
    paymentDueDate: isBlank(body.paymentDueDate) ? undefined : body.paymentDueDate,
    paymentMethod: paymentMethods.includes(body.paymentMethod) ? body.paymentMethod : undefined,
    paidAt: paymentStatus === 'paid' ? (body.paidAt || body.date || new Date()) : undefined,
  };
};

const buildTransactionData = (body, type, fallbackBreed, branchId, user) => {
  const payment = computePayment(body);

  return {
    type,
    animalTag: normalizeAnimalTag(body.animalTag),
    animal: body.animal || undefined,
    breed: body.breed || fallbackBreed,
    price: payment.price,
    party: body.party,
    partyContact: body.partyContact,
    vendor: body.vendor || undefined,
    invoiceNumber: body.invoiceNumber,
    receiptNumber: body.receiptNumber,
    paymentStatus: payment.paymentStatus,
    amountPaid: payment.amountPaid,
    balanceDue: payment.balanceDue,
    paymentMethod: payment.paymentMethod,
    paymentDueDate: payment.paymentDueDate,
    paidAt: payment.paidAt,
    branch: branchId,
    createdBy: user?._id,
    date: body.date,
    notes: body.notes,
  };
};

const populateTransaction = (query) =>
  query
    .populate('animal', 'tag name breed status branch')
    .populate('vendor', 'name contact category status')
    .populate('branch', 'name location')
    .populate('expense', 'amount amountPaid balanceDue paymentStatus source');

const normalizeTransactionForResponse = (transaction) => {
  const data = typeof transaction.toObject === 'function' ? transaction.toObject() : { ...transaction };
  const price = toNumber(data.price);
  const amountPaid = isBlank(data.amountPaid) && isBlank(data.paymentStatus) ? price : toNumber(data.amountPaid, 0);
  const balanceDue = isBlank(data.balanceDue) && isBlank(data.paymentStatus)
    ? 0
    : Math.max(price - amountPaid, 0);

  return {
    ...data,
    amountPaid,
    balanceDue,
    paymentStatus: data.paymentStatus || (balanceDue <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid'),
  };
};

const syncPurchaseExpense = async (transaction) => {
  if (transaction.type !== 'purchase') return null;

  const expenseData = {
    title: `${transaction.animalTag} animal purchase`,
    category: 'animals',
    amount: transaction.price,
    date: transaction.date,
    description: transaction.notes || `Animal purchase: ${transaction.animalTag}${transaction.breed ? ` (${transaction.breed})` : ''}`,
    paidTo: transaction.party,
    vendor: transaction.vendor,
    invoiceNumber: transaction.invoiceNumber,
    paymentStatus: transaction.paymentStatus,
    amountPaid: transaction.amountPaid,
    balanceDue: transaction.balanceDue,
    paymentMethod: transaction.paymentMethod,
    paymentDueDate: transaction.paymentDueDate,
    paidAt: transaction.paidAt,
    source: 'animal_purchase',
    transaction: transaction._id,
    branch: transaction.branch,
    createdBy: transaction.createdBy,
  };

  const expense = await Expense.findOneAndUpdate(
    { transaction: transaction._id },
    expenseData,
    { upsert: true, new: true, runValidators: true }
  );

  if (!transaction.expense || transaction.expense.toString() !== expense._id.toString()) {
    transaction.expense = expense._id;
    await transaction.save();
  }

  return expense;
};

/**
 * @desc    Get all transactions
 * @route   GET /api/sales/transactions
 * @access  Owner, Manager
 */
const getTransactions = async (req, res, next) => {
  try {
    const transactions = await populateTransaction(
      Transaction.find(getScopedBranchQuery(req)).sort({ date: -1, createdAt: -1 })
    );
    res.json(transactions.map(normalizeTransactionForResponse));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Purchase animal (create purchase transaction)
 * @route   POST /api/sales/purchase
 * @access  Owner, Manager
 */
const purchaseAnimal = async (req, res, next) => {
  try {
    if (req.body.vendor && !req.body.party) {
      const vendor = await Vendor.findById(req.body.vendor).select('name');
      if (vendor) req.body.party = vendor.name;
    }

    const { animalTag, name, breed, age, gender, price, party, date, notes, healthStatus, weight } = req.body;

    if ([animalTag, name, breed, age, gender, price, party, date].some(isBlank)) {
      return res.status(400).json({
        message: 'Animal tag, name, breed, age, gender, price, party, and date are required.',
      });
    }

    const normalizedAnimalTag = await ensureUniqueAnimalTag(animalTag);

    const branchId = await resolveBranchId(req);

    let animal;
    let transaction;

    animal = await Animal.create({
      tag: normalizedAnimalTag,
      name,
      breed,
      age,
      gender,
      healthStatus: healthStatus || 'healthy',
      weight: isBlank(weight) ? undefined : weight,
      status: 'active',
      milkProduction: 0,
      branch: branchId,
    });

    try {
      const transactionData = buildTransactionData({
        ...req.body,
        animalTag: normalizedAnimalTag,
        animal: animal._id,
        breed,
        price,
        party,
        date,
        notes,
      }, 'purchase', undefined, branchId, req.user);
      transaction = await Transaction.create(transactionData);
      await syncPurchaseExpense(transaction);
    } catch (transactionError) {
      await Animal.deleteOne({ _id: animal._id }).catch(() => {});
      if (transaction?._id) {
        await Expense.deleteMany({ transaction: transaction._id }).catch(() => {});
        await Transaction.deleteOne({ _id: transaction._id }).catch(() => {});
      }
      throw transactionError;
    }

    res.status(201).json({
      transaction: normalizeTransactionForResponse(await populateTransaction(Transaction.findById(transaction._id))),
      animal,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An animal with this tag already exists.' });
    }
    next(error);
  }
};

/**
 * @desc    Sell animal (create sale transaction + update animal status)
 * @route   POST /api/sales/sell
 * @access  Owner, Manager
 */
const sellAnimal = async (req, res, next) => {
  try {
    const { animalTag, price, party, date } = req.body;

    if ([animalTag, price, party, date].some(isBlank)) {
      return res.status(400).json({
        message: 'Animal tag, price, party, and date are required.',
      });
    }

    const animal = await findAnimalByTag(animalTag);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found. Add the animal before recording a sale.' });
    }
    if (!canAccessBranch(animal, req)) {
      return res.status(403).json({ message: 'You can only sell animals from your assigned branch.' });
    }
    if (animal.status !== 'active') {
      return res.status(400).json({ message: `Only active animals can be sold. Current status: ${animal.status}.` });
    }
    const activeBranch = animal.branch && await Branch.exists({
      _id: animal.branch,
      isActive: true,
    });
    if (!activeBranch) {
      return res.status(400).json({
        message: 'Assign this animal to an active branch before recording its sale.',
      });
    }

    const branchId = animal.branch;
    const transactionData = buildTransactionData(
      { ...req.body, animalTag: animal.tag, animal: animal._id },
      'sale',
      animal.breed,
      branchId,
      req.user
    );
    const transaction = await Transaction.create(transactionData);

    try {
      animal.status = 'sold';
      animal.milkProduction = 0;
      await animal.save();
    } catch (saveError) {
      await Transaction.deleteOne({ _id: transaction._id }).catch(() => {});
      throw saveError;
    }

    res.status(201).json({
      transaction: normalizeTransactionForResponse(await populateTransaction(Transaction.findById(transaction._id))),
      animal,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update transaction payment details
 * @route   PUT /api/sales/transactions/:id/payment
 * @access  Owner, Manager
 */
const updateTransactionPayment = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    if (!canAccessBranch(transaction, req)) {
      return res.status(403).json({ message: 'You can only update transactions from your assigned branch.' });
    }

    const payment = computePayment({ ...req.body, price: transaction.price }, transaction.price);
    transaction.paymentStatus = payment.paymentStatus;
    transaction.amountPaid = payment.amountPaid;
    transaction.balanceDue = payment.balanceDue;
    transaction.paymentMethod = payment.paymentMethod;
    transaction.paymentDueDate = payment.paymentDueDate;
    transaction.paidAt = payment.paidAt;

    if (!isBlank(req.body.invoiceNumber)) transaction.invoiceNumber = req.body.invoiceNumber;
    if (!isBlank(req.body.receiptNumber)) transaction.receiptNumber = req.body.receiptNumber;
    if (!isBlank(req.body.notes)) transaction.notes = req.body.notes;

    await transaction.save();
    await syncPurchaseExpense(transaction);

    res.json(normalizeTransactionForResponse(await populateTransaction(Transaction.findById(transaction._id))));
  } catch (error) {
    next(error);
  }
};

module.exports = { getTransactions, purchaseAnimal, sellAnimal, updateTransactionPayment };
