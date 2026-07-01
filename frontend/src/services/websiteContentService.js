/**
 * Website content service
 * Public pages read published content. Admin can save drafts or publish.
 */
import api from './api';

const publicPageCache = new Map();
const publicPageRequests = new Map();
const PUBLIC_PAGE_CACHE_MS = 5 * 60 * 1000;

const websiteContentService = {
  getPublicPage: async (page, requestedLanguage) => {
    const language = requestedLanguage || (document.documentElement.lang === 'ur' ? 'ur' : 'en');
    const cacheKey = `${language}:${page}`;
    const cached = publicPageCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < PUBLIC_PAGE_CACHE_MS) {
      return cached.data;
    }

    if (!publicPageRequests.has(cacheKey)) {
      publicPageRequests.set(
        cacheKey,
        api.get(`/website-content/public/${page}`, {
          params: { lang: language },
          skipErrorToast: true,
          skipAuthRedirect: true,
        })
          .then(({ data }) => {
            publicPageCache.set(cacheKey, { data, fetchedAt: Date.now() });
            return data;
          })
          .finally(() => publicPageRequests.delete(cacheKey))
      );
    }

    return publicPageRequests.get(cacheKey);
  },

  getAdminPage: async (page) => {
    const { data } = await api.get(`/website-content/admin/${page}`);
    return data;
  },

  saveDraft: async (page, payload) => {
    const { data } = await api.put(`/website-content/admin/${page}/draft`, payload);
    return data;
  },

  publish: async (page, payload) => {
    const { data } = await api.put(`/website-content/admin/${page}/publish`, payload);
    return data;
  },

  discardDraft: async (page) => {
    const { data } = await api.put(`/website-content/admin/${page}/discard-draft`);
    return data;
  },

  resetDraft: async (page) => {
    const { data } = await api.put(`/website-content/admin/${page}/reset-draft`);
    return data;
  },
};

export default websiteContentService;
