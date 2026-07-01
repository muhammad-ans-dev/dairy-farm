/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  getPathLanguage,
  localizePath,
  normalizeLanguage,
  stripLanguagePrefix,
} from './translations';

const LANGUAGE_STORAGE_KEY = 'dairy_language';
const LanguageContext = createContext(null);

const routeSeo = {
  '/': {
    en: ['Abdullah Dairy Farm | Pure & Fresh Dairy Products', 'Fresh milk, desi ghee, butter and dairy products delivered across Pakpattan.'],
    ur: ['عبداللہ ڈیری فارم | خالص اور تازہ ڈیری مصنوعات', 'پاکپتن میں تازہ دودھ، دیسی گھی، مکھن اور خالص ڈیری مصنوعات کی ڈیلیوری۔'],
  },
  '/shop': {
    en: ['Shop Fresh Dairy Products | Abdullah Dairy Farm', 'Buy fresh dairy products directly from Abdullah Dairy Farm.'],
    ur: ['تازہ ڈیری مصنوعات خریدیں | عبداللہ ڈیری فارم', 'عبداللہ ڈیری فارم سے خالص اور تازہ ڈیری مصنوعات خریدیں۔'],
  },
  '/about': {
    en: ['About Abdullah Dairy Farm', 'Learn about our farm, quality standards and commitment to fresh dairy.'],
    ur: ['عبداللہ ڈیری فارم کے بارے میں', 'ہمارے فارم، معیار اور تازہ ڈیری سے وابستگی کے بارے میں جانیں۔'],
  },
  '/contact': {
    en: ['Contact Abdullah Dairy Farm', 'Contact our team for dairy orders, delivery and product information.'],
    ur: ['عبداللہ ڈیری فارم سے رابطہ کریں', 'آرڈر، ڈیلیوری اور مصنوعات کی معلومات کے لیے ہماری ٹیم سے رابطہ کریں۔'],
  },
  '/help': {
    en: ['Help & Support | Abdullah Dairy Farm', 'Get help with orders, payments, delivery and product quality.'],
    ur: ['مدد اور معاونت | عبداللہ ڈیری فارم', 'آرڈر، ادائیگی، ڈیلیوری اور مصنوعات کے معیار سے متعلق مدد حاصل کریں۔'],
  },
};

const upsertLink = (rel, hreflang, href) => {
  const selector = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`;
  let link = document.head.querySelector(selector);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    if (hreflang) link.hreflang = hreflang;
    document.head.appendChild(link);
  }
  link.href = href;
};

export const LanguageProvider = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [urduTools, setUrduTools] = useState(null);
  const language = getPathLanguage(location.pathname);

  const setLanguage = useCallback((nextLanguage) => {
    const normalized = normalizeLanguage(nextLanguage);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    const nextPath = localizePath(
      `${stripLanguagePrefix(location.pathname)}${location.search}${location.hash}`,
      normalized
    );

    if (nextPath !== `${location.pathname}${location.search}${location.hash}`) {
      navigate(nextPath);
    }
  }, [location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  }, [language]);

  useEffect(() => {
    if (language !== 'ur' || urduTools) return undefined;

    let active = true;
    import('./urduTranslations.js').then((module) => {
      if (active) setUrduTools(module);
    });

    return () => {
      active = false;
    };
  }, [language, urduTools]);

  useEffect(() => {
    const isUrdu = language === 'ur';
    document.documentElement.lang = language;
    document.documentElement.dir = isUrdu ? 'rtl' : 'ltr';
    document.body.dir = isUrdu ? 'rtl' : 'ltr';
    document.body.classList.toggle('font-urdu', isUrdu);

    const fontId = 'urdu-interface-font';
    let fontLink = document.getElementById(fontId);
    if (isUrdu && !fontLink) {
      fontLink = document.createElement('link');
      fontLink.id = fontId;
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(fontLink);
    }
  }, [language]);

  useEffect(() => {
    const normalizedPath = stripLanguagePrefix(location.pathname);
    const seoPath = normalizedPath.startsWith('/shop/') ? '/shop' : normalizedPath;
    const seo = routeSeo[seoPath] || routeSeo['/'];
    const [title, description] = seo[language] || seo.en;
    document.title = title;

    let meta = document.head.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;

    const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
    const englishPath = stripLanguagePrefix(location.pathname);
    const urduPath = localizePath(englishPath, 'ur');
    upsertLink('canonical', null, `${siteUrl}${language === 'ur' ? urduPath : englishPath}`);
    upsertLink('alternate', 'en', `${siteUrl}${englishPath}`);
    upsertLink('alternate', 'ur', `${siteUrl}${urduPath}`);
    upsertLink('alternate', 'x-default', `${siteUrl}${englishPath}`);
  }, [language, location.pathname]);

  const value = useMemo(() => ({
    language,
    isUrdu: language === 'ur',
    languageReady: language !== 'ur' || Boolean(urduTools),
    direction: language === 'ur' ? 'rtl' : 'ltr',
    setLanguage,
    toggleLanguage: () => setLanguage(language === 'ur' ? 'en' : 'ur'),
    t: (text) => (
      language === 'ur' && urduTools
        ? urduTools.translateText(text, 'ur')
        : text
    ),
    tStatus: (status) => (
      language === 'ur' && urduTools
        ? urduTools.translateStatus(status, 'ur')
        : status
    ),
    localizePath: (path) => localizePath(path, language),
    localizeProduct: (product) => (
      language === 'ur' && urduTools
        ? urduTools.getLocalizedProduct(product, 'ur')
        : product
    ),
  }), [language, setLanguage, urduTools]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
};

export default LanguageContext;
