const express = require('express');
const router = express.Router();
const {
  getPublicContent,
  getAdminContent,
  saveWebsiteContent,
  discardDraft,
  resetDraftToDefault,
} = require('../controllers/websiteContentController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const { cacheResponse } = require('../middleware/responseCache');

router.get(
  '/public/:page',
  cacheResponse({ ttlSeconds: 300, visibility: 'public', staleWhileRevalidateSeconds: 600 }),
  getPublicContent
);

router.use(protect, authorize('owner'));

router.get('/admin/:page', getAdminContent);
router.put('/admin/:page/discard-draft', discardDraft);
router.put('/admin/:page/reset-draft', resetDraftToDefault);
router.put('/admin/:page/:action', saveWebsiteContent);

module.exports = router;
