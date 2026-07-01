const mongoose = require('mongoose');

/**
 * SalaryAdvance Model
 * Tracks salary advances taken before monthly payroll is paid.
 */
const salaryAdvanceSchema = new mongoose.Schema(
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
      required: [true, 'Advance amount is required'],
      min: [1, 'Advance amount must be greater than 0'],
    },
    appliedAmount: {
      type: Number,
      min: [0, 'Applied amount cannot be negative'],
      default: 0,
    },
    remainingAmount: {
      type: Number,
      min: [0, 'Remaining amount cannot be negative'],
      default: 0,
    },
    date: {
      type: Date,
      required: [true, 'Advance date is required'],
      default: Date.now,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: ['open', 'partial', 'applied', 'cancelled'],
      default: 'open',
    },
    applications: [{
      salary: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Salary',
      },
      amount: {
        type: Number,
        min: 0,
      },
      appliedAt: {
        type: Date,
        default: Date.now,
      },
    }],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

salaryAdvanceSchema.pre('validate', function normalizeAdvance(next) {
  const applied = (this.applications || []).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  this.appliedAmount = Math.min(Math.max(applied, 0), this.amount || 0);

  if (this.status === 'cancelled') {
    this.remainingAmount = 0;
  } else {
    this.remainingAmount = Math.max((this.amount || 0) - this.appliedAmount, 0);
    if (this.remainingAmount <= 0 && this.amount > 0) this.status = 'applied';
    else if (this.appliedAmount > 0) this.status = 'partial';
    else this.status = 'open';
  }

  next();
});

salaryAdvanceSchema.index({ branch: 1, status: 1, date: -1 });
salaryAdvanceSchema.index({ employee: 1, status: 1, date: -1 });

module.exports = mongoose.model('SalaryAdvance', salaryAdvanceSchema);
