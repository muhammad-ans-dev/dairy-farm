const WebsiteContent = require('../models/WebsiteContent');
const { getDefaultWebsiteContent } = require('../utils/websiteContentDefaults');
const { getDefaultUrduWebsiteContent } = require('../utils/websiteContentUrduDefaults');
const { mergeLocalizedOperationalContent } = require('../utils/localizedOperationalContent');
const { clearResponseCache } = require('../middleware/responseCache');

const allowedPages = ['home', 'about', 'contact', 'support'];

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const isPlainObject = (value) => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

const sanitizeString = (value) => String(value)
  .replace(/\r\n/g, '\n')
  .replace(/\r/g, '\n')
  .trim()
  .slice(0, 5000);

const sanitizeValue = (value) => {
  if (Array.isArray(value)) return value.slice(0, 20).map(sanitizeValue);
  if (isPlainObject(value)) {
    return Object.entries(value).reduce((acc, [key, childValue]) => {
      if (typeof key !== 'string' || key.length > 80) return acc;
      acc[key] = sanitizeValue(childValue);
      return acc;
    }, {});
  }
  if (typeof value === 'string') return sanitizeString(value);
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value;
  return '';
};

const validateNoUnsafeStrings = (value, path = 'content') => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => validateNoUnsafeStrings(item, `${path}.${index}`));
    return;
  }

  if (isPlainObject(value)) {
    Object.entries(value).forEach(([key, childValue]) => {
      validateNoUnsafeStrings(childValue, `${path}.${key}`);
    });
    return;
  }

  if (typeof value !== 'string') return;

  const normalized = value.toLowerCase();
  if (normalized.includes('<script') || normalized.includes('javascript:') || normalized.includes('onerror=')) {
    throw createError(`Unsafe content is not allowed in ${path}.`);
  }
};

const validateLinks = (value, key = '') => {
  if (Array.isArray(value)) {
    value.forEach((item) => validateLinks(item, key));
    return;
  }

  if (isPlainObject(value)) {
    Object.entries(value).forEach(([childKey, childValue]) => validateLinks(childValue, childKey));
    return;
  }

  if (!value || typeof value !== 'string') return;

  const lowerKey = key.toLowerCase();
  if (lowerKey.includes('image')) {
    const validImage = value.startsWith('/assets/') || value.startsWith('https://');
    if (!validImage) throw createError('Images must use an /assets/ path or an https URL.');
  }

  if (lowerKey === 'mapembedurl' && !value.startsWith('https://www.google.com/maps/embed')) {
    throw createError('Map URL must be a Google Maps embed URL.');
  }
};

const normalizeSeo = (seo = {}, fallbackSeo = {}) => ({
  title: sanitizeString(seo.title || fallbackSeo.title || '').slice(0, 160),
  description: sanitizeString(seo.description || fallbackSeo.description || '').slice(0, 300),
});

const hasObjectContent = (value) => value && Object.keys(value).length > 0;

const isSameContent = (left, right) => JSON.stringify(left || {}) === JSON.stringify(right || {});

const mergeWithDefaults = (defaults, saved) => {
  if (Array.isArray(defaults)) return Array.isArray(saved) && saved.length ? saved : defaults;
  if (!isPlainObject(defaults)) return saved === undefined || saved === null || saved === '' ? defaults : saved;
  const savedObject = isPlainObject(saved) ? saved : {};

  return Object.entries(defaults).reduce((merged, [key, defaultValue]) => {
    merged[key] = mergeWithDefaults(defaultValue, savedObject[key]);
    return merged;
  }, { ...savedObject });
};

const getPageDefaults = (page) => {
  if (!allowedPages.includes(page)) throw createError('Invalid website page.', 404);
  return getDefaultWebsiteContent(page);
};

const buildAdminPayload = (doc, pageDefaults) => {
  const content = hasObjectContent(doc?.content)
    ? mergeWithDefaults(pageDefaults.content, doc.content)
    : pageDefaults.content;
  const seo = doc?.seo?.title || doc?.seo?.description ? doc.seo : pageDefaults.seo;
  const hasPublishedVersion = Boolean(hasObjectContent(doc?.publishedContent));
  const publishedContent = hasPublishedVersion
    ? mergeWithDefaults(pageDefaults.content, doc.publishedContent)
    : pageDefaults.content;
  const publishedSeo = doc?.publishedSeo?.title || doc?.publishedSeo?.description ? doc.publishedSeo : pageDefaults.seo;
  const hasDraftChanges = !isSameContent(content, publishedContent) || !isSameContent(seo, publishedSeo);
  const contentUrdu = hasObjectContent(doc?.contentUrdu) ? doc.contentUrdu : {};
  const publishedContentUrdu = hasObjectContent(doc?.publishedContentUrdu) ? doc.publishedContentUrdu : {};
  const seoUrdu = doc?.seoUrdu || {};
  const publishedSeoUrdu = doc?.publishedSeoUrdu || {};

  return {
    page: doc?.page,
    content,
    seo,
    status: doc?.status || 'draft',
    hasPublishedVersion,
    hasDraftChanges,
    publishedContent,
    publishedSeo,
    contentUrdu,
    seoUrdu,
    publishedContentUrdu,
    publishedSeoUrdu,
    updatedAt: doc?.updatedAt,
    publishedAt: doc?.publishedAt,
    updatedBy: doc?.updatedBy,
    publishedBy: doc?.publishedBy,
  };
};

