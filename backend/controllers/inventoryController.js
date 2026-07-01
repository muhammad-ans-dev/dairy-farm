const Inventory = require('../models/Inventory');
const InventoryMovement = require('../models/InventoryMovement');
const Expense = require('../models/Expense');
const Vendor = require('../models/Vendor');
const Notification = require('../models/Notification');
const User = require('../models/User');
const resolveBranchId = require('../utils/resolveBranch');
const { canAccessBranch, getScopedBranchQuery } = require('../utils/accessScope');

const editableFields = [
  'name',
  'category',
  'quantity',
  'unit',
  'itemCode',
  'minStock',
  'reorderQuantity',
  'price',
  'vendor',
  'supplier',
  'batchNumber',
  'expiryDate',
  'storageLocation',
  'notes',
];

const stockInTypes = ['opening_stock', 'purchase', 'adjustment_in'];
const stockOutTypes = ['usage', 'waste', 'return_to_vendor', 'adjustment_out'];
const paymentTrackedTypes = ['opening_stock', 'purchase'];
const expenseCategoryMap = {
  feed: 'feed',
  medicine: 'medical',
  supplies: 'supplies',
  equipment: 'equipment',
  other: 'other',
};

const isBlank = (value) => value === undefined || value === null || value === '';

const toNumber = (value, fallback = 0) => {
  if (isBlank(value)) return fallback;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const pickInventoryFields = (body) =>
  editableFields.reduce((data, field) => {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      data[field] = body[field];
    }
    return data;
  }, {});

const normalizeInventoryData = async (data) => {
  ['quantity', 'minStock', 'reorderQuantity', 'price'].forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(data, field)) {
      data[field] = toNumber(data[field]);
    }
  });

  if (data.expiryDate === '') delete data.expiryDate;
  if (data.vendor === '') delete data.vendor;

  if (data.vendor && !data.supplier) {
    const vendor = await Vendor.findById(data.vendor).select('name');
    if (vendor) data.supplier = vendor.name;
  }

  return data;
};

const populateInventory = (query) =>
  query
    .populate('branch', 'name location')
    .populate('vendor', 'name contact email category address status');

const populateMovement = (query) =>
  query
    .populate('inventory', 'name category unit itemCode quantity minStock')
    .populate('vendor', 'name contact email category')
    .populate('branch', 'name location')
    .populate('createdBy', 'name role');

