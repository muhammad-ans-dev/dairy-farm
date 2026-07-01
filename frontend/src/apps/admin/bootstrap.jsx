import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { AuthProvider } from '../../context/AuthContext';
import { CartProvider } from '../../context/CartContext';
import { AdminLanguageProvider } from '../../i18n/admin/AdminLanguageContext';
import AdminRoot from './AdminRoot';

export const renderApp = () => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <AdminLanguageProvider>
              <AdminRoot />
            </AdminLanguageProvider>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>
  );
};
