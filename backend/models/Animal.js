const mongoose = require('mongoose');

/**
 * Animal Model
 * Tracks livestock with health status, milk production, and weight
 */
const animalSchema = new mongoose.Schema(
  {
    tag: {
      type: String,
      required: [true, 'Animal tag is required'],
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Animal name is required'],
      trim: true,
    },
    breed: {
      type: String,
      required: [true, 'Breed is required'],
      trim: true,
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
    },
    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: ['Male', 'Female'],
    },
    healthStatus: {
      type: String,
      enum: ['healthy', 'sick', 'recovering', 'critical'],
      default: 'healthy',
    },
    milkProduction: {
      type: Number,
      default: 0,
      min: 0,
    },
    weight: {
      type: Number,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'sold', 'deceased'],
      default: 'active',
    },
    lastCheckup: {
      type: Date,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
  },
  { timestamps: true }
);

animalSchema.index({ branch: 1, status: 1, createdAt: -1 });
animalSchema.index({ branch: 1, healthStatus: 1 });
animalSchema.index({ gender: 1, status: 1 });

module.exports = mongoose.model('Animal', animalSchema);
