const Vendor = require('../models/Vendor');
const Inventory = require('../models/Inventory');
const InventoryMovement = require('../models/InventoryMovement');
const Expense = require('../models/Expense');
const { getScopedBranchQuery } = require('../utils/accessScope');

const purchaseTypes = ['opening_stock', 'purchase'];

const normalizeVendorData = (body) => {
  const data = { ...body };

  if (typeof data.products === 'string') {
    data.products = data.products
      .split(',')
      .map((product) => product.trim())
      .filter(Boolean);
  }

  ['contact', 'contactPerson', 'email', 'address', 'paymentTerms', 'notes'].forEach((field) => {
    if (data[field] === '') delete data[field];
  });

  return data;
};

const getMovementDue = (movement) => {
  if (typeof movement.balanceDue === 'number') return movement.balanceDue;
  return Math.max((movement.totalCost || 0) - (movement.amountPaid || 0), 0);
};

const getExpenseDue = (expense) => {
  if (typeof expense.balanceDue === 'number') return expense.balanceDue;
  return Math.max((expense.amount || 0) - (expense.amountPaid || 0), 0);
};

const defaultStats = () => ({
  purchaseCount: 0,
  totalPurchaseAmount: 0,
  totalPaid: 0,
  totalDue: 0,
  lastPurchaseDate: null,
  suppliedItemCount: 0,
  paymentBreakdown: { paid: 0, partial: 0, unpaid: 0 },
});

const addFinancialStats = (summary, { amount, paid, due, date, paymentStatus }) => {
  summary.purchaseCount += 1;
  summary.totalPurchaseAmount += amount || 0;
  summary.totalPaid += paid || 0;
  summary.totalDue += due || 0;

  if (paymentStatus && summary.paymentBreakdown[paymentStatus] !== undefined) {
    summary.paymentBreakdown[paymentStatus] += 1;
  }

  if (date && (!summary.lastPurchaseDate || new Date(date) > new Date(summary.lastPurchaseDate))) {
    summary.lastPurchaseDate = date;
  }
};

/**
 * @desc    Get all vendors
 * @route   GET /api/vendors
 * @access  Owner, Manager
 */
