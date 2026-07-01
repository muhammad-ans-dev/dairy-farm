const mongoose = require('mongoose');

/**
 * Salary Model
 * Tracks employee salary payments per month
 * Stores employeeName for easy display without population
 */
const salarySchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee is required'],
    },
    employeeName: {
      type: String,
      trim: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [1, 'Amount must be greater than 0'],
    },
    month: {
      type: String,
      required: [true, 'Month is required'],
      trim: true,
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
    },
    advanceDeduction: {
      type: Number,
      min: [0, 'Advance deduction cannot be negative'],
      default: 0,
    },
    netPayable: {
      type: Number,
      min: [0, 'Net payable cannot be negative'],
      default: 0,
    },
    amountPaid: {
      type: Number,
      min: [0, 'Paid amount cannot be negative'],
      default: 0,
    },
    balanceDue: {
      type: Number,
      min: [0, 'Balance due cannot be negative'],
      default: 0,
    },
    status: {
      type: String,
      enum: ['paid', 'partial', 'unpaid'],
      default: 'unpaid',
    },
    paymentDate: {
      type: Date,
    },
    appliedAdvances: [{
      advance: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SalaryAdvance',
      },
      amount: {
        type: Number,
        min: 0,
      },
    }],
  },
  { timestamps: true }
);

salarySchema.index({ branch: 1, year: -1, month: 1 });
salarySchema.index({ employee: 1, year: 1, month: 1 });

module.exports = mongoose.model('Salary', salarySchema);
