import React from 'react';
import { useNavigate } from 'react-router-dom';
import TaranMark from './TaranMark';
import LanguageSwitcher from './LanguageSwitcher';
import FieldError from './FieldError';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { t } from '../i18n';

/**
 * Frame for sign-in, sign-up and password screens: logo, title, a white card,
 * and an English / Hindi switch in the top-right corner.
 * `icon` (a lucide icon) replaces the logo for step screens like "check your email".
 */
const AuthLayout = ({ icon: Icon, iconTone = 'brand', title, subtitle, children, below, showMantra = true }) => {
    const navigate = useNavigate();
    const tones = {
        brand: 'bg-brand-800 text-white',
        success: 'bg-brand-100 text-brand-700 ring-8 ring-brand-50',
        warning: 'bg-amber-100 text-amber-700 ring-8 ring-amber-50',
    };

    return (
        <div className="auth-bg flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="absolute top-6 right-4 sm:right-6 z-10">
                <LanguageSwitcher />
            </div>

            <div className="max-w-md w-full space-y-6">
                <div className="text-center">
                    {Icon ? (
                        <div className={`mx-auto h-16 w-16 rounded-2xl flex items-center justify-center shadow-medium ${tones[iconTone]}`}>
                            <Icon className="h-8 w-8" />
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            aria-label={t('login.backToDirectory')}
                            className="mx-auto h-16 w-16 bg-brand-800 rounded-2xl flex items-center justify-center shadow-medium"
                        >
                            <TaranMark className="h-10 w-10 text-white" />
                        </button>
                    )}
                    {showMantra && !Icon && (
                        <p className="mt-4 text-sm font-medium text-brand-700" lang="hi">{t('taran.mantra')}</p>
                    )}
                    <h1 className={`${Icon ? 'mt-5' : 'mt-1'} text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight`}>
                        {title}
                    </h1>
                    {subtitle && <p className="mt-2 text-sm text-gray-600 leading-relaxed">{subtitle}</p>}
                </div>

                <div className="bg-white/85 backdrop-blur-xl rounded-3xl shadow-lift border border-white p-6 sm:p-8 animate-slide-up">
                    {children}
                </div>

                {below}

                <p className="text-center">
                    <button
                        type="button"
                        onClick={() => navigate('/privacy')}
                        className="text-xs text-gray-500 underline-offset-2 hover:text-brand-700 hover:underline"
                    >
                        {t('privacy.linkLabel')}
                    </button>
                </p>
            </div>
        </div>
    );
};

/** Primary full-width button with a spinner while `loading`. */
export const AuthButton = ({ loading, loadingText, children, className = '', ...props }) => (
    <button
        type="submit"
        disabled={loading || props.disabled}
        {...props}
        className={`w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl text-white bg-brand-700 hover:bg-brand-800 focus:outline-none focus:ring-4 focus:ring-brand-200 disabled:opacity-60 disabled:cursor-not-allowed transition-all ${className}`}
    >
        {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
        {/* Keyed wrappers: React swaps whole elements instead of bare text nodes, which browser extensions may have changed */}
        {loading ? <span key="loading">{loadingText}</span> : <span key="idle" className="inline-flex items-center gap-2">{children}</span>}
    </button>
);

/** Red banner for errors that don't belong to one field. */
export const FormAlert = ({ children, tone = 'error' }) =>
    children ? (
        <div
            role="alert"
            className={`rounded-xl border px-4 py-3 text-sm ${
                tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-brand-200 bg-brand-50 text-brand-800'
            }`}
        >
            {children}
        </div>
    ) : null;

export const authInputClass = (error, extra = '') =>
    `block w-full py-3 border rounded-xl leading-5 bg-gray-50/70 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-4 transition-all ${
        error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-gray-300 focus:border-brand-400 focus:ring-brand-100'
    } ${extra}`;

/** Password input with a lock icon and a show/hide toggle. */
export const PasswordField = ({ id, label, value, onChange, error, placeholder, autoComplete = 'new-password', children }) => {
    const [visible, setVisible] = React.useState(false);
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                    id={id}
                    name={id}
                    type={visible ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    value={value}
                    onChange={onChange}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={authInputClass(error, 'pl-10 pr-10')}
                    placeholder={placeholder}
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={t('common.showPassword')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                    {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
            <FieldError id={`${id}-error`} error={error} />
            {children}
        </div>
    );
};

export default AuthLayout;
