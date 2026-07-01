const mongoose = require('mongoose');

/**
 * Employee Model
 * Dedicated employee records for the dairy farm (separate from user accounts)
 * Employees may or may not have system login accounts
 */
const employeeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Employee name is required'],
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    cnic: {
      type: String,
      trim: true,
    },
    position: {
      type: String,
      required: [true, 'Position is required'],
      enum: ['farm_worker', 'milker', 'veterinarian', 'driver', 'manager', 'accountant', 'security', 'cleaner', 'other'],
      default: 'farm_worker',
    },
    department: {
      type: String,
      enum: ['dairy', 'livestock', 'delivery', 'admin', 'maintenance', 'other'],
      default: 'dairy',
    },
    salary: {
      type: Number,
      min: [0, 'Salary cannot be negative'],
      default: 0,
    },
    joiningDate: {
      type: Date,
      default: Date.now,
    },
    address: {
      type: String,
      trim: true,
    },
    emergencyContact: {
      type: String,
      trim: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'terminated'],
      default: 'active',
    },
  },
  { timestamps: true }
);

employeeSchema.index({ branch: 1, status: 1, name: 1 });
employeeSchema.index({ cnic: 1 }, { sparse: true });

module.exports = mongoose.model('Employee', employeeSchema);
