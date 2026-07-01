const mongoose = require('mongoose');

/**
 * Inventory Movement Model
 * Records every stock change so inventory quantity stays auditable.
 */
const inventoryMovementSchema = new mongoose.Schema(
  {
    inventory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inventory',
      required: [true, 'Inventory item is required'],
    },
    type: {
      type: String,
      enum: ['opening_stock', 'purchase', 'usage', 'waste', 'return_to_vendor', 'adjustment_in', 'adjustment_out'],
      required: [true, 'Movement type is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.01, 'Quantity must be greater than zero'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    newQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    vendorName: {
      type: String,
      trim: true,
    },
    invoiceNumber: {
      type: String,
      trim: true,
    },
    unitCost: {
      type: Number,
      min: [0, 'Unit cost cannot be negative'],
    },
    totalCost: {
      type: Number,
      min: [0, 'Total cost cannot be negative'],
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'partial', 'unpaid'],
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
    paymentDueDate: {
      type: Date,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'card', 'cheque', 'other'],
    },
    paidAt: {
      type: Date,
    },
    reason: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

inventoryMovementSchema.index({ branch: 1, date: -1, createdAt: -1 });
inventoryMovementSchema.index({ inventory: 1, date: -1, createdAt: -1 });
inventoryMovementSchema.index({ vendor: 1, date: -1 });

module.exports = mongoose.model('InventoryMovement', inventoryMovementSchema);
