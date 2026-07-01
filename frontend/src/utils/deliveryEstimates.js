/**
 * Delivery Estimates — Smart delivery time calculator based on product type, category, and order size
 */

const DELIVERY_CONFIG = {
  milk: {
    label: 'Within 2 hours',
    icon: '⚡',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    badgeGradient: 'from-emerald-500 to-green-600',
    description: 'Fresh milk delivered at your doorstep within 2 hours of ordering',
    priority: 'express',
  },
  ghee: {
    label: '1-2 Business Days',
    icon: '📦',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    badgeGradient: 'from-blue-500 to-indigo-600',
    description: 'Carefully packed and shipped within 1-2 business days',
    priority: 'standard',
  },
  cheese: {
    label: 'Same Day Delivery',
    icon: '🚚',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    badgeGradient: 'from-amber-500 to-orange-600',
    description: 'Order before 2 PM for same-day delivery',
    priority: 'sameday',
  },
  butter: {
    label: 'Same Day Delivery',
    icon: '🚚',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    badgeGradient: 'from-amber-500 to-orange-600',
    description: 'Fresh butter delivered the same day',
    priority: 'sameday',
  },
  yogurt: {
    label: 'Within 3 hours',
    icon: '⚡',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    badgeGradient: 'from-emerald-500 to-teal-600',
    description: 'Fresh yogurt delivered within 3 hours',
    priority: 'express',
  },
  cream: {
    label: 'Same Day Delivery',
    icon: '🚚',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    badgeGradient: 'from-amber-500 to-orange-600',
    description: 'Fresh cream delivered the same day',
    priority: 'sameday',
  },
  default: {
    label: '1-3 Business Days',
    icon: '📦',
    color: 'text-surface-600',
    bgColor: 'bg-surface-50',
    borderColor: 'border-surface-200',
    badgeGradient: 'from-surface-500 to-surface-600',
    description: 'Standard delivery within 1-3 business days',
    priority: 'standard',
  },
};

/**
 * Get delivery estimate for a single product
 */
export const getDeliveryEstimate = (product) => {
  if (!product) return DELIVERY_CONFIG.default;
  const cat = product.category?.toLowerCase() || '';
  const name = product.name?.toLowerCase() || '';

  let baseConfig = DELIVERY_CONFIG.default;

  // Match by category first, then name
  if (cat === 'milk' || name.includes('milk')) baseConfig = DELIVERY_CONFIG.milk;
  else if (cat === 'ghee' || name.includes('ghee')) baseConfig = DELIVERY_CONFIG.ghee;
  else if (cat === 'cheese' || name.includes('cheese') || name.includes('paneer')) baseConfig = DELIVERY_CONFIG.cheese;
  else if (cat === 'butter' || name.includes('butter')) baseConfig = DELIVERY_CONFIG.butter;
  else if (cat === 'yogurt' || name.includes('yogurt') || name.includes('dahi')) baseConfig = DELIVERY_CONFIG.yogurt;
  else if (cat === 'cream' || name.includes('cream')) baseConfig = DELIVERY_CONFIG.cream;

  // If the admin manually set a deliveryTime in the DB, override the default label and styling
  if (product.deliveryTime && product.deliveryTime !== 'Default') {
    const isSameDay = product.deliveryTime.toLowerCase().includes('same day') || product.deliveryTime.toLowerCase().includes('hours');
    
    return {
      ...baseConfig,
      label: product.deliveryTime,
      icon: isSameDay ? '🚚' : '📦',
      bgColor: isSameDay ? 'bg-amber-50' : 'bg-blue-50',
      color: isSameDay ? 'text-amber-700' : 'text-blue-700',
      borderColor: isSameDay ? 'border-amber-200' : 'border-blue-200',
      priority: isSameDay ? 'sameday' : 'standard',
      description: `Estimated delivery: ${product.deliveryTime}`
    };
  }

  return baseConfig;
};

/**
 * Get delivery estimate for an entire order (based on slowest item + order size)
 */
export const getOrderDeliveryEstimate = (items = []) => {
  if (items.length === 0) return DELIVERY_CONFIG.default;

  const totalQty = items.reduce((sum, item) => sum + (item.qty || item.quantity || 1), 0);

  // Large order override
  if (totalQty > 10) {
    return {
      label: '2-3 Business Days',
      icon: '📦',
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
      badgeGradient: 'from-indigo-500 to-purple-600',
      description: 'Large orders require extra preparation and are delivered within 2-3 business days',
      priority: 'bulk',
    };
  }

  // Find the slowest delivery among items
  const priorityOrder = ['express', 'sameday', 'standard', 'bulk'];
  let slowest = DELIVERY_CONFIG.milk; // fastest

  items.forEach((item) => {
    const estimate = getDeliveryEstimate(item.product || item);
    if (priorityOrder.indexOf(estimate.priority) > priorityOrder.indexOf(slowest.priority)) {
      slowest = estimate;
    }
  });

  return slowest;
};

/**
 * Delivery policies for the Help Center
 */
export const DELIVERY_POLICIES = [
  {
    title: 'Express Delivery (Within 2-3 hours)',
    products: 'Fresh Milk, Yogurt',
    details: 'Our fresh dairy products are delivered within 2-3 hours of ordering. Available for orders placed before 6 PM.',
    icon: '⚡',
  },
  {
    title: 'Same Day Delivery',
    products: 'Cottage Cheese, Butter, Cream',
    details: 'Order before 2 PM and receive your products the same day. Orders placed after 2 PM will be delivered the next morning.',
    icon: '🚚',
  },
  {
    title: 'Standard Delivery (1-2 Business Days)',
    products: 'Pure Ghee, Large Orders',
    details: 'Ghee and bulk orders require careful packaging and quality checks. Delivered within 1-2 business days.',
    icon: '📦',
  },
  {
    title: 'Bulk Orders (2-3 Business Days)',
    products: 'Orders with 10+ items',
    details: 'Large orders are processed with extra care. You\'ll receive a tracking update once your order is dispatched.',
    icon: '🏭',
  },
];

export default DELIVERY_CONFIG;