const getVendors = async (req, res, next) => {
  try {
    const branchQuery = getScopedBranchQuery(req);
    const vendors = await Vendor.find().sort({ createdAt: -1 }).lean();
    const vendorIds = vendors.map((vendor) => vendor._id);
    const [expenses, movements] = await Promise.all([
      Expense.find({ vendor: { $in: vendorIds }, ...branchQuery }).select('vendor amount amountPaid balanceDue paymentStatus date inventoryMovement'),
      InventoryMovement.find({
        vendor: { $in: vendorIds },
        ...branchQuery,
        type: { $in: purchaseTypes },
      }).select('vendor totalCost amountPaid balanceDue paymentStatus date'),
    ]);
    const syncedMovementIds = new Set(expenses.map((expense) => expense.inventoryMovement?.toString()).filter(Boolean));

    const statsByVendor = expenses.reduce((map, expense) => {
      const vendorId = expense.vendor?.toString();
      if (!vendorId) return map;
      const stats = map.get(vendorId) || defaultStats();
      addFinancialStats(stats, {
        amount: expense.amount,
        paid: expense.amountPaid,
        due: getExpenseDue(expense),
        date: expense.date,
        paymentStatus: expense.paymentStatus,
      });
      map.set(vendorId, stats);
      return map;
    }, new Map());

    movements.forEach((movement) => {
      if (syncedMovementIds.has(movement._id.toString())) return;
      const vendorId = movement.vendor?.toString();
      if (!vendorId) return;
      const stats = statsByVendor.get(vendorId) || defaultStats();
      addFinancialStats(stats, {
        amount: movement.totalCost,
        paid: movement.amountPaid,
        due: getMovementDue(movement),
        date: movement.date,
        paymentStatus: movement.paymentStatus,
      });
      statsByVendor.set(vendorId, stats);
    });

    res.json(vendors.map((vendor) => ({
      ...vendor,
      stats: statsByVendor.get(vendor._id.toString()) || defaultStats(),
    })));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single vendor
 * @route   GET /api/vendors/:id
 * @access  Owner, Manager
 */
const getVendorById = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json(vendor);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get vendor profile with purchase and payment summary
 * @route   GET /api/vendors/:id/profile
 * @access  Owner, Manager
 */
const getVendorProfile = async (req, res, next) => {
  try {
    const branchQuery = getScopedBranchQuery(req);
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const [movements, inventoryItems, expenses] = await Promise.all([
      InventoryMovement.find({ vendor: vendor._id, ...branchQuery })
        .populate('inventory', 'name category unit itemCode quantity minStock expiryDate')
        .populate('createdBy', 'name role')
        .sort({ date: -1, createdAt: -1 })
        .limit(200),
      Inventory.find({ vendor: vendor._id, ...branchQuery })
        .select('name category quantity unit minStock price expiryDate storageLocation supplier')
        .sort({ name: 1 }),
      Expense.find({ vendor: vendor._id, ...branchQuery })
        .populate('inventoryMovement', 'inventory quantity unit type invoiceNumber')
        .sort({ date: -1, createdAt: -1 })
        .limit(200),
    ]);

    const purchases = movements.filter((movement) => purchaseTypes.includes(movement.type));
    const suppliedItemIds = new Set();

    purchases.forEach((movement) => {
      const itemId = movement.inventory?._id?.toString();
      if (itemId) suppliedItemIds.add(itemId);
    });
    inventoryItems.forEach((item) => suppliedItemIds.add(item._id.toString()));

    const stats = defaultStats();
    const syncedMovementIds = new Set(expenses.map((expense) => expense.inventoryMovement?._id?.toString() || expense.inventoryMovement?.toString()).filter(Boolean));

    expenses.forEach((expense) => {
      addFinancialStats(stats, {
        amount: expense.amount,
        paid: expense.amountPaid,
        due: getExpenseDue(expense),
        date: expense.date,
        paymentStatus: expense.paymentStatus,
      });
    });

    purchases.forEach((movement) => {
      if (syncedMovementIds.has(movement._id.toString())) return;
      addFinancialStats(stats, {
        amount: movement.totalCost,
        paid: movement.amountPaid,
        due: getMovementDue(movement),
        date: movement.date,
        paymentStatus: movement.paymentStatus,
      });
    });

    stats.suppliedItemCount = suppliedItemIds.size;

    res.json({
      vendor,
      stats,
      purchases,
      expenses,
      inventoryItems,
      recentMovements: movements,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create vendor
 * @route   POST /api/vendors
 * @access  Owner, Manager
 */
const createVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.create(normalizeVendorData(req.body));
    res.status(201).json(vendor);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update vendor
 * @route   PUT /api/vendors/:id
 * @access  Owner, Manager
 */
const updateVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, normalizeVendorData(req.body), {
      new: true,
      runValidators: true,
    });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json(vendor);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete vendor
 * @route   DELETE /api/vendors/:id
 * @access  Owner, Manager
 */
const deleteVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const [inventoryCount, movementCount, expenseCount] = await Promise.all([
      Inventory.countDocuments({ vendor: vendor._id }),
      InventoryMovement.countDocuments({ vendor: vendor._id }),
      Expense.countDocuments({ vendor: vendor._id }),
    ]);

    if (inventoryCount > 0 || movementCount > 0 || expenseCount > 0) {
      vendor.status = 'inactive';
      await vendor.save();
      return res.json({
        message: 'Vendor has purchase history, so it was marked inactive instead of deleted',
        vendor,
      });
    }

    await vendor.deleteOne();
    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getVendors, getVendorById, getVendorProfile, createVendor, updateVendor, deleteVendor };
