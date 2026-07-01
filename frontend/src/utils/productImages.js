/**
 * Product Images — Shared image mapping and resolver for dairy products
 */

import { assetImages, getOptimizedAssetPath } from './assetImages';

export const PRODUCT_IMAGES = {
  milk: assetImages.milk,
  ghee: assetImages.ghee,
  cheese: assetImages.cheese,
  butter: assetImages.butter,
};

/**
 * Resolve product image URL by checking product.image, name keywords, then category
 */
export const getProductImage = (product) => {
  if (!product) return null;
  if (product.image) return getOptimizedAssetPath(product.image);

  const name = product.name?.toLowerCase() || '';
  const cat = product.category?.toLowerCase() || '';

  if (name.includes('milk')) return PRODUCT_IMAGES.milk;
  if (name.includes('ghee')) return PRODUCT_IMAGES.ghee;
  if (name.includes('cheese') || name.includes('cottage')) return PRODUCT_IMAGES.cheese;
  if (name.includes('butter')) return PRODUCT_IMAGES.butter;

  if (cat === 'milk') return PRODUCT_IMAGES.milk;
  if (cat === 'ghee') return PRODUCT_IMAGES.ghee;
  if (cat === 'cheese') return PRODUCT_IMAGES.cheese;
  if (cat === 'butter') return PRODUCT_IMAGES.butter;

  return null;
};

/**
 * Get emoji fallback for a product category
 */
export const getCategoryEmoji = (category) => {
  const map = {
    milk: '🥛',
    ghee: '🫕',
    cheese: '🧀',
    butter: '🧈',
    yogurt: '🥣',
    cream: '🍦',
  };
  return map[category?.toLowerCase()] || '📦';
};
