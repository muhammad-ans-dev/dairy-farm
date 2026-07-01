/**
 * Forgot Password — Consistent split-layout matching auth aesthetic
 */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import authService from '../../services/authService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import AuthNavbar from '../../components/auth/AuthNavbar';
import { useLanguage } from '../../i18n/LanguageContext';

const ForgotPassword = () => {
    const navigate = useNavigate();
    const { localizePath } = useLanguage();
    const { register, handleSubmit, formState: { errors } } = useForm();
    const [loading, setLoading] = useState(false);

    const onSubmit = async (data) => {
        setLoading(true);
        const email = data.email.trim().toLowerCase();
        try {
            await authService.forgotPassword(email);
            sessionStorage.setItem('resetEmail', email);
            toast.success('If your email is registered, you will receive a verification code shortly.');
            navigate(localizePath('/verify-otp'));
        } catch (err) {
            toast.error(err.response?.data?.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-surface-50 via-white to-primary-50/30">
            <AuthNavbar />
            <div className="min-h-screen flex pt-20">
                {/* Left — Brand Visual */}
                <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-surface-900 via-primary-900 to-emerald-900 items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
                    <div className="relative text-center px-12 max-w-lg">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}>
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                                <svg className="w-10 h-10 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                            </div>
                            <h2 className="text-3xl font-extrabold text-white mb-4">Forgot Your Password?</h2>
                            <p className="text-white/50 text-sm leading-relaxed">No worries! Enter your email and we&apos;ll send you a secure verification code to reset your password.</p>
                        </motion.div>
                    </div>
                </div>

                {/* Right — Form */}
                <div className="flex-1 flex items-center justify-center p-6 sm:p-8">
                    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
                        <div className="text-center mb-8">
                            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary-50 flex items-center justify-center">
                                <svg className="w-7 h-7 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900">Reset Password</h1>
                            <p className="text-surface-500 text-sm mt-1">We&apos;ll send you a verification code</p>
                        </div>

                        <div className="bg-white rounded-2xl border border-surface-200 shadow-xl shadow-surface-900/5 p-8">
                                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-semibold text-surface-700 mb-1.5">Email Address</label>
                                        <input type="email" placeholder="you@example.com"
                                            className={`w-full px-4 py-3 rounded-xl border ${errors.email ? 'border-red-300 ring-2 ring-red-100' : 'border-surface-200'} bg-surface-50 text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all`}
                                            {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/i, message: 'Enter a valid email address' } })} />
                                        {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>}
                                    </div>
                                    <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                                        className="w-full py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                                        {loading ? <LoadingSpinner size="sm" /> : null}
                                        {loading ? 'Sending...' : 'Send Verification Code'}
                                    </motion.button>
                                    <p className="text-center text-sm text-surface-500">
                                        <Link to={localizePath('/login')} className="text-primary-600 hover:text-primary-700 font-bold">Back to login</Link>
                                    </p>
                                </form>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
