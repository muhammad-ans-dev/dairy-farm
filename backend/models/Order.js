const mongoose = require('mongoose');

/**
 * Order Model
 * Customer orders with embedded line items, delivery info, and payment details
 */
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: String, required: true },
    productUrdu: { type: String, trim: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    items: {
      type: [orderItemSchema],
      required: [true, 'Order must have at least one item'],
      validate: [(v) => v.length > 0, 'Order must have at least one item'],
    },
    total: {
      type: Number,
      required: [true, 'Total is required'],
      min: [0, 'Total cannot be negative'],
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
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
    // Delivery information
    deliveryAddress: {
      type: String,
      trim: true,
    },
    deliveryAddressLine2: {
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
    comments: {
      type: String,
      trim: true,
      maxlength: [500, 'Comments cannot exceed 500 characters'],
    },
    // Payment information
    paymentMethod: {
      type: String,
      enum: ['cod', 'bank_transfer'],
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

orderSchema.index({ branch: 1, status: 1, date: -1 });
orderSchema.index({ customerId: 1, date: -1 });
orderSchema.index({ paymentStatus: 1, date: -1 });

module.exports = mongoose.model('Order', orderSchema);
