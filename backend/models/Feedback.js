const mongoose = require('mongoose');

/**
 * Feedback Model
 * Customer/user feedback on products or branches
 */
const feedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    verifiedPurchase: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

feedbackSchema.index(
  { user: 1, product: 1 },
  {
    unique: true,
    partialFilterExpression: { product: { $exists: true } },
  }
);
feedbackSchema.index({ isPublic: 1, verifiedPurchase: 1, rating: -1, createdAt: -1 });
feedbackSchema.index({ product: 1, isPublic: 1, createdAt: -1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
