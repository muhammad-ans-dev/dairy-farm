const mongoose = require('mongoose');

/**
 * Vendor Model
 * Supplier/vendor management with contact info and rating
 */
const vendorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vendor name is required'],
      trim: true,
    },
    contact: {
      type: String,
      trim: true,
    },
    contactPerson: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['feed', 'medicine', 'equipment', 'animals', 'supplies', 'other'],
    },
    address: {
      type: String,
      trim: true,
    },
    products: {
      type: [String],
      default: [],
    },
    paymentTerms: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vendor', vendorSchema);
