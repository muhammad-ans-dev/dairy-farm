const mongoose = require('mongoose');

/**
 * ContactMessage Model
 * Stores customer inquiries submitted via the public contact form
 */
const contactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [200, 'Subject cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['new', 'read', 'replied'],
      default: 'new',
    },
    replyMessage: {
      type: String,
      trim: true,
      maxlength: [4000, 'Reply cannot exceed 4000 characters'],
    },
    replySubject: {
      type: String,
      trim: true,
      maxlength: [250, 'Reply subject cannot exceed 250 characters'],
    },
    repliedAt: {
      type: Date,
    },
    replyLastAttemptAt: {
      type: Date,
    },
    repliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    replyEmailSent: {
      type: Boolean,
      default: false,
    },
    replyDeliveryStatus: {
      type: String,
      enum: ['not_sent', 'accepted', 'rejected', 'failed'],
      default: 'not_sent',
    },
    replyEmailMessageId: {
      type: String,
      trim: true,
    },
    replyEmailAccepted: [{
      type: String,
      trim: true,
    }],
    replyEmailRejected: [{
      type: String,
      trim: true,
    }],
    replyEmailResponse: {
      type: String,
      trim: true,
    },
    replyFailureReason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

contactMessageSchema.index({ status: 1, createdAt: -1 });
contactMessageSchema.index({ isRead: 1, createdAt: -1 });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
