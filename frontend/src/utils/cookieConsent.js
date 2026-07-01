export const COOKIE_CONSENT_KEY = 'dairy_cookie_preferences';
export const COOKIE_CONSENT_EVENT = 'dairy-cookie-consent-change';

const defaultPreferences = {
  version: 1,
  essential: true,
  functional: false,
  analytics: false,
  marketing: false,
  updatedAt: null,
};

export const getDefaultCookiePreferences = () => ({ ...defaultPreferences });

export const getCookiePreferences = () => {
  try {
    const stored = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!stored) return getDefaultCookiePreferences();
    const parsed = JSON.parse(stored);
    return {
      ...defaultPreferences,
      ...parsed,
      essential: true,
    };
  } catch {
    return getDefaultCookiePreferences();
  }
};

export const hasSavedCookiePreferences = () => {
  try {
    return Boolean(localStorage.getItem(COOKIE_CONSENT_KEY));
  } catch {
    return false;
  }
};

export const saveCookiePreferences = (preferences = {}) => {
  const next = {
    ...defaultPreferences,
    ...preferences,
    essential: true,
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: next }));
  return next;
};

export const hasCookieCategoryConsent = (category) => {
  if (category === 'essential') return true;
  if (!hasSavedCookiePreferences()) return false;
  return Boolean(getCookiePreferences()[category]);
};
