const Payment = require('../models/Payment');
const Order = require('../models/Order');
const {
  deleteStoredReceipt,
  getReceiptUrl,
  storePaymentReceipt,
} = require('../utils/paymentReceiptStorage');
const { canAccessBranch, getScopedBranchQuery } = require('../utils/accessScope');

/** Helper: check if user is owner or manager */
const isAdmin = (user) => ['owner', 'manager'].includes(user.role);

const orderPaymentMethods = ['cod', 'bank_transfer'];
const paymentStatuses = ['pending', 'completed', 'failed', 'refunded'];
const orderPaymentStatusMap = {
  pending: 'pending',
  completed: 'paid',
  failed: 'failed',
  refunded: 'refunded',
};

const receiptUploadedQuery = {
  $or: [
    { 'receipt.secureUrl': { $exists: true, $ne: '' } },
    { 'receipt.dataUrl': { $exists: true, $ne: '' } },
    { 'receipt.uploadedAt': { $exists: true } },
  ],
};

const bankTransfersNeedingReviewQuery = {
  method: 'bank_transfer',
  status: 'pending',
  ...receiptUploadedQuery,
};

const cleanText = (value, maxLength = 300) => (
  typeof value === 'string' ? value.trim().slice(0, maxLength) : undefined
);

const populatePayment = (query) => query
  .populate('order', 'customer customerId total status date paymentMethod paymentStatus')
  .populate('transaction', 'type animalTag price party')
  .populate('verifiedBy', 'name email')
  .populate('receipt.uploadedBy', 'name email')
  .populate('auditTrail.changedBy', 'name email role');

const addAuditEntry = (payment, req, entry) => {
  payment.auditTrail = payment.auditTrail || [];
  payment.auditTrail.push({
    ...entry,
    changedBy: req.user?._id,
    role: req.user?.role,
    changedAt: new Date(),
  });
  if (payment.auditTrail.length > 50) {
    payment.auditTrail = payment.auditTrail.slice(payment.auditTrail.length - 50);
  }
};

const canCustomerAccessPayment = (payment, user) => (
  payment.order?.customerId?.toString?.() === user.id || payment.order?.customerId?.toString?.() === user._id?.toString()
);

/**
 * @desc    Create payment
 * @route   POST /api/payments
 * @access  Owner, Customer (own order only)
 */
