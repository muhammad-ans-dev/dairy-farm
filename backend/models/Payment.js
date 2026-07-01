const mongoose = require('mongoose');

/**
 * Payment Model
 * Tracks payments for orders with multiple payment methods
 */
const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    method: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: ['cash', 'card', 'online', 'cod', 'bank_transfer'],
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending',
    },
    transactionRef: {
      type: String,
      trim: true,
      maxlength: [120, 'Transaction reference cannot exceed 120 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Payment note cannot exceed 300 characters'],
    },
    verificationNote: {
      type: String,
      trim: true,
      maxlength: [300, 'Verification note cannot exceed 300 characters'],
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    receipt: {
      provider: {
        type: String,
        enum: ['cloudinary', 'mongodb'],
      },
      publicId: { type: String, trim: true, maxlength: [220, 'Receipt storage id cannot exceed 220 characters'] },
      secureUrl: { type: String, trim: true },
      resourceType: { type: String, trim: true, maxlength: [40, 'Receipt resource type cannot exceed 40 characters'] },
      fileName: { type: String, trim: true, maxlength: [180, 'Receipt file name cannot exceed 180 characters'] },
      mimeType: { type: String, trim: true, maxlength: [80, 'Receipt file type cannot exceed 80 characters'] },
      size: { type: Number, min: 0 },
      // Legacy field kept so old MongoDB-stored receipts still display after migration.
      dataUrl: { type: String },
      uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      uploadedAt: Date,
      status: {
        type: String,
        enum: ['submitted', 'reviewed', 'replaced'],
      },
    },
    auditTrail: [
      {
        action: {
          type: String,
          enum: ['created', 'status_changed', 'receipt_uploaded', 'receipt_replaced', 'note_updated', 'reference_updated'],
          required: true,
        },
        previousStatus: {
          type: String,
          enum: ['pending', 'completed', 'failed', 'refunded'],
        },
        newStatus: {
          type: String,
          enum: ['pending', 'completed', 'failed', 'refunded'],
        },
        note: {
          type: String,
          trim: true,
          maxlength: [300, 'Audit note cannot exceed 300 characters'],
        },
        reference: {
          type: String,
          trim: true,
          maxlength: [120, 'Audit reference cannot exceed 120 characters'],
        },
        changedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        role: {
          type: String,
          trim: true,
        },
        changedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    paymentDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ branch: 1, status: 1, paymentDate: -1 });
paymentSchema.index({ order: 1, paymentDate: -1 });
paymentSchema.index({ method: 1, status: 1, updatedAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
