import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from '../../context/AuthContext';
import { CartProvider } from '../../context/CartContext';
import { FavoritesProvider } from '../../context/FavoritesContext';
import { LanguageProvider, useLanguage } from '../../i18n/LanguageContext';
import TranslationBoundary from '../../i18n/TranslationBoundary';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StorefrontApp from './StorefrontApp';

// eslint-disable-next-line react-refresh/only-export-components
const StorefrontProviders = () => {
  const { isUrdu, languageReady } = useLanguage();

  if (!languageReady) return <LoadingSpinner fullPage />;

  return (
    <TranslationBoundary>
      <AuthProvider>
        <FavoritesProvider>
          <CartProvider>
            <StorefrontApp />
            <ToastContainer
              position={isUrdu ? 'top-left' : 'top-right'}
              autoClose={3000}
              hideProgressBar={false}
              newestOnTop
              closeOnClick
              rtl={isUrdu}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="light"
              toastStyle={{ borderRadius: '12px', fontSize: '14px' }}
            />
          </CartProvider>
        </FavoritesProvider>
      </AuthProvider>
    </TranslationBoundary>
  );
};

export const renderApp = () => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <LanguageProvider>
          <StorefrontProviders />
        </LanguageProvider>
      </BrowserRouter>
    </StrictMode>
  );
};
