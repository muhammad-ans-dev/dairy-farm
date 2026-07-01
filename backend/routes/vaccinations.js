const express = require('express');
const router = express.Router();
const {
  createVaccination,
  getAllVaccinations,
  getVaccinationById,
  updateVaccination,
  deleteVaccination,
} = require('../controllers/vaccinationController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Vaccination Routes
 * Owner  → full CRUD
 * Manager → create, update, view
 * Customer → no access
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

router.route('/').get(getAllVaccinations).post(createVaccination);
router.route('/:id').get(getVaccinationById).put(updateVaccination).delete(authorize('owner'), deleteVaccination);

module.exports = router;
