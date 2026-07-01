const ExpenseCategory = require('../models/ExpenseCategory');

/**
 * @desc    Create expense category
 * @route   POST /api/expense-categories
 * @access  Owner, Manager
 */
const createCategory = async (req, res, next) => {
  try {
    const category = await ExpenseCategory.create(req.body);
    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all expense categories
 * @route   GET /api/expense-categories
 * @access  Owner, Manager
 */
const getAllCategories = async (req, res, next) => {
  try {
    const categories = await ExpenseCategory.find().sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single expense category
 * @route   GET /api/expense-categories/:id
 * @access  Owner, Manager
 */
const getCategoryById = async (req, res, next) => {
  try {
    const category = await ExpenseCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Expense category not found' });
    }
    res.json(category);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update expense category
 * @route   PUT /api/expense-categories/:id
 * @access  Owner, Manager
 */
const updateCategory = async (req, res, next) => {
  try {
    const category = await ExpenseCategory.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) {
      return res.status(404).json({ message: 'Expense category not found' });
    }
    res.json(category);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete expense category
 * @route   DELETE /api/expense-categories/:id
 * @access  Owner
 */
const deleteCategory = async (req, res, next) => {
  try {
    const category = await ExpenseCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Expense category not found' });
    }
    await category.deleteOne();
    res.json({ message: 'Expense category deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createCategory, getAllCategories, getCategoryById, updateCategory, deleteCategory };
