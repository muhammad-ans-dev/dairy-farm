const mongoose = require('mongoose');

/**
 * Inventory Model
 * Tracks farm supplies, feed, and medicine with low-stock alerts
 */
const inventorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['feed', 'medicine', 'supplies', 'equipment', 'other'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
    },
    itemCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    minStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    reorderQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    supplier: {
      type: String,
      trim: true,
    },
    batchNumber: {
      type: String,
      trim: true,
    },
    expiryDate: {
      type: Date,
    },
    storageLocation: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
  },
  { timestamps: true }
);

// Virtual field to check if item is below minimum stock
inventorySchema.virtual('isLowStock').get(function () {
  return this.quantity < this.minStock;
});

inventorySchema.virtual('stockStatus').get(function () {
  if (this.quantity <= 0) return 'out_of_stock';
  if (this.minStock > 0 && this.quantity <= this.minStock / 2) return 'critical';
  if (this.minStock > 0 && this.quantity <= this.minStock) return 'low';
  return 'in_stock';
});

// Include virtuals in JSON output
inventorySchema.set('toJSON', { virtuals: true });

inventorySchema.index({ branch: 1, category: 1, name: 1 });
inventorySchema.index({ branch: 1, quantity: 1 });
inventorySchema.index({ vendor: 1, name: 1 });

module.exports = mongoose.model('Inventory', inventorySchema);
