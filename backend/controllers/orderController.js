const Order = require('../models/Order');
const Product = require('../models/Product');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');
const Delivery = require('../models/Delivery');
const resolveBranchId = require('../utils/resolveBranch');
const { sendOrderConfirmation, sendOrderStatusUpdate } = require('../utils/emailService');
const {
  deleteStoredReceipt,
  getReceiptUrl,
  storePaymentReceipt,
  validateReceiptPayload,
} = require('../utils/paymentReceiptStorage');
const { canAccessBranch, getScopedBranchQuery } = require('../utils/accessScope');
const mongoose = require('mongoose');

const orderPaymentMethods = ['cod', 'bank_transfer'];
const paymentStatusToPaymentRecordStatus = {
  pending: 'pending',
  paid: 'completed',
  failed: 'failed',
  refunded: 'refunded',
};

const cleanText = (value, maxLength = 300) => (
  typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
);

const attachDeliveriesToOrders = async (orders) => {
  const orderList = Array.isArray(orders) ? orders : [orders];
  const orderIds = orderList.map((order) => order._id);
  const deliveries = await Delivery.find({ order: { $in: orderIds } })
    .select('order status riderName riderPhone vehicleNumber deliveredBy address addressLine2 phone estimatedDelivery deliveryDate assignedAt pickedUpAt dispatchedAt inTransitAt deliveredAt failedAt canceledAt failedReason trackingNotes')
    .sort({ createdAt: -1 });
  const deliveryMap = new Map();
  deliveries.forEach((delivery) => {
    const orderId = String(delivery.order);
    if (!deliveryMap.has(orderId)) {
      deliveryMap.set(orderId, delivery);
    }
  });

  const withDeliveries = orderList.map((order) => {
    const orderObject = order.toObject ? order.toObject() : order;
    orderObject.delivery = deliveryMap.get(String(order._id)) || null;
    return orderObject;
  });

  return Array.isArray(orders) ? withDeliveries : withDeliveries[0];
};

/**
 * @desc    Get all orders
 * @route   GET /api/orders
 * @access  Owner, Manager, Customer (customers see only their own)
 */
