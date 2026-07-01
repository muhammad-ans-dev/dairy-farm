export const DEFAULT_LANGUAGE = 'en';
export const SUPPORTED_LANGUAGES = ['en', 'ur'];

export const normalizeLanguage = (language) => (
  SUPPORTED_LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE
);

export const stripLanguagePrefix = (pathname = '/') => {
  const stripped = pathname.replace(/^\/ur(?=\/|$)/, '');
  return stripped || '/';
};

export const getPathLanguage = (pathname = '/') => (
  pathname === '/ur' || pathname.startsWith('/ur/') ? 'ur' : 'en'
);

export const localizePath = (path = '/', language = DEFAULT_LANGUAGE) => {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const cleanPath = stripLanguagePrefix(path);
  return language === 'ur' ? `/ur${cleanPath === '/' ? '' : cleanPath}` : cleanPath;
};

export const getLocalizedOrderItemName = (item, language = DEFAULT_LANGUAGE) => (
  language === 'ur' && item?.productUrdu
    ? item.productUrdu
    : (item?.product || item?.name || 'Product')
);