const createPayment = async (req, res, next) => {
  try {
    // Owner allowlist. Customer COD/bank-transfer payment records are created with the order.
    const { order: orderId, transaction, branch, amount, method, status, transactionRef, paymentDate } = req.body;
    const paymentData = { order: orderId, transaction, branch, amount, method, status, transactionRef, paymentDate };

    if (orderId) {
      const order = await Order.findById(orderId);
      if (!order) return res.status(404).json({ message: 'Order not found.' });
      paymentData.amount = order.total;
      paymentData.branch = branch || order.branch;
      paymentData.method = orderPaymentMethods.includes(method) ? method : order.paymentMethod || 'cod';
      paymentData.status = paymentStatuses.includes(status) ? status : 'pending';
    }

    const payment = await Payment.create(paymentData);
    payment.auditTrail = [{
      action: 'created',
      newStatus: payment.status,
      note: 'Payment record created.',
      changedBy: req.user?._id,
      role: req.user?.role,
      changedAt: new Date(),
    }];
    await payment.save();
    res.status(201).json(await populatePayment(Payment.findById(payment._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get payment summary/report stats
 * @route   GET /api/payments/summary
 * @access  Owner, Manager
 */
const getPaymentSummary = async (req, res, next) => {
  try {
    if (!isAdmin(req.user)) {
      return res.status(403).json({ message: 'Not authorized to access payment summary.' });
    }

    const scopedQuery = getScopedBranchQuery(req);
    const [statusSummary, methodSummary, pendingBankTransfers, pendingCod] = await Promise.all([
      Payment.aggregate([
        { $match: scopedQuery },
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: scopedQuery },
        { $group: { _id: '$method', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
      ]),
      populatePayment(Payment.find({ ...bankTransfersNeedingReviewQuery, ...scopedQuery }).sort({ updatedAt: -1 }).limit(8)),
      Payment.countDocuments({ method: 'cod', status: 'pending', ...scopedQuery }),
    ]);

    const byStatus = statusSummary.reduce((acc, row) => ({
      ...acc,
      [row._id || 'pending']: { count: row.count || 0, amount: row.amount || 0 },
    }), {});
    const byMethod = methodSummary.reduce((acc, row) => ({
      ...acc,
      [row._id || 'unknown']: { count: row.count || 0, amount: row.amount || 0 },
    }), {});

    res.json({
      byStatus,
      byMethod,
      pendingCod,
      pendingBankTransfers,
      failedOrRefunded: (byStatus.failed?.count || 0) + (byStatus.refunded?.count || 0),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all payments
 * @route   GET /api/payments
 * @access  Owner, Manager (all), Customer (own orders only)
 */
const getAllPayments = async (req, res, next) => {
  try {
    if (isAdmin(req.user)) {
      const payments = await populatePayment(Payment.find(getScopedBranchQuery(req)).sort({ paymentDate: -1 }));
      return res.json(payments);
    }

    // Customer: only payments linked to their own orders
    const myOrders = await Order.find({ customerId: req.user._id }).select('_id');
    const orderIds = myOrders.map((o) => o._id);
    const payments = await populatePayment(Payment.find({ order: { $in: orderIds } }).sort({ paymentDate: -1 }));
    res.json(payments);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single payment
 * @route   GET /api/payments/:id
 * @access  Owner, Manager, Customer (own order only)
 */
const getPaymentById = async (req, res, next) => {
  try {
    const payment = await populatePayment(Payment.findById(req.params.id));
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Customers can only view payments for their own orders
    if (req.user.role === 'customer') {
      const order = payment.order;
      if (!order || !order.customerId || order.customerId.toString() !== req.user.id) {
        return res.status(403).json({ message: 'Not authorized to access this resource' });
      }
    }
    if (!canAccessBranch(payment, req)) {
      return res.status(403).json({ message: 'You can only access payments from your assigned branch.' });
    }

    res.json(payment);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get payment linked to an order
 * @route   GET /api/payments/order/:orderId
 * @access  Owner, Manager, Customer (own order only)
 */
const getPaymentByOrderId = async (req, res, next) => {
  try {
    const payment = await populatePayment(Payment.findOne({ order: req.params.orderId }));
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found for this order.' });
    }
    if (req.user.role === 'customer' && !canCustomerAccessPayment(payment, req.user)) {
      return res.status(403).json({ message: 'Not authorized to access this payment.' });
    }
    if (!canAccessBranch(payment, req)) {
      return res.status(403).json({ message: 'You can only access payments from your assigned branch.' });
    }

    res.json(payment);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update payment
 * @route   PUT /api/payments/:id
 * @access  Owner
 */
const updatePayment = async (req, res, next) => {
  try {
    // Owner allowlist: cannot change the linked order or transaction.
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    const { amount, method, status, transactionRef, paymentDate, verificationNote } = req.body;
    const nextStatus = paymentStatuses.includes(status) ? status : payment.status;

    if (payment.method === 'bank_transfer' && nextStatus === 'completed' && !getReceiptUrl(payment.receipt)) {
      return res.status(400).json({ message: 'A bank transfer receipt must be uploaded before marking this payment as paid.' });
    }

    if (payment.order) {
      const previousStatus = payment.status;
      const previousRef = payment.transactionRef || '';
      const previousNote = payment.verificationNote || '';
      payment.status = nextStatus;
      if (transactionRef !== undefined) payment.transactionRef = cleanText(transactionRef, 120);
      if (verificationNote !== undefined) payment.verificationNote = cleanText(verificationNote, 300);
      if (paymentDate !== undefined) payment.paymentDate = paymentDate || payment.paymentDate;
      if (nextStatus === 'completed') {
        payment.verifiedBy = req.user._id;
        payment.verifiedAt = new Date();
      } else {
        payment.verifiedBy = undefined;
        payment.verifiedAt = undefined;
      }
      if (previousStatus !== nextStatus) {
        addAuditEntry(payment, req, {
          action: 'status_changed',
          previousStatus,
          newStatus: nextStatus,
          note: payment.verificationNote || `Payment status changed to ${nextStatus}.`,
          reference: payment.transactionRef,
        });
      } else if (previousRef !== (payment.transactionRef || '')) {
        addAuditEntry(payment, req, {
          action: 'reference_updated',
          previousStatus,
          newStatus: nextStatus,
          note: 'Payment reference updated.',
          reference: payment.transactionRef,
        });
      } else if (previousNote !== (payment.verificationNote || '')) {
        addAuditEntry(payment, req, {
          action: 'note_updated',
          previousStatus,
          newStatus: nextStatus,
          note: payment.verificationNote,
          reference: payment.transactionRef,
        });
      }

      await payment.save();
      const orderUpdate = {
        paymentStatus: orderPaymentStatusMap[nextStatus] || 'pending',
      };
      if (payment.method === 'bank_transfer' && nextStatus === 'completed') {
        orderUpdate.status = 'confirmed';
      }
      await Order.findByIdAndUpdate(payment.order, orderUpdate);
      return res.json(await populatePayment(Payment.findById(payment._id)));
    }

    const previousStatus = payment.status;
    const previousRef = payment.transactionRef || '';
    const previousNote = payment.verificationNote || '';
    if (amount !== undefined) payment.amount = amount;
    if (method !== undefined) payment.method = method;
    payment.status = nextStatus;
    if (transactionRef !== undefined) payment.transactionRef = cleanText(transactionRef, 120);
    if (verificationNote !== undefined) payment.verificationNote = cleanText(verificationNote, 300);
    if (paymentDate !== undefined) payment.paymentDate = paymentDate || payment.paymentDate;
    if (nextStatus === 'completed') {
      payment.verifiedBy = req.user._id;
      payment.verifiedAt = new Date();
    } else {
      payment.verifiedBy = undefined;
      payment.verifiedAt = undefined;
    }
    if (previousStatus !== nextStatus) {
      addAuditEntry(payment, req, {
        action: 'status_changed',
        previousStatus,
        newStatus: nextStatus,
        note: payment.verificationNote || `Payment status changed to ${nextStatus}.`,
        reference: payment.transactionRef,
      });
    } else if (previousRef !== (payment.transactionRef || '')) {
      addAuditEntry(payment, req, {
        action: 'reference_updated',
        previousStatus,
        newStatus: nextStatus,
        note: 'Payment reference updated.',
        reference: payment.transactionRef,
      });
    } else if (previousNote !== (payment.verificationNote || '')) {
      addAuditEntry(payment, req, {
        action: 'note_updated',
        previousStatus,
        newStatus: nextStatus,
        note: payment.verificationNote,
        reference: payment.transactionRef,
      });
    }

    await payment.save();
    res.json(await populatePayment(Payment.findById(payment._id)));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload or replace receipt for own bank-transfer payment
 * @route   POST /api/payments/:id/receipt
 * @access  Customer
 */
const uploadPaymentReceipt = async (req, res, next) => {
  let newReceipt = null;
  try {
    const payment = await populatePayment(Payment.findById(req.params.id));
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    if (req.user.role !== 'customer' || !canCustomerAccessPayment(payment, req.user)) {
      return res.status(403).json({ message: 'Not authorized to upload this receipt.' });
    }
    if (payment.method !== 'bank_transfer') {
      return res.status(400).json({ message: 'Receipt upload is only available for bank transfer payments.' });
    }
    if (payment.status === 'completed' || payment.status === 'refunded') {
      return res.status(400).json({ message: 'This payment is already finalized.' });
    }

    const { transactionRef, note } = req.body;
    const oldReceipt = payment.receipt?.toObject ? payment.receipt.toObject() : payment.receipt;
    const hadReceipt = Boolean(getReceiptUrl(payment.receipt));
    const previousStatus = payment.status;
    newReceipt = await storePaymentReceipt({
      payload: req.body,
      userId: req.user._id,
      hadReceipt,
    });
    payment.receipt = newReceipt;
    if (transactionRef !== undefined) payment.transactionRef = cleanText(transactionRef, 120);
    if (note !== undefined) payment.notes = cleanText(note, 300);
    payment.status = 'pending';
    addAuditEntry(payment, req, {
      action: hadReceipt ? 'receipt_replaced' : 'receipt_uploaded',
      previousStatus,
      newStatus: payment.status,
      note: cleanText(note, 300) || 'Customer uploaded payment receipt.',
      reference: payment.transactionRef,
    });

    await payment.save();
    if (hadReceipt) {
      await deleteStoredReceipt(oldReceipt);
    }
    if (payment.order?._id) {
      await Order.findByIdAndUpdate(payment.order._id, { paymentStatus: 'pending' });
    }
    res.json(await populatePayment(Payment.findById(payment._id)));
  } catch (error) {
    if (newReceipt) {
      await deleteStoredReceipt(newReceipt);
    }
    next(error);
  }
};

/**
 * @desc    Delete payment
 * @route   DELETE /api/payments/:id
 * @access  Owner
 */
const deletePayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    await payment.deleteOne();
    res.json({ message: 'Payment deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPayment,
  getPaymentSummary,
  getAllPayments,
  getPaymentById,
  getPaymentByOrderId,
  updatePayment,
  uploadPaymentReceipt,
  deletePayment,
};
