/**
 * AdminLogin — Secure admin-only login panel for Owner & Manager roles
 * Uses dedicated adminLogin flow (separate token/storage from customer)
 * Not linked from any public page — accessed via /admin/login
 */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import AdminLanguageSwitcher from '../../components/i18n/AdminLanguageSwitcher';

const AdminLogin = () => {
    const { register, handleSubmit, formState: { errors }, watch } = useForm();
    const { adminLogin, isAdminAuthenticated } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const selectedRole = watch('role');

    // If already admin-authenticated, redirect to admin dashboard
    if (isAdminAuthenticated) {
        navigate('/admin/dashboard', { replace: true });
        return null;
    }

    const onSubmit = async (data) => {
        setLoading(true);
        try {
            await adminLogin(data);
            navigate('/admin/dashboard');
        } catch {
            // Error handled by AuthContext
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            <div className="absolute right-4 top-4 z-20">
                <AdminLanguageSwitcher dark />
            </div>

            {/* Ambient background effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-emerald-500/3 rounded-full blur-3xl" />
                {/* Grid pattern overlay */}
                <div className="absolute inset-0 opacity-[0.03]" style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                }} />
            </div>

            <div className="flex-1 flex items-center justify-center p-4 relative z-10">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="w-full max-w-md"
                >
                    {/* Header */}
                    <div className="text-center mb-8">
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
                            className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 flex items-center justify-center shadow-xl shadow-amber-500/10"
                        >
                            <svg className="w-8 h-8 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                        </motion.div>
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.25 }}
                            className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400/80 mb-2"
                        >
                            Restricted Access
                        </motion.p>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white">
                            Admin Panel
                        </h1>
                        <p className="text-slate-400 text-sm mt-1">
                            Farm Owner & Manager access only
                        </p>
                    </div>

                    {/* Form Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="bg-slate-800/80 backdrop-blur-xl rounded-2xl p-8 border border-slate-700/50 shadow-2xl shadow-black/20"
                    >
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                            {/* Role Selection — Owner or Manager only */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Login as</label>
                                <div className="grid grid-cols-2 gap-3">
                                    {[
                                        { value: 'owner', label: 'Farm Owner', desc: 'Full system access', gradient: 'from-amber-500/20 to-orange-500/20', border: 'border-amber-500',
                                          svgIcon: <svg className="w-6 h-6 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                        },
                                        { value: 'manager', label: 'Manager', desc: 'Farm operations', gradient: 'from-blue-500/20 to-indigo-500/20', border: 'border-blue-500',
                                          svgIcon: <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                                        },
                                    ].map((role) => (
                                        <label
                                            key={role.value}
                                            className={`relative flex flex-col items-center justify-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                                                selectedRole === role.value
                                                    ? `${role.border} bg-gradient-to-br ${role.gradient}`
                                                    : 'border-slate-600 hover:border-slate-500 bg-slate-700/30'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                value={role.value}
                                                className="sr-only"
                                                {...register('role', { required: 'Select your role' })}
                                            />
                                            <span className="block mb-1.5">{role.svgIcon}</span>
                                            <span className="text-xs font-bold text-white">{role.label}</span>
                                            <span className="text-[10px] text-slate-400 mt-0.5">{role.desc}</span>
                                        </label>
                                    ))}
                                </div>
                                {errors.role && <p className="text-red-400 text-xs mt-1">{errors.role.message}</p>}
                            </div>

                            {/* Email */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">Email Address</label>
                                <input
                                    type="email"
                                    placeholder="admin@abdullahdairy.com"
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-600 bg-slate-700/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/50"
                                    {...register('email', {
                                        required: 'Email is required',
                                        pattern: { value: /^\S+@\S+\.\S+$/i, message: 'Invalid email address' },
                                    })}
                                />
                                {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
                            </div>

                            {/* Password */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-600 bg-slate-700/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/50"
                                    {...register('password', {
                                        required: 'Password is required',
                                        minLength: { value: 3, message: 'Password must be at least 3 characters' },
                                    })}
                                />
                                {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
                            </div>

                            {/* Security Notice */}
                            <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                <svg className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                                <p className="text-[11px] text-amber-300/80 leading-relaxed">
                                    This panel is for authorized farm staff only. Unauthorized access attempts are logged and rate-limited.
                                </p>
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white font-semibold rounded-xl hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg shadow-amber-600/25 disabled:opacity-60 flex items-center justify-center gap-2"
                            >
                                {loading ? <LoadingSpinner size="sm" /> : (
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                )}
                                {loading ? 'Authenticating...' : 'Secure Login'}
                            </button>
                        </form>
                    </motion.div>

                    {/* Branding Footer */}
                    <p className="text-center text-[10px] text-slate-600 mt-6">
                        Abdullah Dairy Farm • Admin Panel v2.0 • Secured
                    </p>
                </motion.div>
            </div>
        </div>
    );
};

export default AdminLogin;
