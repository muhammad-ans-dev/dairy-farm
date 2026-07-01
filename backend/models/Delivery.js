const mongoose = require('mongoose');

/**
 * Delivery Model
 * Tracks order deliveries with customer address and tracking info
 */
const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order is required'],
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
    // Customer delivery info
    address: {
      type: String,
      trim: true,
    },
    addressLine2: {
      type: String,
      trim: true,
      maxlength: [120, 'Apartment or suite details cannot exceed 120 characters'],
    },
    phone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    deliveryDate: {
      type: Date,
    },
    estimatedDelivery: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'picked_up', 'dispatched', 'in_transit', 'delivered', 'failed', 'canceled'],
      default: 'pending',
    },
    riderName: {
      type: String,
      trim: true,
    },
    riderPhone: {
      type: String,
      trim: true,
    },
    vehicleNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },
    deliveredBy: {
      type: String,
      trim: true,
    },
    assignedAt: {
      type: Date,
    },
    pickedUpAt: {
      type: Date,
    },
    dispatchedAt: {
      type: Date,
    },
    inTransitAt: {
      type: Date,
    },
    deliveredAt: {
      type: Date,
    },
    failedAt: {
      type: Date,
    },
    canceledAt: {
      type: Date,
    },
    failedReason: {
      type: String,
      trim: true,
      maxlength: [300, 'Failed reason cannot exceed 300 characters'],
    },
    trackingNotes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

deliverySchema.index({ branch: 1, status: 1, createdAt: -1 });
deliverySchema.index({ order: 1, createdAt: -1 });
deliverySchema.index({ estimatedDelivery: 1, status: 1 });

module.exports = mongoose.model('Delivery', deliverySchema);
