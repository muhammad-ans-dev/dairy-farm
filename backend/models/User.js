const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Model
 * Supports owner, manager, and customer roles
 * Password is automatically hashed before save
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [10, 'Password must be at least 10 characters'],
      select: false, // Don't return password in queries by default
    },
    role: {
      type: String,
      enum: ['owner', 'manager', 'customer'],
      default: 'customer',
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    resetOtp: String,
    resetOtpExpiry: Date,
    resetOtpAttempts: {
      type: Number,
      default: 0,
    },
    otpRequestCount: {
      type: Number,
      default: 0,
    },
    otpBlockedUntil: Date,
    customerSessionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    adminSessionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
