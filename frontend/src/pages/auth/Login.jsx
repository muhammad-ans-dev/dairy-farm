/**
 * Login Page — Premium split-layout login with password toggle, animations
 */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { motion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import AuthNavbar from '../../components/auth/AuthNavbar';
import { toast } from 'react-toastify';
import { getGoogleOriginErrorMessage } from '../../utils/googleOAuth';
import { assetImages } from '../../utils/assetImages';
import { useLanguage } from '../../i18n/LanguageContext';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const Login = () => {
    const { register, handleSubmit, formState: { errors } } = useForm();
    const { login, googleLogin } = useAuth();
    const { language, localizePath } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [shake, setShake] = useState(false);

    const from = localizePath(location.state?.from?.pathname || '/');

    const onSubmit = async (data) => {
        setLoading(true);
        try {
            await login({ ...data, role: 'customer' });
            navigate(from, { replace: true });
        } catch {
            setShake(true);
            setTimeout(() => setShake(false), 500);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSuccess = async (credentialResponse) => {
        setLoading(true);
        try {
            await googleLogin(credentialResponse);
            window.location.href = from;
        } catch {
            // Error handled by AuthContext
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-surface-50 via-white to-primary-50/30">
            <AuthNavbar />
            <div className="min-h-screen flex pt-20">
                {/* Left — Brand Visual (desktop only) */}
                <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-surface-900 via-primary-900 to-emerald-900 items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
                    <div className="relative text-center px-12 max-w-lg">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}>
                            <div className="w-24 h-24 mx-auto mb-8 rounded-2xl overflow-hidden ring-4 ring-white/20 shadow-2xl">
                                <img src={assetImages.logo} alt="Logo" className="w-full h-full object-cover" />
                            </div>
                            <h2 className="text-3xl font-extrabold text-white mb-4">Welcome to Abdullah Dairy Farm</h2>
                            <p className="text-white/50 text-sm leading-relaxed mb-8">Sign in to access your account, track orders, and enjoy fresh dairy products delivered straight from our farm to your doorstep.</p>
                            <div className="flex justify-center gap-6 text-white/40">
                                {['🥛 Fresh Milk', '🧈 Pure Butter', '🫕 Desi Ghee'].map((t) => (
                                    <span key={t} className="text-xs font-medium">{t}</span>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </div>

                {/* Right — Login Form */}
                <div className="flex-1 flex items-center justify-center p-6 sm:p-8">
                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0, x: shake ? [0, -10, 10, -10, 10, 0] : 0 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full max-w-md"
                    >
                        {/* Header — mobile only (desktop shows in left panel) */}
                        <div className="text-center mb-8">
                            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl overflow-hidden ring-4 ring-primary-100 shadow-lg lg:hidden">
                                <img src={assetImages.logo} alt="Logo" className="w-full h-full object-cover" />
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900">Welcome Back</h1>
                            <p className="text-surface-500 text-sm mt-1">Sign in to your account</p>
                        </div>

                        {/* Card */}
                        <div className="bg-white rounded-2xl border border-surface-200 shadow-xl shadow-surface-900/5 p-8">
                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                                <div>
                                    <label className="block text-sm font-semibold text-surface-700 mb-1.5">Email Address</label>
                                    <input
                                        type="email"
                                        placeholder="you@example.com"
                                        className={`w-full px-4 py-3 rounded-xl border ${errors.email ? 'border-red-300 ring-2 ring-red-100' : 'border-surface-200'} bg-surface-50 text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all`}
                                        {...register('email', {
                                            required: 'Email is required',
                                            pattern: { value: /^\S+@\S+\.\S+$/i, message: 'Invalid email address' },
                                        })}
                                    />
                                    {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-surface-700 mb-1.5">Password</label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="••••••••"
                                            className={`w-full px-4 py-3 pr-12 rounded-xl border ${errors.password ? 'border-red-300 ring-2 ring-red-100' : 'border-surface-200'} bg-surface-50 text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all`}
                                            {...register('password', {
                                                required: 'Password is required',
                                                minLength: { value: 3, message: 'Password must be at least 3 characters' },
                                            })}
                                        />
                                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-surface-400 hover:text-surface-600 transition-colors">
                                            {showPassword ? (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                                            ) : (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                            )}
                                        </button>
                                    </div>
                                    {errors.password && <p className="text-red-500 text-xs mt-1.5">{errors.password.message}</p>}
                                </div>
                                <div className="flex justify-end">
                                    <Link to={localizePath('/forgot-password')} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                                        Forgot password?
                                    </Link>
                                </div>
                                <motion.button
                                    type="submit"
                                    disabled={loading}
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.99 }}
                                    className="w-full py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                                >
                                    {loading ? <LoadingSpinner size="sm" /> : null}
                                    {loading ? 'Signing in...' : 'Sign In'}
                                </motion.button>
                            </form>

                            {/* Divider */}
                            <div className="flex items-center gap-3 my-6">
                                <div className="flex-1 h-px bg-surface-200" />
                                <span className="text-xs text-surface-400 font-medium uppercase tracking-wider">or</span>
                                <div className="flex-1 h-px bg-surface-200" />
                            </div>

                            {/* Google Login */}
                            <div className="flex justify-center">
                                <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                                    <GoogleLogin
                                        locale={language === 'ur' ? 'ur' : 'en'}
                                        onSuccess={handleGoogleSuccess}
                                        onError={() => toast.error(getGoogleOriginErrorMessage())}
                                        theme="outline"
                                        shape="pill"
                                        size="large"
                                        text="continue_with"
                                    />
                                </GoogleOAuthProvider>
                            </div>

                            {/* Sign up link */}
                            <p className="text-center text-sm text-surface-500 mt-6">
                                Don&apos;t have an account?{' '}
                                <Link to={localizePath('/signup')} className="text-primary-600 hover:text-primary-700 font-bold">Create one</Link>
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default Login;
