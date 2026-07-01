/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const DEFAULT_ADMIN_LANGUAGE = 'en';
const SUPPORTED_ADMIN_LANGUAGES = ['en', 'ur'];
const ADMIN_LANGUAGE_STORAGE_KEY = 'dairy_admin_language';
const AdminLanguageContext = createContext(null);

const normalizeAdminLanguage = (language) => (
  SUPPORTED_ADMIN_LANGUAGES.includes(language) ? language : DEFAULT_ADMIN_LANGUAGE
);

const getInitialLanguage = () => {
  if (typeof window === 'undefined') return DEFAULT_ADMIN_LANGUAGE;
  return normalizeAdminLanguage(localStorage.getItem(ADMIN_LANGUAGE_STORAGE_KEY) || DEFAULT_ADMIN_LANGUAGE);
};

export const AdminLanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(getInitialLanguage);
  const [adminTools, setAdminTools] = useState(null);

  const setLanguage = useCallback((nextLanguage) => {
    const normalized = normalizeAdminLanguage(nextLanguage);
    localStorage.setItem(ADMIN_LANGUAGE_STORAGE_KEY, normalized);
    setLanguageState(normalized);
  }, []);

  useEffect(() => {
    localStorage.setItem(ADMIN_LANGUAGE_STORAGE_KEY, language);
  }, [language]);

  useEffect(() => {
    if (language !== 'ur' || adminTools) return undefined;

    let active = true;
    import('./adminTranslations.js').then((module) => {
      if (active) setAdminTools(module);
    });

    return () => {
      active = false;
    };
  }, [adminTools, language]);

  useEffect(() => {
    const isUrdu = language === 'ur';
    document.documentElement.lang = language;
    document.documentElement.dir = 'ltr';
    document.body.dir = 'ltr';
    document.body.classList.toggle('font-urdu', isUrdu);
    document.documentElement.dataset.adminLanguage = language;
    document.title = isUrdu && adminTools
      ? adminTools.translateAdminText('Admin Panel', 'ur')
      : 'Admin Panel';

    let fontLink = document.getElementById('admin-urdu-interface-font');
    if (isUrdu && !fontLink) {
      fontLink = document.createElement('link');
      fontLink.id = 'admin-urdu-interface-font';
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(fontLink);
    }
  }, [adminTools, language]);

  const value = useMemo(() => ({
    language,
    isUrdu: language === 'ur',
    languageReady: language !== 'ur' || Boolean(adminTools),
    direction: 'ltr',
    setLanguage,
    toggleLanguage: () => setLanguage(language === 'ur' ? 'en' : 'ur'),
    t: (text) => (
      language === 'ur' && adminTools
        ? adminTools.translateAdminText(text, 'ur')
        : text
    ),
    tStatus: (status) => (
      language === 'ur' && adminTools
        ? adminTools.translateAdminStatus(status, 'ur')
        : status
    ),
  }), [adminTools, language, setLanguage]);

  return (
    <AdminLanguageContext.Provider value={value}>
      {children}
    </AdminLanguageContext.Provider>
  );
};

export const useAdminLanguage = () => {
  const context = useContext(AdminLanguageContext);
  if (!context) throw new Error('useAdminLanguage must be used inside AdminLanguageProvider');
  return context;
};

export default AdminLanguageContext;
