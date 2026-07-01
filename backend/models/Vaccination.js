const mongoose = require('mongoose');

/**
 * Vaccination Model
 * Tracks animal vaccinations with scheduling for next due date
 */
const vaccinationSchema = new mongoose.Schema(
  {
    animal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Animal',
      required: [true, 'Animal ID is required'],
    },
    vaccineName: {
      type: String,
      required: [true, 'Vaccine name is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Vaccination date is required'],
      default: Date.now,
    },
    nextDueDate: {
      type: Date,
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
    vaccineManufacturer: {
      type: String,
      trim: true,
    },
    batchNo: {
      type: String,
      trim: true,
    },
    dosage: {
      type: String,
      trim: true,
    },
    medicineVendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    expense: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
    },
    cost: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

vaccinationSchema.index({ animal: 1, date: -1 });
vaccinationSchema.index({ nextDueDate: 1 });

module.exports = mongoose.model('Vaccination', vaccinationSchema);
