const mongoose = require('mongoose');

const paymentMethods = ['cash', 'bank_transfer', 'card', 'cheque', 'other'];

/**
 * Transaction Model
 * Tracks animal purchase and sale transactions
 */
const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: [true, 'Transaction type is required'],
      enum: ['purchase', 'sale'],
    },
    animalTag: {
      type: String,
      required: [true, 'Animal tag is required'],
      trim: true,
    },
    animal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Animal',
    },
    breed: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    party: {
      type: String,
      required: [true, 'Party name is required'],
      trim: true,
    },
    partyContact: {
      type: String,
      trim: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    invoiceNumber: {
      type: String,
      trim: true,
    },
    receiptNumber: {
      type: String,
      trim: true,
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'partial', 'unpaid'],
      default: 'paid',
    },
    amountPaid: {
      type: Number,
      min: [0, 'Amount paid cannot be negative'],
      default: 0,
    },
    balanceDue: {
      type: Number,
      min: [0, 'Balance due cannot be negative'],
      default: 0,
    },
    paymentMethod: {
      type: String,
      enum: paymentMethods,
    },
    paymentDueDate: {
      type: Date,
    },
    paidAt: {
      type: Date,
    },
    expense: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ branch: 1, type: 1, date: -1 });
transactionSchema.index({ vendor: 1, date: -1 });
transactionSchema.index({ animal: 1, date: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
