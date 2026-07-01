const Feedback = require('../models/Feedback');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { clearResponseCache } = require('../middleware/responseCache');

/** Helper: check if user is owner or manager */
const isAdmin = (user) => ['owner', 'manager'].includes(user.role);

const getProductId = (item) => item?.productId?._id || item?.productId;

const populateFeedback = (query) => query
  .populate('user', 'name email role')
  .populate('branch', 'name location')
  .populate('product', 'name category price image')
  .populate('order', 'total status date');

const findDeliveredPurchase = async ({ userId, orderId, productId }) => {
  if (!orderId || !productId) return null;

  const order = await Order.findOne({
    _id: orderId,
    customerId: userId,
    status: 'delivered',
  }).select('_id customerId status branch date items');

  if (!order) return null;

  const purchasedItem = order.items.find((item) =>
    String(getProductId(item)) === String(productId)
  );

  return purchasedItem ? order : null;
};

/**
 * @desc    Create feedback
 * @route   POST /api/feedback
 * @access  All authenticated users (customer: own user + own order only)
 */
const createFeedback = async (req, res, next) => {
  try {
    const { branch, product, order, rating, comment, isPublic } = req.body;
    const feedbackData = { branch, product, order, rating, comment, isPublic };

    // Customers can only review products from delivered orders they actually placed.
    if (req.user.role === 'customer') {
      if (!product || !order) {
        return res.status(400).json({ message: 'Please select a delivered product from your orders before writing a review.' });
      }

      const deliveredOrder = await findDeliveredPurchase({
        userId: req.user._id,
        orderId: order,
        productId: product,
      });

      if (!deliveredOrder) {
        return res.status(403).json({ message: 'You can review only products from your delivered orders.' });
      }

      const existing = await Feedback.findOne({ user: req.user._id, product });
      if (existing) {
        return res.status(409).json({
          message: 'You have already reviewed this product. Please edit your existing review.',
          reviewId: existing._id,
        });
      }

      feedbackData.user = req.user._id;
      feedbackData.branch = deliveredOrder.branch;
      feedbackData.verifiedPurchase = true;
      feedbackData.isPublic = true;
    } else {
      feedbackData.user = req.body.user || req.user._id;
      feedbackData.verifiedPurchase = Boolean(req.body.verifiedPurchase);
    }

    const created = await Feedback.create(feedbackData);
    clearResponseCache('/api/feedback');
    const feedback = await populateFeedback(Feedback.findById(created._id));
    res.status(201).json(feedback);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You have already reviewed this product. Please edit your existing review.' });
    }
    next(error);
  }
};

/**
 * @desc    Get all feedback
 * @route   GET /api/feedback
 * @access  Owner, Manager (all), Customer (own only)
 */
const getAllFeedback = async (req, res, next) => {
  try {
    const filter = isAdmin(req.user) ? {} : { user: req.user._id };
    const feedback = await populateFeedback(Feedback.find(filter)).sort({ createdAt: -1 });
    res.json(feedback);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get customer products that are eligible for review
 * @route   GET /api/feedback/reviewable-products
 * @access  Customer
 */
const getReviewableProducts = async (req, res, next) => {
  try {
    const deliveredOrders = await Order.find({
      customerId: req.user._id,
      status: 'delivered',
    })
      .select('_id date createdAt items')
      .sort({ date: -1, createdAt: -1 });

    const productOrderMap = new Map();
    deliveredOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const productId = getProductId(item);
        if (!productId) return;

        const key = String(productId);
        if (!productOrderMap.has(key)) {
          productOrderMap.set(key, {
            productId: key,
            order: { _id: order._id, date: order.date || order.createdAt },
            purchasedItem: {
              name: item.product,
              qty: item.qty,
              price: item.price,
            },
          });
        }
      });
    });

    const productIds = Array.from(productOrderMap.keys());
    const [products, existingReviews] = await Promise.all([
      Product.find({ _id: { $in: productIds } }).select('name category price image unit isAvailable'),
      Feedback.find({ user: req.user._id, product: { $in: productIds } }).select('_id product rating comment createdAt updatedAt'),
    ]);

    const productMap = new Map(products.map((product) => [String(product._id), product]));
    const reviewMap = new Map(existingReviews.map((review) => [String(review.product), review]));

    const reviewable = productIds
      .map((productId) => {
        const purchase = productOrderMap.get(productId);
        const product = productMap.get(productId);
        if (!product) return null;

        return {
          ...purchase,
          product,
          existingReview: reviewMap.get(productId) || null,
        };
      })
      .filter(Boolean);

    res.json(reviewable);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get public feedback (for website display)
 * @route   GET /api/feedback/public
 * @access  Public (no auth)
 */
const getPublicFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.find({ rating: { $gte: 3 }, isPublic: true, verifiedPurchase: true })
      .populate('user', 'name')
      .populate('product', 'name category image')
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(feedback);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get feedback for a specific product
 * @route   GET /api/feedback/product/:productId
 * @access  Public
 */
const getFeedbackByProduct = async (req, res, next) => {
  try {
    const feedback = await Feedback.find({
      product: req.params.productId,
      isPublic: true,
      verifiedPurchase: true,
    })
      .populate('user', 'name')
      .sort({ createdAt: -1 });
    res.json(feedback);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single feedback
 * @route   GET /api/feedback/:id
 * @access  Owner, Manager, or feedback owner
 */
const getFeedbackById = async (req, res, next) => {
  try {
    const feedback = await populateFeedback(Feedback.findById(req.params.id));
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    // Customers can only view their own feedback
    if (req.user.role === 'customer' && feedback.user._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this resource' });
    }

    res.json(feedback);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update feedback
 * @route   PUT /api/feedback/:id
 * @access  Owner, Customer (own only)
 */
const updateFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }
    // Customers can only update their own feedback
    if (req.user.role === 'customer' && feedback.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this review' });
    }

    // Build allowed update fields based on role
    let updateData;
    if (req.user.role === 'customer') {
      // Customers can only change rating and comment
      const { rating, comment } = req.body;
      updateData = { rating, comment };
    } else {
      // Admins moderate visibility only; customer wording stays customer-owned.
      const { isPublic } = req.body;
      updateData = { isPublic };
    }

    const updated = await Feedback.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    clearResponseCache('/api/feedback');
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete feedback
 * @route   DELETE /api/feedback/:id
 * @access  Owner, Customer (own only)
 */
const deleteFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }
    // Customers can only delete their own feedback
    if (req.user.role === 'customer' && feedback.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this review' });
    }
    await feedback.deleteOne();
    clearResponseCache('/api/feedback');
    res.json({ message: 'Feedback deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFeedback,
  getAllFeedback,
  getReviewableProducts,
  getPublicFeedback,
  getFeedbackByProduct,
  getFeedbackById,
  updateFeedback,
  deleteFeedback,
};