const getPublicContent = async (req, res, next) => {
  try {
    const pageDefaults = getPageDefaults(req.params.page);
    const urduDefaults = getDefaultUrduWebsiteContent(req.params.page);
    const doc = await WebsiteContent.findOne({ page: req.params.page }).lean();
    const hasPublished = doc?.status === 'published' && hasObjectContent(doc?.publishedContent);
    const wantsUrdu = req.query.lang === 'ur';
    const hasPublishedUrdu = wantsUrdu && hasObjectContent(doc?.publishedContentUrdu);
    const englishPublicContent = hasPublished
      ? mergeWithDefaults(pageDefaults.content, doc.publishedContent)
      : pageDefaults.content;
    const localizedContent = wantsUrdu
      ? mergeWithDefaults(urduDefaults.content, hasPublishedUrdu ? doc.publishedContentUrdu : {})
      : englishPublicContent;
    const publicContent = wantsUrdu
      ? mergeLocalizedOperationalContent(req.params.page, localizedContent, englishPublicContent)
      : localizedContent;
    const publicSeo = wantsUrdu
      ? (hasPublishedUrdu && (doc.publishedSeoUrdu?.title || doc.publishedSeoUrdu?.description)
        ? doc.publishedSeoUrdu
        : urduDefaults.seo)
      : (hasPublished && (doc.publishedSeo?.title || doc.publishedSeo?.description)
        ? doc.publishedSeo
        : pageDefaults.seo);

    res.json({
      page: req.params.page,
      language: wantsUrdu ? 'ur' : 'en',
      content: publicContent,
      seo: publicSeo,
      publishedAt: doc?.publishedAt || null,
    });
  } catch (error) {
    next(error);
  }
};

const getAdminContent = async (req, res, next) => {
  try {
    const pageDefaults = getPageDefaults(req.params.page);
    const doc = await WebsiteContent.findOne({ page: req.params.page })
      .populate('updatedBy', 'name email role')
      .populate('publishedBy', 'name email role');

    res.json(buildAdminPayload(doc || { page: req.params.page }, pageDefaults));
  } catch (error) {
    next(error);
  }
};

const saveWebsiteContent = async (req, res, next) => {
  try {
    const pageDefaults = getPageDefaults(req.params.page);
    const action = req.params.action;
    if (!['draft', 'publish'].includes(action)) throw createError('Invalid content action.', 404);

    const sanitizedContent = sanitizeValue(req.body.content || pageDefaults.content);
    const sanitizedSeo = normalizeSeo(req.body.seo || {}, pageDefaults.seo);

    validateNoUnsafeStrings(sanitizedContent);
    validateLinks(sanitizedContent);

    const update = {
      page: req.params.page,
      content: sanitizedContent,
      seo: sanitizedSeo,
      updatedBy: req.user?._id,
    };

    if (req.body.contentUrdu !== undefined) {
      const sanitizedContentUrdu = sanitizeValue(req.body.contentUrdu);
      validateNoUnsafeStrings(sanitizedContentUrdu, 'contentUrdu');
      validateLinks(sanitizedContentUrdu);
      update.contentUrdu = sanitizedContentUrdu;
      update.seoUrdu = normalizeSeo(req.body.seoUrdu || {});

      if (action === 'publish') {
        update.publishedContentUrdu = sanitizedContentUrdu;
        update.publishedSeoUrdu = update.seoUrdu;
      }
    }

    if (action === 'publish') {
      update.status = 'published';
      update.publishedContent = sanitizedContent;
      update.publishedSeo = sanitizedSeo;
      update.publishedAt = new Date();
      update.publishedBy = req.user?._id;
    }

    const doc = await WebsiteContent.findOneAndUpdate(
      { page: req.params.page },
      { $set: update },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
      .populate('updatedBy', 'name email role')
      .populate('publishedBy', 'name email role');

    if (action === 'publish') {
      clearResponseCache(`/api/website-content/public/${req.params.page}`);
    }

    res.json(buildAdminPayload(doc, pageDefaults));
  } catch (error) {
    next(error);
  }
};

const discardDraft = async (req, res, next) => {
  try {
    const pageDefaults = getPageDefaults(req.params.page);
    const existing = await WebsiteContent.findOne({ page: req.params.page }).lean();
    const hasPublishedVersion = hasObjectContent(existing?.publishedContent);

    const update = {
      page: req.params.page,
      content: hasPublishedVersion ? existing.publishedContent : pageDefaults.content,
      seo: hasPublishedVersion
        ? (existing.publishedSeo?.title || existing.publishedSeo?.description ? existing.publishedSeo : pageDefaults.seo)
        : pageDefaults.seo,
      status: hasPublishedVersion ? 'published' : 'draft',
      updatedBy: req.user?._id,
    };

    const doc = await WebsiteContent.findOneAndUpdate(
      { page: req.params.page },
      { $set: update },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
      .populate('updatedBy', 'name email role')
      .populate('publishedBy', 'name email role');

    res.json(buildAdminPayload(doc, pageDefaults));
  } catch (error) {
    next(error);
  }
};

const resetDraftToDefault = async (req, res, next) => {
  try {
    const pageDefaults = getPageDefaults(req.params.page);
    const update = {
      page: req.params.page,
      content: pageDefaults.content,
      seo: pageDefaults.seo,
      updatedBy: req.user?._id,
    };

    const doc = await WebsiteContent.findOneAndUpdate(
      { page: req.params.page },
      { $set: update },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
      .populate('updatedBy', 'name email role')
      .populate('publishedBy', 'name email role');

    res.json(buildAdminPayload(doc, pageDefaults));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicContent,
  getAdminContent,
  saveWebsiteContent,
  discardDraft,
  resetDraftToDefault,
};
