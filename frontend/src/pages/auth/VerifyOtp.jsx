import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import authService from '../../services/authService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import AuthNavbar from '../../components/auth/AuthNavbar';
import { useLanguage } from '../../i18n/LanguageContext';

const VerifyOtp = () => {
    const navigate = useNavigate();
    const { localizePath, t } = useLanguage();
    const { register, handleSubmit, formState: { errors } } = useForm();
    
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [timer, setTimer] = useState(60);
    const email = sessionStorage.getItem('resetEmail');

    useEffect(() => {
        if (!email) {
            navigate(localizePath('/forgot-password'), { replace: true });
        }
    }, [email, localizePath, navigate]);

    useEffect(() => {
        if (timer > 0) {
            const interval = setInterval(() => setTimer((t) => t - 1), 1000);
            return () => clearInterval(interval);
        }
    }, [timer]);

    const onSubmit = async (data) => {
        setLoading(true);
        const otp = data.otp.trim();
        try {
            await authService.verifyOtp({ email, otp });
            navigate(localizePath('/reset-password'), { state: { email, otp } });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Invalid or expired OTP.');
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (timer > 0) return;
        setResendLoading(true);
        try {
            await authService.forgotPassword(email);
            toast.success('A new verification code has been sent to your email.');
            setTimer(60); // Reset timer
        } catch (err) {
            toast.error(err.response?.data?.message || 'Could not resend OTP. Try again later.');
        } finally {
            setResendLoading(false);
        }
    };

    if (!email) return null;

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
                                <svg className="w-10 h-10 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" /></svg>
                            </div>
                            <h2 className="text-3xl font-extrabold text-white mb-4">Verify Your Identity</h2>
                            <p className="text-white/50 text-sm leading-relaxed">We sent a secure 6-digit code to your email. Please enter it here to continue.</p>
                        </motion.div>
                    </div>
                </div>

                {/* Right — Form */}
                <div className="flex-1 flex items-center justify-center p-6 sm:p-8">
                    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
                        <div className="text-center mb-8">
                            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary-50 flex items-center justify-center">
                                <svg className="w-7 h-7 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" /></svg>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900">Enter Code</h1>
                            <p className="text-surface-500 text-sm mt-1">{t('We sent a 6-digit code to')} <span className="font-semibold text-surface-800">{email}</span></p>
                        </div>

                        <div className="bg-white rounded-2xl border border-surface-200 shadow-xl shadow-surface-900/5 p-8">

                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-surface-700 mb-1.5 text-center">6-Digit OTP</label>
                                    <input 
                                        type="text" 
                                        maxLength="6"
                                        placeholder="000000"
                                        autoComplete="off"
                                        className={`w-full px-4 py-4 rounded-xl border text-center text-3xl tracking-[0.5em] font-bold ${errors.otp ? 'border-red-300 ring-2 ring-red-100' : 'border-surface-200'} bg-surface-50 text-surface-800 placeholder-surface-300 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all`}
                                        {...register('otp', { 
                                            required: 'Please enter the code', 
                                            pattern: { value: /^[0-9]{6}$/, message: 'Code must be exactly 6 digits' } 
                                        })} 
                                    />
                                    {errors.otp && <p className="text-red-500 text-xs mt-1.5 text-center">{errors.otp.message}</p>}
                                </div>

                                <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                                    className="w-full py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                                    {loading ? <LoadingSpinner size="sm" /> : null}
                                    {loading ? 'Verifying...' : 'Verify & Continue'}
                                </motion.button>
                            </form>

                            <div className="mt-6 text-center">
                                <p className="text-sm text-surface-500 mb-2">Didn&apos;t receive the code?</p>
                                <button 
                                    type="button"
                                    onClick={handleResend}
                                    disabled={timer > 0 || resendLoading}
                                    className="text-primary-600 hover:text-primary-700 font-bold disabled:text-surface-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 mx-auto"
                                >
                                    {resendLoading && <LoadingSpinner size="sm" />}
                                    {timer > 0 ? `Resend Code in ${timer}s` : 'Resend Code'}
                                </button>
                            </div>
                            
                            <div className="mt-6 text-center border-t border-surface-100 pt-4">
                                <Link to={localizePath('/forgot-password')} onClick={() => sessionStorage.removeItem('resetEmail')} className="text-sm text-surface-500 hover:text-surface-700 font-medium">Use a different email</Link>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default VerifyOtp;
