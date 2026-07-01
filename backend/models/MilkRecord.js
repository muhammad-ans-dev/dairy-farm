const mongoose = require('mongoose');

/**
 * MilkRecord Model
 * Tracks daily milk production per animal with shift and quality
 */
const milkRecordSchema = new mongoose.Schema(
  {
    animalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Animal',
      required: [true, 'Animal ID is required'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    quantity: {
      type: Number,
      required: [true, 'Milk quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    shift: {
      type: String,
      enum: ['morning', 'evening'],
      required: [true, 'Shift is required'],
    },
    quality: {
      type: String,
      enum: ['A', 'B', 'C'],
      default: 'A',
    },
  },
  { timestamps: true }
);

milkRecordSchema.index({ animalId: 1, date: -1 });
milkRecordSchema.index({ date: -1, shift: 1 });
milkRecordSchema.index(
  { animalId: 1, date: 1, shift: 1 },
  { unique: true, name: 'unique_animal_date_shift' }
);

module.exports = mongoose.model('MilkRecord', milkRecordSchema);
