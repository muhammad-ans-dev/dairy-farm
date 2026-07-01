const cache = new Map();

const normalizeTtl = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const getAuthScope = (req) => {
  if (!req.user) return 'public';

  const branchId = req.user.branch?._id || req.user.branch || 'all';
  return `${req.user._id || req.user.id || 'user'}:${req.user.role || 'user'}:${branchId}`;
};

const pruneExpiredEntries = () => {
  const now = Date.now();
  cache.forEach((entry, key) => {
    if (entry.expiresAt <= now) cache.delete(key);
  });
};

const cacheResponse = ({
  ttlSeconds = 30,
  visibility = 'private',
  staleWhileRevalidateSeconds = 0,
} = {}) => {
  const ttl = normalizeTtl(ttlSeconds, 30);
  const staleTtl = Math.max(0, Number.parseInt(staleWhileRevalidateSeconds, 10) || 0);

  return (req, res, next) => {
    if (req.method !== 'GET') return next();

    pruneExpiredEntries();

    const key = `${getAuthScope(req)}:${req.originalUrl}`;
    const cached = cache.get(key);

    if (cached && cached.expiresAt > Date.now()) {
      res.status(cached.statusCode);
      res.set('X-Response-Cache', 'HIT');
      res.set(
        'Cache-Control',
        visibility === 'public'
          ? `public, max-age=${ttl}, stale-while-revalidate=${staleTtl}`
          : 'private, no-store'
      );
      return res.type('application/json').send(cached.body);
    }

    const originalJson = res.json.bind(res);
    res.json = (payload) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(key, {
          statusCode: res.statusCode,
          body: JSON.stringify(payload),
          expiresAt: Date.now() + ttl * 1000,
        });
      }

      res.set('X-Response-Cache', 'MISS');
      res.set(
        'Cache-Control',
        visibility === 'public'
          ? `public, max-age=${ttl}, stale-while-revalidate=${staleTtl}`
          : 'private, no-store'
      );
      return originalJson(payload);
    };

    return next();
  };
};

const clearResponseCache = (pathPrefix = '') => {
  cache.forEach((_, key) => {
    const urlStart = key.indexOf(':/api/');
    const cachedUrl = urlStart >= 0 ? key.slice(urlStart + 1) : key;
    if (!pathPrefix || cachedUrl.startsWith(pathPrefix)) {
      cache.delete(key);
    }
  });
};

module.exports = {
  cacheResponse,
  clearResponseCache,
};
