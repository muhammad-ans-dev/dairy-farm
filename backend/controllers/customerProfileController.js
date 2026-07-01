const CustomerProfile = require('../models/CustomerProfile');
const Product = require('../models/Product');

/** Helper: check if user is owner or manager */
const isAdmin = (user) => ['owner', 'manager'].includes(user.role);

const pickDefined = (source, fields) =>
  fields.reduce((payload, field) => {
    if (source[field] !== undefined) {
      payload[field] = source[field];
    }
    return payload;
  }, {});

const getOrCreateCustomerProfile = async (userId) => {
  let profile = await CustomerProfile.findOne({ user: userId });
  if (!profile) {
    profile = await CustomerProfile.create({ user: userId });
  }
  return profile;
};

const populateFavoriteProducts = async (profile) => {
  const populated = await profile.populate({
    path: 'favoriteProducts',
    select: 'name category price unit image description stock isAvailable branch rating numReviews',
    populate: { path: 'branch', select: 'name location isActive' },
  });

  return (populated.favoriteProducts || []).filter(
    (product) => product?.isAvailable && (!product.branch || product.branch.isActive)
  );
};

/**
 * @desc    Create customer profile
 * @route   POST /api/customer-profiles
 * @access  Owner, Customer (own only)
 */
const createProfile = async (req, res, next) => {
  try {
    const { phoneNumber, address, addressLine2, dateOfBirth } = req.body;
    const profileData = {
      user: req.user.role === 'customer' ? req.user.id : (req.body.user || req.user.id),
      phoneNumber,
      address,
      addressLine2,
      dateOfBirth,
    };
    const profile = await CustomerProfile.create(profileData);
    res.status(201).json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all customer profiles
 * @route   GET /api/customer-profiles
 * @access  Owner, Manager only
 */
const getAllProfiles = async (req, res, next) => {
  try {
    if (!isAdmin(req.user)) {
      return res.status(403).json({ message: 'Not authorized to access this resource' });
    }
    const profiles = await CustomerProfile.find()
      .populate('user', 'name email role')
      .populate('linkedOrders', 'customer total status date')
      .populate('linkedFeedback', 'rating comment')
      .sort({ createdAt: -1 });
    res.json(profiles);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get profile by ID
 * @route   GET /api/customer-profiles/:id
 * @access  Owner, Manager, or profile owner
 */
const getProfileById = async (req, res, next) => {
  try {
    const profile = await CustomerProfile.findById(req.params.id)
      .populate('user', 'name email role')
      .populate('linkedOrders', 'customer total status date')
      .populate('linkedFeedback', 'rating comment');
    if (!profile) return res.status(404).json({ message: 'Customer profile not found' });

    // Customers can only view their own profile
    if (req.user.role === 'customer' && profile.user._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this resource' });
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get my profile (current logged-in customer) — auto-creates if none exists
 * @route   GET /api/customer-profiles/me
 * @access  Authenticated
 */
const getMyProfile = async (req, res, next) => {
  try {
    let profile = await CustomerProfile.findOne({ user: req.user._id })
      .populate('user', 'name email role createdAt')
      .populate('linkedOrders', 'customer total status date')
      .populate('linkedFeedback', 'rating comment');

    if (!profile) {
      // Auto-create a blank profile for the user
      profile = await CustomerProfile.create({ user: req.user._id });
      profile = await CustomerProfile.findById(profile._id)
        .populate('user', 'name email role createdAt')
        .populate('linkedOrders', 'customer total status date')
        .populate('linkedFeedback', 'rating comment');
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update my profile (upsert)
 * @route   PUT /api/customer-profiles/me
 * @access  Authenticated
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const updateData = pickDefined(req.body, ['phoneNumber', 'address', 'addressLine2', 'dateOfBirth']);
    const profile = await CustomerProfile.findOneAndUpdate(
      { user: req.user._id },
      updateData,
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'name email role createdAt');

    res.json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current customer's favorite products
 * @route   GET /api/customer-profiles/me/favorites
 * @access  Customer
 */
const getMyFavorites = async (req, res, next) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Favorites are available for customer accounts only.' });
    }

    const profile = await getOrCreateCustomerProfile(req.user._id);
    res.json(await populateFavoriteProducts(profile));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a product to current customer's favorites
 * @route   POST /api/customer-profiles/me/favorites/:productId
 * @access  Customer
 */
const addFavoriteProduct = async (req, res, next) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Favorites are available for customer accounts only.' });
    }

    const product = await Product.findById(req.params.productId).populate('branch', 'isActive');
    if (!product || !product.isAvailable || product.branch?.isActive === false) {
      return res.status(404).json({ message: 'Product is not available.' });
    }

    const profile = await CustomerProfile.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { favoriteProducts: product._id } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.json(await populateFavoriteProducts(profile));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a product from current customer's favorites
 * @route   DELETE /api/customer-profiles/me/favorites/:productId
 * @access  Customer
 */
const removeFavoriteProduct = async (req, res, next) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Favorites are available for customer accounts only.' });
    }

    const profile = await CustomerProfile.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { favoriteProducts: req.params.productId } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.json(await populateFavoriteProducts(profile));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update profile by ID
 * @route   PUT /api/customer-profiles/:id
 * @access  Owner, or profile owner (customer)
 */
const updateProfile = async (req, res, next) => {
  try {
    const profile = await CustomerProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Customer profile not found' });

    // Customers can only update their own profile
    if (req.user.role === 'customer' && profile.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this profile' });
    }

    // Build allowed update fields based on role
    let updateData = pickDefined(req.body, ['phoneNumber', 'address', 'addressLine2', 'dateOfBirth']);

    // Admins can also update ownership/linked fields
    if (isAdmin(req.user)) {
      const { user, linkedOrders, linkedFeedback } = req.body;
      updateData = { ...updateData, user, linkedOrders, linkedFeedback };
    }

    const updated = await CustomerProfile.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete profile
 * @route   DELETE /api/customer-profiles/:id
 * @access  Owner
 */
const deleteProfile = async (req, res, next) => {
  try {
    const profile = await CustomerProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Customer profile not found' });
    await profile.deleteOne();
    res.json({ message: 'Customer profile deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProfile,
  getAllProfiles,
  getProfileById,
  getMyProfile,
  updateMyProfile,
  getMyFavorites,
  addFavoriteProduct,
  removeFavoriteProduct,
  updateProfile,
  deleteProfile,
};
