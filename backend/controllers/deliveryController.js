const Delivery = require('../models/Delivery');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const resolveBranchId = require('../utils/resolveBranch');
const { sendOrderStatusUpdate } = require('../utils/emailService');
const { canAccessBranch, getScopedBranchQuery } = require('../utils/accessScope');

const allowedUpdateFields = [
  'address',
  'phone',
  'email',
  'deliveryDate',
  'estimatedDelivery',
  'status',
  'riderName',
  'riderPhone',
  'vehicleNumber',
  'deliveredBy',
  'assignedAt',
  'pickedUpAt',
  'dispatchedAt',
  'inTransitAt',
  'deliveredAt',
  'failedAt',
  'canceledAt',
  'failedReason',
  'trackingNotes',
];

const deliveryToOrderStatus = {
  assigned: 'processing',
  picked_up: 'processing',
  dispatched: 'shipped',
  in_transit: 'shipped',
  delivered: 'delivered',
  canceled: 'cancelled',
};

const orderStatusMessages = {
  shipped: 'Your order has been shipped!',
  delivered: 'Your order has been delivered!',
  cancelled: 'Your order has been cancelled.',
};

const isBlank = (value) => value === undefined || value === null || value === '';

const pickDeliveryUpdates = (body) =>
  allowedUpdateFields.reduce((updates, field) => {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      updates[field] = body[field];
    }
    return updates;
  }, {});

const normalizeDeliveryDates = (data) => {
  if (data.deliveryDate === '') delete data.deliveryDate;
  if (data.estimatedDelivery === '') delete data.estimatedDelivery;

  if (isBlank(data.riderName) && !isBlank(data.deliveredBy)) {
    data.riderName = data.deliveredBy;
  }
  if (isBlank(data.deliveredBy) && !isBlank(data.riderName)) {
    data.deliveredBy = data.riderName;
  }

  const now = new Date();
  const statusTimestampFields = {
    assigned: 'assignedAt',
    picked_up: 'pickedUpAt',
    dispatched: 'dispatchedAt',
    in_transit: 'inTransitAt',
    delivered: 'deliveredAt',
    failed: 'failedAt',
    canceled: 'canceledAt',
  };
  const timestampField = statusTimestampFields[data.status];

  if (timestampField && !data[timestampField]) {
    data[timestampField] = now;
  }

  if (data.status === 'delivered' && !data.deliveryDate) {
    data.deliveryDate = data.deliveredAt || now;
  }
};

const validateDeliveryStatusData = (data) => {
  if (data.status === 'failed' && isBlank(data.failedReason)) {
    return 'Please add a reason for the failed delivery attempt';
  }
  return null;
};

const populateDelivery = (id) =>
  Delivery.findById(id)
    .populate('order', 'customer total status date')
    .populate('branch', 'name location');

const notifyOrderStatusChange = async (order) => {
  if (order.customerId && orderStatusMessages[order.status]) {
    try {
      await Notification.create({
        user: order.customerId,
        title: `Order ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}`,
        message: orderStatusMessages[order.status] + ` Order #${order._id.toString().slice(-6)}`,
        type: order.status === 'cancelled' ? 'alert' : order.status === 'delivered' ? 'success' : 'order',
        link: '/orders/history',
        branch: order.branch?._id || order.branch,
      });
    } catch (err) {
      console.error('Delivery status notification failed:', err.message);
    }
  }

  if (order.email && orderStatusMessages[order.status]) {
    sendOrderStatusUpdate(order).catch((err) =>
      console.error('Delivery status email failed:', err.message)
    );
  }
};

const syncOrderFromDelivery = async (delivery) => {
  const orderStatus = deliveryToOrderStatus[delivery.status];
  if (!orderStatus || !delivery.order) return;

  const orderId = delivery.order._id || delivery.order;
  const order = await Order.findById(orderId).populate('branch', 'name location');
  if (!order || order.status === orderStatus) return;

  order.status = orderStatus;
  await order.save();
  await notifyOrderStatusChange(order);
};

/**
 * @desc    Create delivery
 * @route   POST /api/deliveries
 * @access  Owner, Manager
 */
const createDelivery = async (req, res, next) => {
  try {
    const order = await Order.findById(req.body.order);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!canAccessBranch(order, req)) {
      return res.status(403).json({ message: 'You can only create deliveries for your assigned branch.' });
    }

    const deliveryData = {
      order: order._id,
      branch: order.branch || (await resolveBranchId(req)),
      address: isBlank(req.body.address) ? order.deliveryAddress : req.body.address,
      phone: isBlank(req.body.phone) ? order.phone : req.body.phone,
      email: isBlank(req.body.email) ? order.email : req.body.email,
      deliveryDate: req.body.deliveryDate,
      estimatedDelivery: req.body.estimatedDelivery,
      status: req.body.status || 'pending',
      riderName: req.body.riderName,
      riderPhone: req.body.riderPhone,
      vehicleNumber: req.body.vehicleNumber,
      deliveredBy: req.body.deliveredBy,
      failedReason: req.body.failedReason,
      trackingNotes: req.body.trackingNotes,
    };

    normalizeDeliveryDates(deliveryData);
    const validationMessage = validateDeliveryStatusData(deliveryData);
    if (validationMessage) return res.status(400).json({ message: validationMessage });

    const delivery = await Delivery.create(deliveryData);
    await syncOrderFromDelivery(delivery);

    res.status(201).json(await populateDelivery(delivery._id));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all deliveries
 * @route   GET /api/deliveries
 * @access  Owner, Manager
 */
const getAllDeliveries = async (req, res, next) => {
  try {
    const deliveries = await Delivery.find(getScopedBranchQuery(req))
      .populate('order', 'customer total status date')
      .populate('branch', 'name location')
      .sort({ createdAt: -1 });
    res.json(deliveries);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single delivery
 * @route   GET /api/deliveries/:id
 * @access  Owner, Manager
 */
const getDeliveryById = async (req, res, next) => {
  try {
    const delivery = await Delivery.findById(req.params.id)
      .populate('order', 'customer total status date')
      .populate('branch', 'name location');
    if (!delivery) return res.status(404).json({ message: 'Delivery not found' });
    if (!canAccessBranch(delivery, req)) {
      return res.status(403).json({ message: 'You can only access deliveries from your assigned branch.' });
    }
    res.json(delivery);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update delivery
 * @route   PUT /api/deliveries/:id
 * @access  Owner, Manager
 */
const updateDelivery = async (req, res, next) => {
  try {
    const existingDelivery = await Delivery.findById(req.params.id);
    if (!existingDelivery) return res.status(404).json({ message: 'Delivery not found' });
    if (!canAccessBranch(existingDelivery, req)) {
      return res.status(403).json({ message: 'You can only update deliveries from your assigned branch.' });
    }

    const updateData = pickDeliveryUpdates(req.body);
    normalizeDeliveryDates(updateData);
    const validationMessage = validateDeliveryStatusData(updateData);
    if (validationMessage) return res.status(400).json({ message: validationMessage });

    const delivery = await Delivery.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });

    await syncOrderFromDelivery(delivery);

    res.json(await populateDelivery(delivery._id));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete delivery
 * @route   DELETE /api/deliveries/:id
 * @access  Owner
 */
const deleteDelivery = async (req, res, next) => {
  try {
    const delivery = await Delivery.findById(req.params.id);
    if (!delivery) return res.status(404).json({ message: 'Delivery not found' });
    await delivery.deleteOne();
    res.json({ message: 'Delivery deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createDelivery, getAllDeliveries, getDeliveryById, updateDelivery, deleteDelivery };