const getOrders = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'customer') {
      query.customerId = req.user._id;
    } else if (req.user.role === 'manager') {
      query = getScopedBranchQuery(req);
    }

    const orders = await Order.find(query)
      .populate('branch', 'name location')
      .populate('customerId', 'name email')
      .sort({ date: -1 });
    res.json(await attachDeliveriesToOrders(orders));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single order
 * @route   GET /api/orders/:id
 * @access  Owner, Customer (own only)
 */
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('branch', 'name location')
      .populate('customerId', 'name email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Customers can only view their own orders
    if (req.user.role === 'customer' && String(order.customerId?._id || order.customerId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }
    if (!canAccessBranch(order, req)) {
      return res.status(403).json({ message: 'You can only access orders from your assigned branch.' });
    }

    res.json(await attachDeliveriesToOrders(order));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create order with server-side price/total calculation and stock validation
 * @route   POST /api/orders
 * @access  Owner, Customer
 *
 * Security: Backend is the source of truth for product prices, stock, and order total.
 * Client-supplied price and total fields are ignored.
 */
const createOrder = async (req, res, next) => {
  try {
    const {
      items: clientItems,
      deliveryAddress,
      deliveryAddressLine2,
      phone,
      email,
      comments,
      paymentMethod,
      paymentReference,
      paymentNote,
      paymentReceipt,
    } = req.body;

    // ── 1. Validate item list ──
    if (!clientItems || !Array.isArray(clientItems) || clientItems.length === 0) {
      return res.status(400).json({ message: 'Order must have at least one item.' });
    }

    const selectedPaymentMethod = paymentMethod || 'cod';
    if (!orderPaymentMethods.includes(selectedPaymentMethod)) {
      return res.status(400).json({ message: 'Please select a supported payment method.' });
    }

    const cleanDeliveryAddress = cleanText(deliveryAddress, 300);
    const cleanDeliveryAddressLine2 = cleanText(deliveryAddressLine2, 120);
    const cleanPhone = cleanText(phone, 40);
    const cleanEmail = cleanText(email, 160).toLowerCase();
    const cleanComments = cleanText(comments, 500);
    if (!cleanDeliveryAddress || !cleanPhone) {
      return res.status(400).json({ message: 'Delivery address and phone number are required.' });
    }

    const transactionRef = cleanText(paymentReference, 120);
    const paymentNotes = cleanText(paymentNote, 300);
    if (selectedPaymentMethod === 'bank_transfer') {
      if (!transactionRef) {
        return res.status(400).json({ message: 'Please add your bank transfer reference before placing the order.' });
      }
      const receiptError = validateReceiptPayload(paymentReceipt);
      if (receiptError) {
        return res.status(400).json({ message: receiptError });
      }
    }

    // ── 2. Merge duplicate productIds (combine quantities) ──
    const mergedMap = new Map();
    for (const item of clientItems) {
      if (!item.productId) {
        return res.status(400).json({ message: 'Each item must include a productId.' });
      }
      const qty = parseInt(item.qty, 10);
      if (!qty || qty < 1) {
        return res.status(400).json({ message: `Invalid quantity for product ${item.productId}.` });
      }
      const key = String(item.productId);
      mergedMap.set(key, (mergedMap.get(key) || 0) + qty);
    }

    // ── 3. Load products from DB and validate ──
    const validatedItems = [];
    let serverTotal = 0;
    const stockUpdates = []; // track what to decrement

    for (const [productId, totalQty] of mergedMap) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(400).json({ message: `Product not found: ${productId}` });
      }
      if (!product.isAvailable) {
        return res.status(400).json({ message: `"${product.name}" is currently unavailable.` });
      }
      if (product.stock < totalQty) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${totalQty}`,
        });
      }

      const lineTotal = product.price * totalQty;
      serverTotal += lineTotal;

      validatedItems.push({
        product: product.name,
        productUrdu: product.nameUrdu || '',
        productId: product._id,
        qty: totalQty,
        price: product.price,
      });

      stockUpdates.push({ productId: product._id, qty: totalQty, name: product.name });
    }

    // ── 4. Resolve branch ──
    const branchId = await resolveBranchId(req);
    let storedReceipt = null;

    if (selectedPaymentMethod === 'bank_transfer') {
      try {
        storedReceipt = await storePaymentReceipt({
          payload: paymentReceipt,
          userId: req.user._id,
          hadReceipt: false,
        });
      } catch (receiptErr) {
        return res.status(receiptErr.statusCode || 502).json({ message: receiptErr.message || 'Could not upload receipt.' });
      }
    }

    // ── 5. Attempt creation with transaction (falls back gracefully) ──
    let order;
    let useTransaction = false;
    let session;

    try {
      session = await mongoose.startSession();
      session.startTransaction();
      useTransaction = true;
    } catch {
      // Standalone MongoDB doesn't support transactions — fall back to sequential
      session = null;
      useTransaction = false;
    }

    try {
      const sessionOpts = useTransaction ? { session } : {};

      // ── 5a. Atomically decrement stock for each product ──
      // Track which decrements succeeded for compensation rollback (non-transaction only)
      const decremented = [];

      for (const su of stockUpdates) {
        const result = await Product.updateOne(
          { _id: su.productId, stock: { $gte: su.qty } },
          { $inc: { stock: -su.qty } },
          sessionOpts
        );
        if (result.modifiedCount === 0) {
          // Race condition — restore any already-decremented stock (non-transaction only)
          if (!useTransaction) {
            for (const d of decremented) {
              await Product.updateOne({ _id: d.productId }, { $inc: { stock: d.qty } });
            }
          }
          throw Object.assign(
            new Error(`Stock no longer sufficient for "${su.name}". Please try again.`),
            { statusCode: 409 }
          );
        }
        decremented.push(su);
      }

      // ── 5b. Create the order ──
      let createdOrder;
      try {
        const orderData = {
          customer: req.body.customer || req.user.name,
          customerId: req.user._id,
          items: validatedItems,
          total: serverTotal,
          branch: branchId,
          status: 'pending',
          date: new Date(),
          deliveryAddress: cleanDeliveryAddress,
          deliveryAddressLine2: cleanDeliveryAddressLine2,
          phone: cleanPhone,
          email: cleanEmail,
          comments: cleanComments,
          paymentMethod: selectedPaymentMethod,
        };

        [createdOrder] = await Order.create([orderData], sessionOpts);
      } catch (orderErr) {
        // Restore stock if not using transactions
        if (!useTransaction) {
          for (const d of decremented) {
            await Product.updateOne({ _id: d.productId }, { $inc: { stock: d.qty } });
          }
        }
        throw orderErr;
      }
      order = createdOrder;

      // ── 5c. Create Payment record ──
      try {
        await Payment.create(
          [
            {
              order: order._id,
              branch: branchId,
              amount: order.total,
              method: order.paymentMethod || 'cod',
              status: 'pending',
              transactionRef,
              notes: paymentNotes,
              receipt: storedReceipt || undefined,
              auditTrail: [
                {
                  action: 'created',
                  newStatus: 'pending',
                  note: 'Payment record created with order.',
                  changedBy: req.user?._id,
                  role: req.user?.role,
                  changedAt: new Date(),
                },
                ...(storedReceipt ? [{
                  action: 'receipt_uploaded',
                  previousStatus: 'pending',
                  newStatus: 'pending',
                  note: paymentNotes || 'Customer uploaded payment receipt during checkout.',
                  reference: transactionRef,
                  changedBy: req.user?._id,
                  role: req.user?.role,
                  changedAt: new Date(),
                }] : []),
              ],
            },
          ],
          sessionOpts
        );
      } catch (payErr) {
        if (!useTransaction) {
          // Cleanup: remove order and restore stock
          await Order.deleteOne({ _id: order._id });
          for (const d of decremented) {
            await Product.updateOne({ _id: d.productId }, { $inc: { stock: d.qty } });
          }
        }
        throw payErr;
      }

      // ── 5d. Create Delivery record ──
      try {
        const estimatedDate = new Date();
        estimatedDate.setDate(estimatedDate.getDate() + 3);

        await Delivery.create(
          [
            {
              order: order._id,
              branch: branchId,
              address: order.deliveryAddress,
              addressLine2: order.deliveryAddressLine2,
              phone: order.phone,
              email: order.email,
              estimatedDelivery: estimatedDate,
              status: 'pending',
            },
          ],
          sessionOpts
        );
      } catch (delErr) {
        if (!useTransaction) {
          // Cleanup: remove payment, order, and restore stock
          await Payment.deleteOne({ order: order._id });
          await Order.deleteOne({ _id: order._id });
          for (const d of decremented) {
            await Product.updateOne({ _id: d.productId }, { $inc: { stock: d.qty } });
          }
        }
        throw delErr;
      }

      // ── 5e. Commit transaction ──
      if (useTransaction) {
        await session.commitTransaction();
      }
    } catch (err) {
      if (useTransaction && session) {
        await session.abortTransaction();
      }
      if (session) session.endSession();
      if (storedReceipt) {
        await deleteStoredReceipt(storedReceipt);
        storedReceipt = null;
      }

      // Return with proper status code if set
      if (err.statusCode) {
        return res.status(err.statusCode).json({ message: err.message });
      }
      throw err;
    }

    if (session) session.endSession();

    // ── 6. Non-critical side effects (outside transaction) ──

    // Notify customer
    try {
      await Notification.create({
        user: req.user._id,
        title: 'Order Placed Successfully',
        message: `Your order #${order._id.toString().slice(-6)} for PKR ${order.total.toLocaleString()} has been placed. We'll notify you when it's being prepared.`,
        type: 'order',
        link: '/orders/history',
        branch: branchId,
      });
    } catch (err) {
      console.error('Notification auto-create failed:', err.message);
    }

    // Notify all owners and managers
    try {
      const User = require('../models/User');
      const admins = await User.find({ role: { $in: ['owner', 'manager'] }, status: 'active' }).select('_id');
      const adminNotifications = admins.map((admin) => ({
        user: admin._id,
        title: '🆕 New Order Received',
        message: `${order.customer || 'A customer'} placed order #${order._id.toString().slice(-6)} worth PKR ${order.total.toLocaleString()}.`,
        type: 'order',
        link: '/orders/history',
        branch: branchId,
      }));
      if (adminNotifications.length > 0) {
        await Notification.insertMany(adminNotifications);
      }
    } catch (err) {
      console.error('Admin notification failed:', err.message);
    }

    // Send confirmation email (non-blocking)
    if (order.email) {
      sendOrderConfirmation(order).catch((err) =>
        console.error('Order email failed:', err.message)
      );
    }

    res.status(201).json(await attachDeliveriesToOrders(order));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order
 * @route   PUT /api/orders/:id
 * @access  Owner
 */
