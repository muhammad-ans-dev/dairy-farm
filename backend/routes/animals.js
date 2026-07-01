const express = require('express');
const router = express.Router();
const {
  getAnimals,
  getMilkEligibleAnimals,
  getAnimalById,
  createAnimal,
  updateAnimal,
  deleteAnimal,
  getMilkRecords,
  addMilkRecord,
  getAnimalProfile,
} = require('../controllers/animalController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

/**
 * Animal Routes — Owner & Manager
 */
router.use(protect);
router.use(authorize('owner', 'manager'));

// Milk records routes (must come BEFORE /:id to avoid conflict)
router.get('/milk-eligible', getMilkEligibleAnimals);
router.route('/milk-records').get(getMilkRecords).post(addMilkRecord);

// Animal profile route (must come BEFORE /:id to avoid conflict)
router.route('/:id/profile').get(getAnimalProfile);

// Animal CRUD
router.route('/').get(getAnimals).post(createAnimal);
router.route('/:id').get(getAnimalById).put(updateAnimal).delete(deleteAnimal);

module.exports = router;
