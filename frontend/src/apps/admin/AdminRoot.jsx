import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { useAdminLanguage } from '../../i18n/admin/AdminLanguageContext';
import AdminTranslationBoundary from '../../i18n/admin/AdminTranslationBoundary';
import AdminApp from './AdminApp';

const AdminRoot = () => {
  const { isUrdu } = useAdminLanguage();

  return (
    <>
      <AdminTranslationBoundary>
        <AdminApp />
      </AdminTranslationBoundary>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={isUrdu}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        toastClassName={isUrdu ? 'toast-rtl' : undefined}
        toastStyle={{ borderRadius: '12px', fontSize: '14px' }}
      />
    </>
  );
};

export default AdminRoot;
