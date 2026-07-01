/**
 * Reset Password — Consistent split-layout with password strength & toggle
 */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import authService from '../../services/authService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import AuthNavbar from '../../components/auth/AuthNavbar';
import { useLanguage } from '../../i18n/LanguageContext';

const getStrength = (pw) => {
    if (!pw) return { label: '', color: '', width: '0%' };
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { label: 'Weak', color: 'bg-red-400', width: '20%' };
    if (score <= 2) return { label: 'Fair', color: 'bg-amber-400', width: '40%' };
    if (score <= 3) return { label: 'Good', color: 'bg-yellow-400', width: '60%' };
    if (score <= 4) return { label: 'Strong', color: 'bg-emerald-400', width: '80%' };
    return { label: 'Very Strong', color: 'bg-emerald-500', width: '100%' };
};

const ResetPassword = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { localizePath, t } = useLanguage();
    const email = location.state?.email || sessionStorage.getItem('resetEmail');
    const otp = location.state?.otp;
    const { register, handleSubmit, formState: { errors }, getValues, watch } = useForm();
    const [loading, setLoading] = useState(false);
    const [showPw, setShowPw] = useState(false);

    const passwordValue = watch('password', '');
    const strength = getStrength(passwordValue);

    const onSubmit = async ({ password }) => {
        setLoading(true);
        try {
            const data = await authService.resetPassword({ email, otp, password });
            toast.success(data.message || 'Password updated successfully.');
            sessionStorage.removeItem('resetEmail');
            navigate(localizePath('/login'), { replace: true });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Could not reset password. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const EyeBtn = () => (
        <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-surface-400 hover:text-surface-600 transition-colors">
            {showPw ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
            ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            )}
        </button>
    );

    const cardContent = (!email || !otp) ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-4">
            <span className="text-5xl block mb-4">🔗</span>
            <h3 className="text-lg font-bold text-surface-800 mb-2">Invalid Session</h3>
            <p className="text-sm text-surface-500 mb-6">Your password reset session has expired or is invalid.</p>
            <Link to={localizePath('/forgot-password')} onClick={() => sessionStorage.removeItem('resetEmail')} className="text-primary-600 font-bold hover:text-primary-700">Request password reset</Link>
            <p className="mt-4"><Link to={localizePath('/login')} onClick={() => sessionStorage.removeItem('resetEmail')} className="text-sm text-surface-500 hover:text-surface-700">Back to login</Link></p>
        </motion.div>
    ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
                <label className="block text-sm font-semibold text-surface-700 mb-1.5">New password</label>
                <div className="relative">
                    <input type={showPw ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 10 characters"
                        className={`w-full px-4 py-3 pr-12 rounded-xl border ${errors.password ? 'border-red-300 ring-2 ring-red-100' : 'border-surface-200'} bg-surface-50 text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all`}
                        {...register('password', { required: 'Password is required', minLength: { value: 10, message: 'Must be at least 10 characters' } })} />
                    <EyeBtn />
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1.5">{errors.password.message}</p>}
                {passwordValue && (
                    <div className="mt-2">
                        <div className="h-1.5 bg-surface-100 rounded-full overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: strength.width }} className={`h-full rounded-full ${strength.color}`} transition={{ duration: 0.3 }} />
                        </div>
                        <p className="text-[10px] text-surface-400 mt-1">{t('Strength:')} <span className="font-semibold">{t(strength.label)}</span></p>
                    </div>
                )}
            </div>
            <div>
                <label className="block text-sm font-semibold text-surface-700 mb-1.5">Confirm password</label>
                <div className="relative">
                    <input type={showPw ? 'text' : 'password'} autoComplete="new-password" placeholder="Repeat new password"
                        className={`w-full px-4 py-3 pr-12 rounded-xl border ${errors.confirmPassword ? 'border-red-300 ring-2 ring-red-100' : 'border-surface-200'} bg-surface-50 text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all`}
                        {...register('confirmPassword', { required: 'Please confirm your password', validate: (v) => v === getValues('password') || 'Passwords do not match' })} />
                </div>
                {errors.confirmPassword && <p className="text-red-500 text-xs mt-1.5">{errors.confirmPassword.message}</p>}
            </div>
            <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                className="w-full py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                {loading ? <LoadingSpinner size="sm" /> : null}
                {loading ? 'Updating...' : 'Update Password'}
            </motion.button>
            <p className="text-center text-sm text-surface-500">
                <Link to={localizePath('/login')} className="text-primary-600 hover:text-primary-700 font-bold">Back to login</Link>
            </p>
        </form>
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-surface-50 via-white to-primary-50/30">
            <AuthNavbar />
            <div className="min-h-screen flex pt-20">
                <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-surface-900 via-primary-900 to-emerald-900 items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
                    <div className="relative text-center px-12 max-w-lg">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                                <svg className="w-10 h-10 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" /></svg>
                            </div>
                            <h2 className="text-3xl font-extrabold text-white mb-4">Set New Password</h2>
                            <p className="text-white/50 text-sm leading-relaxed">Choose a strong, unique password to keep your account secure.</p>
                        </motion.div>
                    </div>
                </div>

                <div className="flex-1 flex items-center justify-center p-6 sm:p-8">
                    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
                        <div className="text-center mb-8">
                            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary-50 flex items-center justify-center">
                                <svg className="w-7 h-7 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" /></svg>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900">Set New Password</h1>
                            <p className="text-surface-500 text-sm mt-1">Choose a strong password</p>
                        </div>
                        <div className="bg-white rounded-2xl border border-surface-200 shadow-xl shadow-surface-900/5 p-8">
                            {cardContent}
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default ResetPassword;
