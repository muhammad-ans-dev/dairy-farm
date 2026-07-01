import { useEffect } from 'react';
import { useAdminLanguage } from './AdminLanguageContext';

const TRANSLATABLE_ATTRIBUTES = ['placeholder', 'aria-label', 'title', 'alt'];
const ignoredTags = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA']);

const isIgnored = (element) => (
  element?.closest?.('[data-i18n-ignore="true"], [data-admin-i18n-ignore="true"]')
);

const isDynamicTableValue = (element) => {
  const tableCell = element?.closest?.('tbody td');
  if (!tableCell) return false;
  return !element.closest('button, a, [role="button"], .admin-translatable');
};

const AdminTranslationBoundary = ({ children }) => {
  const { language, languageReady, t } = useAdminLanguage();

  useEffect(() => {
    const translatedTextNodes = new Map();
    const translatedAttributes = new Map();
    let frame = null;

    const translateNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parent = node.parentElement;
        if (
          !parent ||
          ignoredTags.has(parent.tagName) ||
          isIgnored(parent) ||
          isDynamicTableValue(parent)
        ) return;

        const translated = t(node.nodeValue);
        if (translated !== node.nodeValue) {
          translatedTextNodes.set(node, node.nodeValue);
          node.nodeValue = translated;
        }
        return;
      }

      if (node.nodeType !== Node.ELEMENT_NODE || isIgnored(node)) return;

      for (const attribute of TRANSLATABLE_ATTRIBUTES) {
        if (!node.hasAttribute(attribute)) continue;
        const current = node.getAttribute(attribute);
        const translated = t(current);
        if (translated !== current) {
          if (!translatedAttributes.has(node)) translatedAttributes.set(node, {});
          const originals = translatedAttributes.get(node);
          originals[attribute] = current;
          node.setAttribute(attribute, translated);
        }
      }

      node.childNodes.forEach(translateNode);
    };

    const translatePage = () => {
      frame = null;
      if (language === 'ur' && languageReady) translateNode(document.body);
    };

    const observer = new MutationObserver(() => {
      if (language !== 'ur' || !languageReady || frame) return;
      frame = window.requestAnimationFrame(translatePage);
    });

    if (language === 'ur' && languageReady) {
      translatePage();
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: TRANSLATABLE_ATTRIBUTES,
      });
    }

    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      translatedTextNodes.forEach((original, node) => {
        if (node.isConnected) node.nodeValue = original;
      });
      translatedAttributes.forEach((originals, node) => {
        if (!node.isConnected) return;
        Object.entries(originals).forEach(([attribute, original]) => node.setAttribute(attribute, original));
      });
    };
  }, [language, languageReady, t]);

  return children;
};

export default AdminTranslationBoundary;
