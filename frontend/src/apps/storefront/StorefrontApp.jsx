import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import ProtectedRoute from '../../components/ProtectedRoute';
import PublicLayout from '../../components/layout/PublicLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const Home = lazy(() => import('../../pages/public/Home'));
const About = lazy(() => import('../../pages/public/About'));
const Contact = lazy(() => import('../../pages/public/Contact'));
const CookiePolicy = lazy(() => import('../../pages/public/CookiePolicy'));
const PublicProductDetail = lazy(() => import('../../pages/public/PublicProductDetail'));
const PublicCart = lazy(() => import('../../pages/public/PublicCart'));
const Favorites = lazy(() => import('../../pages/public/Favorites'));
const PublicHelp = lazy(() => import('../../pages/public/PublicHelp'));
const PublicShop = lazy(() => import('../../pages/public/PublicShop'));

const Login = lazy(() => import('../../pages/auth/Login'));
const Signup = lazy(() => import('../../pages/auth/Signup'));
const ForgotPassword = lazy(() => import('../../pages/auth/ForgotPassword'));
const VerifyOtp = lazy(() => import('../../pages/auth/VerifyOtp'));
const ResetPassword = lazy(() => import('../../pages/auth/ResetPassword'));
const CustomerChangePassword = lazy(() => import('../../pages/auth/CustomerChangePassword'));

const PlaceOrder = lazy(() => import('../../pages/orders/PlaceOrder'));
const OrderHistory = lazy(() => import('../../pages/orders/OrderHistory'));
const OrderDetail = lazy(() => import('../../pages/orders/OrderDetail'));
const Reviews = lazy(() => import('../../pages/orders/Reviews'));
const CustomerProfile = lazy(() => import('../../pages/profile/CustomerProfile'));
const HelpCenter = lazy(() => import('../../pages/support/HelpCenter'));

const getStorefrontRouteGroup = (prefix = '') => {
  const rootPath = prefix || '/';
  const path = (route) => `${prefix}${route}`;

  return (
    <>
      <Route path={rootPath} element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="cookies" element={<CookiePolicy />} />
        <Route path="shop" element={<PublicShop />} />
        <Route path="shop/cart" element={<PublicCart />} />
        <Route path="shop/:id" element={<PublicProductDetail />} />
        <Route path="help" element={<PublicHelp />} />
        <Route path="support" element={<PublicHelp />} />

        <Route element={<ProtectedRoute />}>
          <Route path="favorites" element={<Favorites />} />
          <Route path="checkout" element={<PlaceOrder />} />
          <Route path="orders/history" element={<OrderHistory />} />
          <Route path="orders/history/:id" element={<OrderDetail />} />
          <Route path="orders/reviews" element={<Reviews />} />
          <Route path="profile" element={<CustomerProfile />} />
          <Route path="change-password" element={<CustomerChangePassword />} />
          <Route path="support/help" element={<HelpCenter />} />
        </Route>
      </Route>

      <Route path={path('/login')} element={<Login />} />
      <Route path={path('/signup')} element={<Signup />} />
      <Route path={path('/forgot-password')} element={<ForgotPassword />} />
      <Route path={path('/verify-otp')} element={<VerifyOtp />} />
      <Route path={path('/reset-password')} element={<ResetPassword />} />
    </>
  );
};

const StorefrontApp = () => (
  <Suspense fallback={<LoadingSpinner fullPage />}>
    <Routes>
      {getStorefrontRouteGroup()}
      {getStorefrontRouteGroup('/ur')}

      <Route path="/admin" element={<Navigate to="/" replace />} />
      <Route path="/admin/*" element={<Navigate to="/" replace />} />
      <Route path="/ur/admin" element={<Navigate to="/ur" replace />} />
      <Route path="/ur/admin/*" element={<Navigate to="/ur" replace />} />
      <Route path="/ur/*" element={<Navigate to="/ur" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);

export default StorefrontApp;
