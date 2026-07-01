const Breed = require('../models/Breed');

/**
 * @desc    Create breed
 * @route   POST /api/breeds
 * @access  Owner, Manager
 */
const createBreed = async (req, res, next) => {
  try {
    const breed = await Breed.create(req.body);
    res.status(201).json(breed);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all breeds
 * @route   GET /api/breeds
 * @access  Owner, Manager, Customer
 */
const getAllBreeds = async (req, res, next) => {
  try {
    const breeds = await Breed.find().sort({ name: 1 });
    res.json(breeds);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single breed
 * @route   GET /api/breeds/:id
 * @access  Owner, Manager, Customer
 */
const getBreedById = async (req, res, next) => {
  try {
    const breed = await Breed.findById(req.params.id);
    if (!breed) {
      return res.status(404).json({ message: 'Breed not found' });
    }
    res.json(breed);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update breed
 * @route   PUT /api/breeds/:id
 * @access  Owner, Manager
 */
const updateBreed = async (req, res, next) => {
  try {
    const breed = await Breed.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!breed) {
      return res.status(404).json({ message: 'Breed not found' });
    }
    res.json(breed);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete breed
 * @route   DELETE /api/breeds/:id
 * @access  Owner
 */
const deleteBreed = async (req, res, next) => {
  try {
    const breed = await Breed.findById(req.params.id);
    if (!breed) {
      return res.status(404).json({ message: 'Breed not found' });
    }
    await breed.deleteOne();
    res.json({ message: 'Breed deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createBreed, getAllBreeds, getBreedById, updateBreed, deleteBreed };
