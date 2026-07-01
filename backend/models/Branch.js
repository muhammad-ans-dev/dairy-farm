const mongoose = require('mongoose');

/**
 * Branch Model
 * Farm branch/location management
 * Manager ref is optional — can be assigned later
 */
const branchSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Branch name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    location: {
      type: String,
      trim: true,
    },
    contactNumber: {
      type: String,
      trim: true,
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

branchSchema.index({ isActive: 1, name: 1 });
branchSchema.index({ manager: 1 });

module.exports = mongoose.model('Branch', branchSchema);
