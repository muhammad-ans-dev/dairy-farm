const mongoose = require('mongoose');

/**
 * Product Model
 * Dairy farm products available for customer ordering
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    nameUrdu: {
      type: String,
      trim: true,
      maxlength: [160, 'Urdu name cannot exceed 160 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['milk', 'butter', 'cheese', 'yogurt', 'cream', 'ghee', 'other'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      enum: ['liter', 'kg', 'pack'],
    },
    description: {
      type: String,
      trim: true,
    },
    descriptionUrdu: {
      type: String,
      trim: true,
      maxlength: [2000, 'Urdu description cannot exceed 2000 characters'],
    },
    image: {
      type: String,
      trim: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      default: 0,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    deliveryTime: {
      type: String,
      default: 'Same Day Delivery',
    },
    deliveryTimeUrdu: {
      type: String,
      trim: true,
      maxlength: [160, 'Urdu delivery time cannot exceed 160 characters'],
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
  },
  { timestamps: true }
);

productSchema.index({ isAvailable: 1, createdAt: -1 });
productSchema.index({ branch: 1, isAvailable: 1, createdAt: -1 });

module.exports = mongoose.model('Product', productSchema);
