/**
 * CustomerProfile — Premium customer profile with editable name/email,
 * stats, recent orders, and clean professional design
 */
import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import orderService from '../../services/orderService';
import feedbackService from '../../services/feedbackService';
import customerProfileService from '../../services/customerProfileService';
import authService from '../../services/authService';
import { formatCurrency } from '../../utils/helpers';
import { useLanguage } from '../../i18n/LanguageContext';

const CustomerProfile = () => {
  const { user, updateAuthUser } = useAuth();
  const { language, localizePath, t, tStatus } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [stats, setStats] = useState({ orders: 0, reviews: 0, totalSpent: 0, delivered: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [profileForm, setProfileForm] = useState({
    phoneNumber: '',
    address: '',
    addressLine2: '',
    dateOfBirth: '',
  });
  const [accountForm, setAccountForm] = useState({
    name: '',
    email: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [orders, reviews] = await Promise.all([
          orderService.getMyOrders().catch(() => []),
          feedbackService.getAll().catch(() => []),
        ]);
        const myReviews = reviews.filter(r => r.user?._id === user?._id || r.user === user?._id);
        const totalSpent = orders.reduce((sum, o) => sum + (o.total || 0), 0);
        const delivered = orders.filter(o => o.status === 'delivered').length;
        setStats({ orders: orders.length, reviews: myReviews.length, totalSpent, delivered });
        setRecentOrders(orders.slice(0, 5));

        // Set account form from user
        setAccountForm({ name: user?.name || '', email: user?.email || '' });

        // Fetch profile via /me endpoint
        try {
          const profile = await customerProfileService.getMyProfile();
          if (profile) {
            setProfileForm({
              phoneNumber: profile.phoneNumber || '',
              address: profile.address || '',
              addressLine2: profile.addressLine2 || '',
              dateOfBirth: profile.dateOfBirth ? new Date(profile.dateOfBirth).toISOString().split('T')[0] : '',
            });
          }
        } catch { /* profile will be auto-created on save */ }
      } catch (err) {
        console.error('Profile fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      // Save profile details (phone, address, DOB)
      await customerProfileService.update(profileForm);

      // Save name/email if changed
      if (accountForm.name !== user?.name || accountForm.email !== user?.email) {
        const res = await authService.updateMyProfile({
          name: accountForm.name,
          email: accountForm.email,
        });
        // Update auth context with new user data
        if (res?.user) {
          updateAuthUser(res.user);
        }
      }

      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-amber-50 text-amber-700 border-amber-200',
      confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
      processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      shipped: 'bg-purple-50 text-purple-700 border-purple-200',
      delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      cancelled: 'bg-red-50 text-red-700 border-red-200',
    };
    return colors[status] || 'bg-surface-50 text-surface-600 border-surface-200';
  };

  const getStatusIcon = (status) => {
    const icons = { pending: '⏳', confirmed: '✅', processing: '⚙️', shipped: '🚚', delivered: '📦', cancelled: '❌' };
    return icons[status] || '📋';
  };

  // Loyalty tier based on total spent
  const getLoyaltyTier = () => {
    if (stats.totalSpent >= 100000) return { name: 'Platinum', color: 'from-gray-300 to-gray-500', icon: '💎', textColor: 'text-gray-700' };
    if (stats.totalSpent >= 50000) return { name: 'Gold', color: 'from-amber-300 to-amber-500', icon: '🏆', textColor: 'text-amber-700' };
    if (stats.totalSpent >= 20000) return { name: 'Silver', color: 'from-slate-300 to-slate-400', icon: '🥈', textColor: 'text-slate-600' };
    return { name: 'Bronze', color: 'from-orange-300 to-orange-500', icon: '🥉', textColor: 'text-orange-700' };
  };

  if (loading) return <LoadingSpinner fullPage />;

  const loyalty = getLoyaltyTier();
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'N/A';

  const inputCls = 'w-full px-4 py-3 rounded-xl border border-surface-300 bg-white text-surface-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all';

  return (
    <div className="max-w-4xl mx-auto pt-28 pb-12 px-4 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">

      {/* ── Hero Header Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-emerald-700 rounded-2xl p-6 sm:p-8 text-white shadow-xl"
      >
        {/* Decorative circles */}
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-white/5 rounded-full" />
        <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-white/5 rounded-full" />

        <div className="relative flex flex-col sm:flex-row items-center sm:items-start gap-5">
          {/* Avatar */}
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-4xl font-bold shadow-lg border border-white/20">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            {/* Loyalty badge */}
            <div className={`absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-gradient-to-r ${loyalty.color} text-white text-[10px] font-bold shadow-md`}>
              {loyalty.icon} {t(loyalty.name)}
            </div>
          </div>

          {/* Info */}
          <div className="text-center sm:text-left flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold">{user?.name}</h1>
            <p className="text-white/70 text-sm mt-1">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3 justify-center sm:justify-start">
              <span className="px-3 py-1 bg-white/15 backdrop-blur-sm rounded-full text-xs font-medium border border-white/20">
                {t('Customer')}
              </span>
              <span className="px-3 py-1 bg-white/15 backdrop-blur-sm rounded-full text-xs font-medium border border-white/20">
                {t('Member since')} {memberSince}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Orders', value: stats.orders, color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-100' },
          { label: 'Delivered', value: stats.delivered, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100' },
          { label: 'Reviews', value: stats.reviews, color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-100' },
          { label: 'Total Spent', value: `Rs ${stats.totalSpent.toLocaleString()}`, color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-100' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className={`${stat.bg} rounded-xl border ${stat.border} p-4 text-center hover:shadow-md transition-shadow`}
          >
            <p className={`text-xl sm:text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-[11px] text-surface-500 mt-1">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* ── Tab Navigation ── */}
      <div className="flex items-center gap-1 bg-surface-100 rounded-xl p-1">
        {[
          { id: 'profile', label: 'Profile' },
          { id: 'orders', label: 'Recent Orders' },
          { id: 'account', label: 'Account' },
          { id: 'security', label: 'Security' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${activeTab === tab.id
              ? 'bg-white text-surface-800 shadow-sm'
              : 'text-surface-500 hover:text-surface-700'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <h2 className="text-lg font-bold text-surface-800">Personal Information</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                  placeholder="Your full name"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={accountForm.email}
                  onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                  placeholder="your@email.com"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1.5">Phone Number</label>
                <input
                  type="text"
                  value={profileForm.phoneNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  placeholder="+92 300 1234567"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1.5">Date of Birth</label>
                <input
                  type="date"
                  value={profileForm.dateOfBirth}
                  onChange={(e) => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1.5">Delivery Address</label>
                <textarea
                  rows={2}
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  placeholder="Your complete delivery address..."
                  className={`${inputCls} resize-none`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1.5">Apartment, Suite, Floor (Optional)</label>
                <input
                  type="text"
                  value={profileForm.addressLine2}
                  onChange={(e) => setProfileForm({ ...profileForm, addressLine2: e.target.value })}
                  placeholder="Apartment 4B, floor 2, building name..."
                  className={inputCls}
                />
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-surface-200 flex items-center justify-between">
              <p className="text-xs text-surface-400">All fields are editable</p>
              <button
                onClick={handleSaveProfile}
                disabled={saving}
                className="px-8 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold disabled:opacity-60 shadow-md hover:shadow-lg hover:shadow-primary-500/20 transition-all"
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Saving...
                  </span>
                ) : '✓ Save Changes'}
              </button>
            </div>
          </div>
        )}

        {/* Recent Orders Tab */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-surface-800">Recent Orders</h2>
              <Link to={localizePath('/orders/history')} className="text-xs text-primary-600 font-semibold hover:text-primary-700 transition-colors">
                View All →
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="text-center py-12">
                <span className="text-4xl block mb-3">🛒</span>
                <p className="text-surface-500 text-sm">No orders yet</p>
                <Link to={localizePath('/shop')} className="inline-block mt-3 px-5 py-2 bg-primary-50 text-primary-600 rounded-xl text-xs font-semibold hover:bg-primary-100 transition-colors">
                  Start Shopping
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order, idx) => (
                  <motion.div
                    key={order._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="flex items-center justify-between p-4 rounded-xl border border-surface-100 hover:border-surface-200 hover:shadow-sm transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-50 to-emerald-50 flex items-center justify-center text-lg">
                        {getStatusIcon(order.status)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-surface-800">
                          Order #{order._id?.toString().slice(-6)}
                        </p>
                        <p className="text-[11px] text-surface-400">
                          {new Date(order.date || order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          {' · '}{order.items?.length || 0} {t((order.items?.length || 0) === 1 ? 'item' : 'items')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-surface-800">{formatCurrency(order.total)}</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusColor(order.status)}`}>
                        {tStatus(order.status)}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Account Tab */}
        {activeTab === 'account' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-surface-800 mb-4">Account Details</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-3 border-b border-surface-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center">
                      <svg className="w-4 h-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg>
                    </div>
                    <div>
                      <p className="text-xs text-surface-400">Account ID</p>
                      <p className="text-sm font-mono font-medium text-surface-700">{user?._id?.toString().slice(-8) || '—'}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-surface-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                      <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    </div>
                    <div>
                      <p className="text-xs text-surface-400">Email</p>
                      <p className="text-sm font-medium text-surface-700">{user?.email}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-semibold rounded-full border border-emerald-200">{t('Verified')}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-surface-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                      <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    </div>
                    <div>
                      <p className="text-xs text-surface-400">Role</p>
                      <p className="text-sm font-medium text-surface-700">{t('Customer')}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-violet-50 flex items-center justify-center">
                      <svg className="w-4 h-4 text-violet-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                    <div>
                      <p className="text-xs text-surface-400">Member Since</p>
                      <p className="text-sm font-medium text-surface-700">{memberSince}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Loyalty Card */}
            <div className={`relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br ${loyalty.color} text-white shadow-lg`}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-white/10 rounded-full" />
              <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-white/10 rounded-full" />
              <div className="relative">
                <p className="text-xs font-bold uppercase tracking-widest text-white/70 mb-1">Loyalty Tier</p>
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{loyalty.icon}</span>
                  <div>
                    <h3 className="text-2xl font-bold">{t(loyalty.name)} {t('Member')}</h3>
                    <p className="text-white/70 text-sm mt-0.5">Total Spent: Rs {stats.totalSpent.toLocaleString()}</p>
                  </div>
                </div>
                <div className="mt-4 bg-white/20 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-1000"
                    style={{ width: `${Math.min((stats.totalSpent / 100000) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-[10px] text-white/60 mt-1.5">
                  {stats.totalSpent < 100000
                    ? `Rs ${(100000 - stats.totalSpent).toLocaleString()} more to reach Platinum`
                    : '🎉 You\'ve reached the highest tier!'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-surface-800 mb-4">Password & Security</h2>
            <div className="flex items-center justify-between py-4 border-b border-surface-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                  <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-surface-800">Password</p>
                  <p className="text-xs text-surface-400">Change your account password</p>
                </div>
              </div>
              <Link
                to={localizePath('/change-password')}
                className="px-5 py-2 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg hover:shadow-primary-500/20 transition-all"
              >
                Change Password
              </Link>
            </div>
            <div className="pt-4">
              <p className="text-xs text-surface-400">
                It&apos;s a good idea to use a strong password that you don&apos;t use elsewhere.
              </p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default CustomerProfile;
