const express = require('express');
const router = express.Router();
const { createCategory, getAllCategories, getCategoryById, updateCategory, deleteCategory } = require('../controllers/productCategoryController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');

router.use(protect);

router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.post('/', authorize('owner'), createCategory);
router.put('/:id', authorize('owner'), updateCategory);
router.delete('/:id', authorize('owner'), deleteCategory);

module.exports = router;
