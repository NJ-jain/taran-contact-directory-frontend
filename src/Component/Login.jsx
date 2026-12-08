import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getAdminSession, getUserSession } from '../utils/authToken';
import { loginUserThunk } from '../features/auth/authSlice';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Users } from 'lucide-react';
import TaranMark from './TaranMark';
import { t } from '../i18n';

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    const { loading, error } = useSelector((state) => state.auth);
    const [showPassword, setShowPassword] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        dispatch(loginUserThunk(formData)).then((result) => {
            if (loginUserThunk.fulfilled.match(result)) {
                // Admins go to the admin panel, family accounts to the directory
                const isAdmin = result.payload?.role === 'admin';
                const from = location.state?.from;
                const target = isAdmin
                    ? (from && from.startsWith('/admin') ? from : '/admin')
                    : (from && !from.startsWith('/admin') ? from : '/');
                navigate(target, { replace: true });
            }
        });
    };

    // Already signed in: skip the form
    if (getAdminSession()) return <Navigate to="/admin" replace />;
    if (getUserSession()) return <Navigate to="/" replace />;

    return (
        <div className="auth-bg flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-6">
                {/* Header */}
                <div className="text-center">
                    <div 
                        onClick={() => navigate('/')} 
                        className="mx-auto h-16 w-16 bg-brand-800 rounded-2xl flex items-center justify-center shadow-medium cursor-pointer"
                    >
                        <TaranMark className="h-10 w-10 text-white" />
                    </div>
                    <p className="mt-4 text-sm font-medium text-brand-700" lang="hi">{t('taran.mantra')}</p>
                    <h2 className="mt-1 text-3xl font-extrabold text-gray-900 tracking-tight">
                        {t('login.title')}
                    </h2>
                    <p className="mt-1.5 text-sm text-gray-600">
                        {t('login.subtitle')}
                    </p>
                </div>

                {/* Login Form */}
                <div className="bg-white/85 backdrop-blur-xl rounded-3xl shadow-lift border border-white p-6 sm:p-8 animate-slide-up">
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {/* Email Field */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                {t('common.emailAddress')}
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Mail className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl leading-5 bg-gray-50/70 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-4 focus:ring-brand-100 focus:border-brand-400 transition-all duration-200"
                                    placeholder={t('common.enterEmail')}
                                />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                                {t('common.password')}
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    autoComplete="current-password"
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl leading-5 bg-gray-50/70 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-4 focus:ring-brand-100 focus:border-brand-400 transition-all duration-200"
                                    placeholder={t('login.passwordPlaceholder')}
                                />
                                <button
                                    type="button"
                                    onClick={togglePasswordVisibility}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200"
                                >
                                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>

                        {/* Remember Me & Forgot Password */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <input
                                    id="remember"
                                    name="remember"
                                    type="checkbox"
                                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                                />
                                <label htmlFor="remember" className="ml-2 block text-sm text-gray-700">
                                    {t('login.rememberMe')}
                                </label>
                            </div>
                            <div className="text-sm">
                                <button
                                    type="button"
                                    onClick={() => navigate('/forgot-password')}
                                    className="font-medium text-primary-600 hover:text-primary-500 transition-colors duration-200"
                                >
                                    {t('login.forgotPassword')}
                                </button>
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                <div className="flex">
                                    <div className="flex-shrink-0">
                                        <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <div className="ml-3">
                                        <p className="text-sm text-red-700">{error.message || String(error)}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-brand-700 hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:-translate-y-0.5"
                        >
                            {loading ? (
                                <div className="flex items-center">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                    {t('login.submitting')}
                                </div>
                            ) : (
                                <div className="flex items-center">
                                    {t('common.signIn')}
                                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform duration-200" />
                                </div>
                            )}
                        </button>
                    </form>

                    {/* Divider */}
                    <div className="mt-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white text-gray-500">{t('login.newHere')}</span>
                            </div>
                        </div>
                    </div>

                    {/* Sign Up Links */}
                    <div className="mt-6 space-y-3">
                        <button
                            type="button"
                            onClick={() => navigate('/register')}
                            className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all duration-200"
                        >
                            {t('login.createAccount')}
                        </button>
                    </div>
                </div>

                <div className="text-center pt-2">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="text-xs font-semibold text-gray-500 hover:text-primary-600 transition-colors"
                    >
                        {t('login.backToDirectory')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;