import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';

import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import authService from '../../services/authService';
import { useLanguage } from '../../i18n/LanguageContext';

const getStrength = (password) => {
  if (!password) return { label: '', color: '', width: '0%' };

  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak', color: 'bg-red-400', width: '20%' };
  if (score <= 2) return { label: 'Fair', color: 'bg-amber-400', width: '40%' };
  if (score <= 3) return { label: 'Good', color: 'bg-yellow-400', width: '60%' };
  if (score <= 4) return { label: 'Strong', color: 'bg-emerald-400', width: '80%' };
  return { label: 'Very Strong', color: 'bg-emerald-500', width: '100%' };
};

const CustomerChangePassword = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { localizePath, t } = useLanguage();
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm();
  const [loading, setLoading] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const newPassword = watch('newPassword', '');
  const strength = getStrength(newPassword);

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const response = await authService.changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword,
      });
      toast.success(response.message || 'Password changed successfully.');
      reset();
      setTimeout(async () => {
        await logout();
        navigate(localizePath('/login'), { replace: true });
      }, 1000);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  const visibilityButton = (show, onToggle) => (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-surface-400 hover:text-surface-600 transition-colors"
      aria-label={show ? 'Hide password' : 'Show password'}
    >
      {show ? (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21" />
        </svg>
      ) : (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )}
    </button>
  );

  const inputClass = (hasError) => (
    `w-full px-4 py-3 pr-12 rounded-xl border ${
      hasError ? 'border-red-300 ring-2 ring-red-100' : 'border-surface-200'
    } bg-surface-50 text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all`
  );

  return (
    <div className="max-w-lg mx-auto pt-28 pb-12 px-4 sm:px-6 animate-fade-in-up">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary-50 flex items-center justify-center">
            <svg className="w-7 h-7 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900">Change Password</h1>
          <p className="text-surface-500 text-sm mt-1">Keep your account secure</p>
        </div>

        <div className="bg-white rounded-2xl border border-surface-200 shadow-xl shadow-surface-900/5 p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-surface-700 mb-1.5">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your current password"
                  className={inputClass(errors.currentPassword)}
                  {...register('currentPassword', { required: 'Current password is required' })}
                />
                {visibilityButton(showCurrent, () => setShowCurrent((value) => !value))}
              </div>
              {errors.currentPassword && <p className="text-red-500 text-xs mt-1.5">{errors.currentPassword.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-surface-700 mb-1.5">New Password</label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 10 characters"
                  className={inputClass(errors.newPassword)}
                  {...register('newPassword', {
                    required: 'New password is required',
                    minLength: { value: 10, message: 'Must be at least 10 characters' },
                  })}
                />
                {visibilityButton(showNew, () => setShowNew((value) => !value))}
              </div>
              {errors.newPassword && <p className="text-red-500 text-xs mt-1.5">{errors.newPassword.message}</p>}
              {newPassword && (
                <div className="mt-2">
                  <div className="h-1.5 bg-surface-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: strength.width }}
                      className={`h-full rounded-full ${strength.color}`}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-[10px] text-surface-400 mt-1">
                    {t('Strength:')} <span className="font-semibold">{t(strength.label)}</span>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-surface-700 mb-1.5">Confirm New Password</label>
              <input
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat new password"
                className={inputClass(errors.confirmPassword)}
                {...register('confirmPassword', {
                  required: 'Please confirm your new password',
                  validate: (value) => value === watch('newPassword') || 'Passwords do not match',
                })}
              />
              {errors.confirmPassword && <p className="text-red-500 text-xs mt-1.5">{errors.confirmPassword.message}</p>}
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <LoadingSpinner size="sm" /> : null}
              {loading ? 'Updating...' : 'Change Password'}
            </motion.button>

            <p className="text-center text-xs text-surface-400 mt-2">
              You will be logged out after a successful password change.
            </p>
          </form>
        </div>

        <p className="text-center mt-6">
          <Link to={localizePath('/profile')} className="text-sm text-surface-500 hover:text-surface-700 font-medium">
            Back to Profile
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default CustomerChangePassword;
