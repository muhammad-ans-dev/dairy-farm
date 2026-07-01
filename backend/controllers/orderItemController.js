const OrderItem = require('../models/OrderItem');

/**
 * @desc    Create order item
 * @route   POST /api/order-items
 * @access  Owner, Customer
 */
const createOrderItem = async (req, res, next) => {
  try {
    const orderItem = await OrderItem.create(req.body);
    res.status(201).json(orderItem);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all order items
 * @route   GET /api/order-items
 * @access  Owner, Manager
 */
const getAllOrderItems = async (req, res, next) => {
  try {
    const items = await OrderItem.find()
      .populate('order', 'customer total status date')
      .populate('product', 'name category price unit')
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single order item
 * @route   GET /api/order-items/:id
 * @access  Owner, Manager
 */
const getOrderItemById = async (req, res, next) => {
  try {
    const item = await OrderItem.findById(req.params.id)
      .populate('order', 'customer total status date')
      .populate('product', 'name category price unit');
    if (!item) {
      return res.status(404).json({ message: 'Order item not found' });
    }
    res.json(item);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order item
 * @route   PUT /api/order-items/:id
 * @access  Owner
 */
const updateOrderItem = async (req, res, next) => {
  try {
    const item = await OrderItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!item) {
      return res.status(404).json({ message: 'Order item not found' });
    }
    res.json(item);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete order item
 * @route   DELETE /api/order-items/:id
 * @access  Owner
 */
const deleteOrderItem = async (req, res, next) => {
  try {
    const item = await OrderItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Order item not found' });
    }
    await item.deleteOne();
    res.json({ message: 'Order item deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrderItem, getAllOrderItems, getOrderItemById, updateOrderItem, deleteOrderItem };
