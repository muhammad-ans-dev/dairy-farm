const mongoose = require('mongoose');

/**
 * Expense Model
 * Tracks farm operational expenses by category
 */
const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['feed', 'medical', 'animals', 'supplies', 'equipment', 'utilities', 'salary', 'maintenance', 'transport', 'other'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    description: {
      type: String,
      trim: true,
    },
    paidTo: {
      type: String,
      required: [true, 'Paid-to field is required'],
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
      enum: ['cash', 'bank_transfer', 'card', 'cheque', 'other'],
    },
    paymentDueDate: {
      type: Date,
    },
    paidAt: {
      type: Date,
    },
    source: {
      type: String,
      enum: ['manual', 'inventory_purchase', 'animal_purchase', 'animal_health', 'animal_vaccination'],
      default: 'manual',
    },
    inventoryMovement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InventoryMovement',
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
    },
    healthRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HealthRecord',
    },
    vaccination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vaccination',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
  },
  { timestamps: true }
);

expenseSchema.index({ branch: 1, date: -1 });
expenseSchema.index({ branch: 1, paymentStatus: 1, paymentDueDate: 1 });
expenseSchema.index({ vendor: 1, date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
