const express = require('express');
const router = express.Router();
const {
  getVendors,
  getVendorById,
  getVendorProfile,
  createVendor,
  updateVendor,
  deleteVendor,
} = require('../controllers/vendorController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Vendor Routes — Owner & Manager
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.route('/').get(getVendors).post(createVendor);
router.get('/:id/profile', getVendorProfile);
router.route('/:id').get(getVendorById).put(updateVendor).delete(authorize('owner'), deleteVendor);

module.exports = router;