const createMovement = async ({ item, type, quantity, previousQuantity, newQuantity, body = {}, branch, user }) => {
  const tracksPayment = paymentTrackedTypes.includes(type);
  const unitCost = isBlank(body.unitCost) ? undefined : toNumber(body.unitCost);
  const totalCost = isBlank(body.totalCost) ? (isBlank(unitCost) ? undefined : unitCost * quantity) : toNumber(body.totalCost);
  let amountPaid = tracksPayment ? toNumber(body.amountPaid, 0) : 0;

  if (tracksPayment && totalCost > 0) {
    if (body.paymentStatus === 'paid') amountPaid = totalCost;
    if (amountPaid > totalCost) amountPaid = totalCost;
  }

  const balanceDue = tracksPayment ? Math.max((totalCost || 0) - amountPaid, 0) : 0;
  const paymentStatus = tracksPayment && totalCost > 0
    ? (balanceDue <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid')
    : undefined;

  const movementData = {
    inventory: item._id,
    type,
    quantity,
    unit: item.unit,
    previousQuantity,
    newQuantity,
    vendor: body.vendor || item.vendor,
    vendorName: body.vendorName || body.supplier || item.supplier,
    invoiceNumber: body.invoiceNumber,
    unitCost,
    totalCost,
    paymentStatus,
    amountPaid,
    balanceDue,
    paymentDueDate: isBlank(body.paymentDueDate) ? undefined : body.paymentDueDate,
    paymentMethod: isBlank(body.paymentMethod) ? undefined : body.paymentMethod,
    paidAt: paymentStatus === 'paid' ? (body.paidAt || body.date || new Date()) : undefined,
    reason: body.reason,
    notes: body.notes,
    date: body.date || new Date(),
    branch,
    createdBy: user?._id,
  };

  if (movementData.vendor && !movementData.vendorName) {
    const vendor = await Vendor.findById(movementData.vendor).select('name');
    if (vendor) movementData.vendorName = vendor.name;
  }

  return InventoryMovement.create(movementData);
};

const syncPurchaseExpense = async ({ item, movement, user }) => {
  if (movement.type !== 'purchase' || !movement.totalCost || movement.totalCost <= 0) return;

  const expenseData = {
    title: `${item.name} stock purchase`,
    category: expenseCategoryMap[item.category] || 'other',
    amount: movement.totalCost,
    date: movement.date,
    description: movement.notes || `Stock-in purchase: ${movement.quantity} ${movement.unit} ${item.name}`,
    paidTo: movement.vendorName || item.supplier || 'Vendor',
    vendor: movement.vendor,
    invoiceNumber: movement.invoiceNumber,
    paymentStatus: movement.paymentStatus,
    amountPaid: movement.amountPaid,
    balanceDue: movement.balanceDue,
    paymentMethod: movement.paymentMethod,
    paymentDueDate: movement.paymentDueDate,
    paidAt: movement.paidAt,
    source: 'inventory_purchase',
    inventoryMovement: movement._id,
    branch: movement.branch,
    createdBy: user?._id,
  };

  await Expense.findOneAndUpdate(
    { inventoryMovement: movement._id },
    expenseData,
    { upsert: true, new: true, runValidators: true }
  );
};

const createLowStockNotification = async (item, previousQuantity) => {
  const crossedLowStock = item.minStock > 0 && previousQuantity > item.minStock && item.quantity <= item.minStock;
  const crossedOutOfStock = previousQuantity > 0 && item.quantity <= 0;
  if (!crossedLowStock && !crossedOutOfStock) return;

  try {
    const admins = await User.find({ role: { $in: ['owner', 'manager'] }, status: 'active' }).select('_id');
    const title = item.quantity <= 0 ? 'Inventory Out of Stock' : 'Inventory Low Stock';
    const message = `${item.name} is ${item.quantity <= 0 ? 'out of stock' : 'below minimum stock'}. Current: ${item.quantity} ${item.unit}, minimum: ${item.minStock} ${item.unit}.`;
    const notifications = admins.map((admin) => ({
      user: admin._id,
      title,
      message,
      type: item.quantity <= 0 ? 'alert' : 'warning',
      link: '/admin/inventory',
      branch: item.branch?._id || item.branch,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (err) {
    console.error('Inventory low-stock notification failed:', err.message);
  }
};

const applyStockMovement = async ({ itemId, type, quantity, body, user }) => {
  const item = await Inventory.findById(itemId);
  if (!item) {
    return { status: 404, payload: { message: 'Inventory item not found' } };
  }
  if (!canAccessBranch(item, { user })) {
    return { status: 403, payload: { message: 'You can only manage inventory from your assigned branch.' } };
  }

  const numericQuantity = toNumber(quantity);
  if (!numericQuantity || numericQuantity <= 0) {
    return { status: 400, payload: { message: 'Quantity must be greater than zero' } };
  }

  if (type === 'purchase' && !body.vendor && !body.vendorName && !item.vendor && !item.supplier) {
    return { status: 400, payload: { message: 'Please select or enter a vendor for purchased stock' } };
  }

  const stockDelta = stockInTypes.includes(type) ? numericQuantity : -numericQuantity;
  const stockQuery = { _id: item._id };
  if (stockOutTypes.includes(type)) {
    stockQuery.quantity = { $gte: numericQuantity };
  }

  const setData = { lastUpdated: Date.now() };
  if (body.vendor) setData.vendor = body.vendor;
  if (body.vendorName || body.supplier) setData.supplier = body.vendorName || body.supplier;
  if (body.batchNumber) setData.batchNumber = body.batchNumber;
  if (body.expiryDate) setData.expiryDate = body.expiryDate;
  if (body.storageLocation) setData.storageLocation = body.storageLocation;
  if (!isBlank(body.unitCost)) setData.price = toNumber(body.unitCost);

  const previousItem = await Inventory.findOneAndUpdate(
    stockQuery,
    { $inc: { quantity: stockDelta }, $set: setData },
    { new: false, runValidators: true }
  );

  if (!previousItem) {
    const currentItem = await Inventory.findById(item._id).select('quantity unit');
    return {
      status: 409,
      payload: {
        message: `Not enough stock. Available: ${currentItem?.quantity ?? 0} ${currentItem?.unit || item.unit}`,
      },
    };
  }

  const previousQuantity = previousItem.quantity;
  const nextQuantity = previousQuantity + stockDelta;
  const updatedItem = (await Inventory.findById(item._id)) || previousItem;
  updatedItem.quantity = nextQuantity;

  const movement = await createMovement({
    item: updatedItem,
    type,
    quantity: numericQuantity,
    previousQuantity,
    newQuantity: nextQuantity,
    body,
    branch: updatedItem.branch,
    user,
  });

  await syncPurchaseExpense({ item: updatedItem, movement, user });
  await createLowStockNotification(updatedItem, previousQuantity);

  const populatedItem = await populateInventory(Inventory.findById(updatedItem._id));
  const populatedMovement = await populateMovement(InventoryMovement.findById(movement._id));
  return { status: 200, payload: { item: populatedItem, movement: populatedMovement } };
};

/**
 * @desc    Get all inventory items
 * @route   GET /api/inventory
 * @access  Owner, Manager
 */
const getInventory = async (req, res, next) => {
  try {
    const items = await populateInventory(
      Inventory.find(getScopedBranchQuery(req)).sort({ lastUpdated: -1, updatedAt: -1 })
    );
    res.json(items);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single inventory item
 * @route   GET /api/inventory/:id
 * @access  Owner, Manager
 */
const getInventoryById = async (req, res, next) => {
  try {
    const item = await populateInventory(Inventory.findById(req.params.id));
    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    if (!canAccessBranch(item, req)) {
      return res.status(403).json({ message: 'You can only access inventory from your assigned branch.' });
    }
    res.json(item);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create inventory item
 * @route   POST /api/inventory
 * @access  Owner, Manager
 */
const createInventory = async (req, res, next) => {
  try {
    const branch = await resolveBranchId(req);
    const inventoryData = await normalizeInventoryData(pickInventoryFields(req.body));
    inventoryData.branch = branch;
    inventoryData.lastUpdated = Date.now();

    const item = await Inventory.create(inventoryData);

    if (item.quantity > 0) {
      await createMovement({
        item,
        type: 'opening_stock',
        quantity: item.quantity,
        previousQuantity: 0,
        newQuantity: item.quantity,
        body: req.body,
        branch,
        user: req.user,
      });
    }

    res.status(201).json(await populateInventory(Inventory.findById(item._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update inventory item
 * @route   PUT /api/inventory/:id
 * @access  Owner, Manager
 */
const updateInventory = async (req, res, next) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    if (!canAccessBranch(item, req)) {
      return res.status(403).json({ message: 'You can only update inventory from your assigned branch.' });
    }

    const updateData = await normalizeInventoryData(pickInventoryFields(req.body));
    if (req.user?.role === 'manager') {
      delete updateData.branch;
    }
    const previousQuantity = item.quantity;
    const nextQuantity = Object.prototype.hasOwnProperty.call(updateData, 'quantity')
      ? toNumber(updateData.quantity)
      : previousQuantity;
    const quantityChanged = nextQuantity !== previousQuantity;

    Object.entries(updateData).forEach(([key, value]) => {
      item[key] = value;
    });
    item.lastUpdated = Date.now();

    await item.save();

    if (quantityChanged) {
      await createMovement({
        item,
        type: nextQuantity > previousQuantity ? 'adjustment_in' : 'adjustment_out',
        quantity: Math.abs(nextQuantity - previousQuantity),
        previousQuantity,
        newQuantity: nextQuantity,
        body: {
          ...req.body,
          reason: req.body.reason || 'Manual stock correction',
        },
        branch: item.branch,
        user: req.user,
      });
      await createLowStockNotification(item, previousQuantity);
    }

    res.json(await populateInventory(Inventory.findById(item._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete inventory item
 * @route   DELETE /api/inventory/:id
 * @access  Owner
 */
const deleteInventory = async (req, res, next) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    const movements = await InventoryMovement.find({ inventory: item._id }).select('_id');
    const movementIds = movements.map((movement) => movement._id);
    await Expense.deleteMany({ inventoryMovement: { $in: movementIds } });
    await InventoryMovement.deleteMany({ inventory: item._id });
    await item.deleteOne();
    res.json({ message: 'Inventory item deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get low stock items (quantity <= minStock)
 * @route   GET /api/inventory/low-stock
 * @access  Owner, Manager
 */
const getLowStock = async (req, res, next) => {
  try {
    const filter = { ...getScopedBranchQuery(req), minStock: { $gt: 0 }, $expr: { $lte: ['$quantity', '$minStock'] } };
    const items = await populateInventory(Inventory.find(filter).sort({ quantity: 1 }));
    res.json(items);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get inventory movement history
 * @route   GET /api/inventory/movements
 * @access  Owner, Manager
 */
const getInventoryMovements = async (req, res, next) => {
  try {
    const query = { ...getScopedBranchQuery(req) };
    if (req.query.inventory) query.inventory = req.query.inventory;
    if (req.query.type) query.type = req.query.type;

    const movements = await populateMovement(
      InventoryMovement.find(query).sort({ date: -1, createdAt: -1 }).limit(200)
    );
    res.json(movements);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get movement history for one item
 * @route   GET /api/inventory/:id/movements
 * @access  Owner, Manager
 */
const getInventoryItemMovements = async (req, res, next) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    if (!canAccessBranch(item, req)) {
      return res.status(403).json({ message: 'You can only view inventory history for your assigned branch.' });
    }

    const movements = await populateMovement(
      InventoryMovement.find({ inventory: item._id }).sort({ date: -1, createdAt: -1 })
    );
    res.json(movements);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add stock to an inventory item
 * @route   POST /api/inventory/:id/stock-in
 * @access  Owner, Manager
 */
const addStock = async (req, res, next) => {
  try {
    const type = req.body.type || 'purchase';
    if (!stockInTypes.includes(type)) {
      return res.status(400).json({ message: 'Invalid stock-in type' });
    }

    const result = await applyStockMovement({
      itemId: req.params.id,
      type,
      quantity: req.body.quantity,
      body: req.body,
      user: req.user,
    });
    res.status(result.status).json(result.payload);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove stock from an inventory item
 * @route   POST /api/inventory/:id/stock-out
 * @access  Owner, Manager
 */
const removeStock = async (req, res, next) => {
  try {
    const type = req.body.type || 'usage';
    if (!stockOutTypes.includes(type)) {
      return res.status(400).json({ message: 'Invalid stock-out type' });
    }
    if (type !== 'adjustment_out' && isBlank(req.body.reason)) {
      return res.status(400).json({ message: 'Please add a reason for stock usage' });
    }

    const result = await applyStockMovement({
      itemId: req.params.id,
      type,
      quantity: req.body.quantity,
      body: req.body,
      user: req.user,
    });
    res.status(result.status).json(result.payload);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInventory,
  getInventoryById,
  createInventory,
  updateInventory,
  deleteInventory,
  getLowStock,
  getInventoryMovements,
  getInventoryItemMovements,
  addStock,
  removeStock,
};
