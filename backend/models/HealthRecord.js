const mongoose = require('mongoose');

/**
 * HealthRecord Model
 * Tracks animal health checkups, conditions, and treatments
 */
const healthRecordSchema = new mongoose.Schema(
  {
    animal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Animal',
      required: [true, 'Animal ID is required'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      trim: true,
    },
    treatment: {
      type: String,
      trim: true,
    },
    veterinarian: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    // Extended fields
    doctorName: {
      type: String,
      trim: true,
    },
    doctorPhone: {
      type: String,
      trim: true,
    },
    clinicOrHospitalName: {
      type: String,
      trim: true,
    },
    diagnosis: {
      type: String,
      trim: true,
    },
    symptoms: {
      type: String,
      trim: true,
    },
    medicineName: {
      type: String,
      trim: true,
    },
    dosage: {
      type: String,
      trim: true,
    },
    treatmentCost: {
      type: Number,
      min: 0,
      default: 0,
    },
    medicineVendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    expense: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
    },
    followUpDate: {
      type: Date,
    },
  },
  { timestamps: true }
);

healthRecordSchema.index({ animal: 1, date: -1 });
healthRecordSchema.index({ followUpDate: 1 });

module.exports = mongoose.model('HealthRecord', healthRecordSchema);
