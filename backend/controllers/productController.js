const Product = require('../models/Product');
const Branch = require('../models/Branch');
const resolveBranchId = require('../utils/resolveBranch');
const { clearResponseCache } = require('../middleware/responseCache');

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const getBranchId = (branch) => branch?._id || branch || null;

const validateActiveBranch = async (branchId) => {
  if (!branchId) return null;

  const branch = await Branch.findOne({ _id: branchId, isActive: true }).select('_id');
  if (!branch) {
    throw createError('Please select an active branch.');
  }

  return branch._id;
};

const buildProductPayload = (body = {}) => {
  const {
    name,
    nameUrdu,
    category,
    price,
    stock,
    unit,
    description,
    descriptionUrdu,
    image,
    isAvailable,
    deliveryTime,
    deliveryTimeUrdu,
  } = body;
  return {
    name,
    nameUrdu,
    category,
    price,
    stock,
    unit,
    description,
    descriptionUrdu,
    image,
    isAvailable,
    deliveryTime,
    deliveryTimeUrdu,
  };
};

/**
 * @desc    Get all products
 * @route   GET /api/products
 * @access  Owner, Manager, Customer, Public
 */
const getProducts = async (req, res, next) => {
  try {
    const query = {};

    if (!req.user || req.user.role === 'customer') {
      query.isAvailable = true;
    }

    if (req.user?.role === 'manager') {
      query.branch = await resolveBranchId(req);
    }

    const products = await Product.find(query)
      .populate('branch', 'name location isActive')
      .sort({ createdAt: -1 });

    const visibleProducts = (!req.user || req.user.role === 'customer')
      ? products.filter((product) => !product.branch || product.branch.isActive)
      : products;

    res.json(visibleProducts);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 * @access  Owner, Manager, Customer
 */
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('branch', 'name location isActive');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.user?.role === 'manager') {
      const managerBranchId = await resolveBranchId(req);
      const productBranchId = getBranchId(product.branch);
      if (!productBranchId || productBranchId.toString() !== managerBranchId.toString()) {
        throw createError('You can only manage products for your assigned branch.', 403);
      }
    }

    if (req.user?.role === 'customer' && (!product.isAvailable || product.branch?.isActive === false)) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create product
 * @route   POST /api/products
 * @access  Owner, Manager
 */
const createProduct = async (req, res, next) => {
  try {
    const productData = buildProductPayload(req.body);

    if (req.user.role === 'manager') {
      productData.branch = await resolveBranchId(req);
    } else if (req.body.branch) {
      productData.branch = await validateActiveBranch(req.body.branch);
    }

    const product = await Product.create(productData);
    clearResponseCache('/api/products/public');
    const populated = await Product.findById(product._id).populate('branch', 'name location isActive');
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update product
 * @route   PUT /api/products/:id
 * @access  Owner, Manager
 */
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updateData = buildProductPayload(req.body);

    if (req.user.role === 'manager') {
      const managerBranchId = await resolveBranchId(req);
      const productBranchId = getBranchId(product.branch);

      if (!productBranchId || productBranchId.toString() !== managerBranchId.toString()) {
        throw createError('You can only manage products for your assigned branch.', 403);
      }

      updateData.branch = managerBranchId;
    } else if (req.body.branch) {
      updateData.branch = await validateActiveBranch(req.body.branch);
    } else {
      updateData.branch = undefined;
    }

    Object.assign(product, updateData);
    await product.save();
    clearResponseCache('/api/products/public');

    const populated = await Product.findById(product._id).populate('branch', 'name location isActive');
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete product
 * @route   DELETE /api/products/:id
 * @access  Owner
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    await product.deleteOne();
    clearResponseCache('/api/products/public');
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