const updateOrder = async (req, res, next) => {
  try {
    const existingOrder = await Order.findById(req.params.id);
    if (!existingOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!canAccessBranch(existingOrder, req)) {
      return res.status(403).json({ message: 'You can only update orders from your assigned branch.' });
    }

    // Allowlist: owner/manager can update these fields only
    const { status, deliveryAddress, deliveryAddressLine2, phone, email, comments, paymentStatus } = req.body;
    if (paymentStatus !== undefined && req.user?.role !== 'owner') {
      return res.status(403).json({ message: 'Only owner can update payment status.' });
    }
    let linkedPaymentForStatus = null;
    if (paymentStatus !== undefined) {
      linkedPaymentForStatus = await Payment.findOne({ order: req.params.id });
      if (paymentStatus === 'paid' && linkedPaymentForStatus?.method === 'bank_transfer' && !getReceiptUrl(linkedPaymentForStatus.receipt)) {
        return res.status(400).json({ message: 'A bank transfer receipt must be uploaded before marking this order as paid.' });
      }
    }

    const updateData = {};
    Object.entries({ status, deliveryAddress, deliveryAddressLine2, phone, email, comments }).forEach(([key, value]) => {
      if (value !== undefined) updateData[key] = value;
    });
    if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus;
    if (paymentStatus === 'paid' && linkedPaymentForStatus?.method === 'bank_transfer' && status === undefined) {
      updateData.status = 'confirmed';
    }

    const order = await Order.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    }).populate('branch', 'name location');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (paymentStatus !== undefined) {
      const paymentRecord = linkedPaymentForStatus || await Payment.findOne({ order: order._id });
      if (paymentRecord) {
        const previousPaymentStatus = paymentRecord.status;
        paymentRecord.status = paymentStatusToPaymentRecordStatus[paymentStatus] || 'pending';
        if (paymentStatus === 'paid') {
          paymentRecord.verifiedBy = req.user._id;
          paymentRecord.verifiedAt = new Date();
        } else {
          paymentRecord.verifiedBy = undefined;
          paymentRecord.verifiedAt = undefined;
        }
        paymentRecord.auditTrail = paymentRecord.auditTrail || [];
        paymentRecord.auditTrail.push({
          action: 'status_changed',
          previousStatus: previousPaymentStatus,
          newStatus: paymentRecord.status,
          note: 'Payment status changed from order management.',
          reference: paymentRecord.transactionRef,
          changedBy: req.user._id,
          role: req.user.role,
          changedAt: new Date(),
        });
        if (paymentRecord.auditTrail.length > 50) {
          paymentRecord.auditTrail = paymentRecord.auditTrail.slice(paymentRecord.auditTrail.length - 50);
        }
        await paymentRecord.save();
      }
    }

    await Delivery.findOneAndUpdate(
      { order: order._id },
      {
        ...(deliveryAddress !== undefined ? { address: deliveryAddress } : {}),
        ...(deliveryAddressLine2 !== undefined ? { addressLine2: deliveryAddressLine2 } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(email !== undefined ? { email } : {}),
      }
    );

    res.json(await attachDeliveriesToOrders(order));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order status with notification and email
 * @route   PUT /api/orders/:id/status
 * @access  Owner
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
    }

    const existingOrder = await Order.findById(req.params.id);
    if (!existingOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!canAccessBranch(existingOrder, req)) {
      return res.status(403).json({ message: 'You can only update orders from your assigned branch.' });
    }

    existingOrder.status = status;
    await existingOrder.save();
    const order = await Order.findById(existingOrder._id).populate('branch', 'name location');

    // Create notification for status change
    const statusMessages = {
      confirmed: 'Your order has been confirmed!',
      processing: 'Your order is being processed.',
      shipped: 'Your order has been shipped!',
      delivered: 'Your order has been delivered!',
      cancelled: 'Your order has been cancelled.',
    };

    if (order.customerId && statusMessages[status]) {
      try {
        await Notification.create({
          user: order.customerId,
          title: `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`,
          message: statusMessages[status] + ` Order #${order._id.toString().slice(-6)}`,
          type: status === 'cancelled' ? 'alert' : status === 'delivered' ? 'success' : 'order',
          link: '/orders/history',
          branch: order.branch?._id || order.branch,
        });
      } catch (err) {
        console.error('Status notification failed:', err.message);
      }
    }

    // Send email notification (non-blocking)
    if (order.email) {
      sendOrderStatusUpdate(order).catch((err) =>
        console.error('Status email failed:', err.message)
      );
    }

    // Keep delivery status aligned with order status.
    if (status === 'shipped' || status === 'delivered' || status === 'cancelled') {
      try {
        const deliveryStatusMap = {
          shipped: 'in_transit',
          delivered: 'delivered',
          cancelled: 'canceled',
        };
        await Delivery.findOneAndUpdate(
          { order: order._id },
          {
            status: deliveryStatusMap[status],
            ...(status === 'shipped' ? { inTransitAt: new Date() } : {}),
            ...(status === 'delivered' ? { deliveryDate: new Date(), deliveredAt: new Date() } : {}),
            ...(status === 'cancelled' ? { canceledAt: new Date() } : {}),
          }
        );
      } catch (err) {
        console.error('Delivery status update failed:', err.message);
      }
    }

    res.json(await attachDeliveriesToOrders(order));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete order
 * @route   DELETE /api/orders/:id
 * @access  Owner
 */
const deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    await order.deleteOne();
    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getOrders, getOrderById, createOrder, updateOrder, updateOrderStatus, deleteOrder };
