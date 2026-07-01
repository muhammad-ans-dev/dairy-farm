const optimizedAssetMap = {
  '/assets/logo.jpg': '/assets/logo-optimized.jpg',
  '/assets/farm1.jpg': '/assets/farm1-optimized.jpg',
  '/assets/farm2.jpg': '/assets/farm2-optimized.jpg',
  '/assets/WhatsApp Image 2026-04-08 at 2.20.15 AM.jpeg': '/assets/feeding-time-optimized.jpg',
  '/assets/WhatsApp Image 2026-04-08 at 2.20.37 AM.jpeg': '/assets/livestock-care-optimized.jpg',
  '/assets/ghee.jpeg': '/assets/ghee-optimized.jpg',
  '/assets/desi butter.jpg.jpeg': '/assets/desi-butter-optimized.jpg',
};

export const assetImages = {
  logo: optimizedAssetMap['/assets/logo.jpg'],
  farm1: optimizedAssetMap['/assets/farm1.jpg'],
  farm2: optimizedAssetMap['/assets/farm2.jpg'],
  feedingTime: optimizedAssetMap['/assets/WhatsApp Image 2026-04-08 at 2.20.15 AM.jpeg'],
  livestockCare: optimizedAssetMap['/assets/WhatsApp Image 2026-04-08 at 2.20.37 AM.jpeg'],
  carousel1: '/assets/carousel-1.jpg',
  carousel2: '/assets/carousel-2.jpg',
  milk: '/assets/milk.jpg.jpeg',
  ghee: optimizedAssetMap['/assets/ghee.jpeg'],
  butter: optimizedAssetMap['/assets/desi butter.jpg.jpeg'],
  cheese: '/assets/cottage cheese.jpeg',
};

export const getOptimizedAssetPath = (path) => optimizedAssetMap[path] || path;
