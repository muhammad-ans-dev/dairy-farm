const mongoose = require('mongoose');

/**
 * Breed Model
 * Animal breed reference data (will be linked to Animal model later)
 */
const breedSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Breed name is required'],
      unique: true,
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    origin: {
      type: String,
      trim: true,
    },
    averageMilkProduction: {
      type: Number,
      min: [0, 'Average milk production cannot be negative'],
    },
    description: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Breed', breedSchema);
