const Animal = require('../models/Animal');

const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeAnimalTag = (value) => String(value || '').trim().toUpperCase();

const getAnimalTagQuery = (value) => ({
  $regex: `^${escapeRegExp(String(value || '').trim())}$`,
  $options: 'i',
});

const ensureUniqueAnimalTag = async (value, excludeId) => {
  const tag = normalizeAnimalTag(value);
  const query = { tag: getAnimalTagQuery(tag) };
  if (excludeId) query._id = { $ne: excludeId };

  const existing = await Animal.findOne(query).select('_id tag name');
  if (existing) {
    const error = new Error(`Animal tag ${tag} is already used by ${existing.name}.`);
    error.statusCode = 409;
    throw error;
  }

  return tag;
};

const findAnimalByTag = async (value) => {
  const requestedTag = String(value || '').trim();
  if (!requestedTag) return null;

  const exactMatch = await Animal.findOne({ tag: requestedTag });
  if (exactMatch) return exactMatch;

  const matches = await Animal.find({ tag: getAnimalTagQuery(requestedTag) }).limit(2);
  if (matches.length > 1) {
    const error = new Error(
      `More than one animal matches tag ${requestedTag}. Please correct the duplicate animal tags before continuing.`
    );
    error.statusCode = 409;
    throw error;
  }

  return matches[0] || null;
};

module.exports = {
  ensureUniqueAnimalTag,
  findAnimalByTag,
  getAnimalTagQuery,
  normalizeAnimalTag,
};
