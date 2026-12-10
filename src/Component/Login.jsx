import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getAdminSession, getUserSession } from '../utils/authToken';
import { loginUserThunk } from '../features/auth/authSlice';
import { Mail, ArrowRight } from 'lucide-react';
import { checkEmail, collectErrors, serverFieldError } from '../utils/validators';
import AuthLayout, { AuthButton, FormAlert, PasswordField, authInputClass } from './AuthLayout';
import FieldError, { errorText } from './FieldError';
import { t } from '../i18n';

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    const { loading } = useSelector((state) => state.auth);

    const [form, setForm] = useState({ email: '', password: '' });
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [serverError, setServerError] = useState(null);

    const validate = (f) =>
        collectErrors({
            email: checkEmail(f.email),
            password: f.password ? null : 'validation.passwordRequired',
        });

    const handleChange = (e) => {
        const next = { ...form, [e.target.name]: e.target.value };
        setForm(next);
        setServerError(null);
        if (submitted) setErrors(validate(next));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        const found = validate(form);
        setErrors(found);
        if (Object.keys(found).length) return;

        const result = await dispatch(loginUserThunk({ email: form.email.trim(), password: form.password }));
        if (loginUserThunk.fulfilled.match(result)) {
            // Admins go to the admin panel, family accounts to the directory
            const isAdmin = result.payload?.role === 'admin';
            const from = location.state?.from;
            const target = isAdmin
                ? (from && from.startsWith('/admin') ? from : '/admin')
                : (from && !from.startsWith('/admin') ? from : '/directory');
            navigate(target, { replace: true });
            return;
        }
        const payload = result.payload;
        // Wrong email or password is one message on purpose: it should not reveal which one is wrong.
        if (payload && !payload.field && /invalid email or password/i.test(payload.message || '')) {
            setServerError(t('login.invalidCredentials'));
        } else {
            const { field, error } = serverFieldError(payload);
            if (field && field in form) setErrors((prev) => ({ ...prev, [field]: error }));
            else setServerError(error);
        }
    };

    // Already signed in: skip the form
    if (getAdminSession()) return <Navigate to="/admin" replace />;
    if (getUserSession()) return <Navigate to="/directory" replace />;

    return (
        <AuthLayout
            title={t('login.title')}
            subtitle={t('login.subtitle')}
            below={
                <div className="text-center pt-1">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="text-xs font-semibold text-gray-500 hover:text-primary-600 transition-colors"
                    >
                        {t('login.backToDirectory')}
                    </button>
                </div>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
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
                            inputMode="email"
                            autoComplete="email"
                            value={form.email}
                            onChange={handleChange}
                            aria-invalid={!!errors.email}
                            className={authInputClass(errors.email, 'pl-10 pr-3')}
                            placeholder={t('common.enterEmail')}
                        />
                    </div>
                    <FieldError error={errors.email} />
                </div>

                <PasswordField
                    id="password"
                    label={t('common.password')}
                    value={form.password}
                    onChange={handleChange}
                    error={errors.password}
                    autoComplete="current-password"
                    placeholder={t('login.passwordPlaceholder')}
                >
                    <div className="mt-2 text-right">
                        <button
                            type="button"
                            onClick={() => navigate('/forgot-password', { state: { email: form.email.trim() } })}
                            className="text-sm font-medium text-primary-600 hover:text-primary-500"
                        >
                            {t('login.forgotPassword')}
                        </button>
                    </div>
                </PasswordField>

                <FormAlert>{serverError && errorText(serverError)}</FormAlert>

                <AuthButton loading={loading} loadingText={t('login.submitting')}>
                    {t('common.signIn')}
                    <ArrowRight className="h-4 w-4" />
                </AuthButton>
            </form>

            <div className="mt-6 relative">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">{t('login.newHere')}</span>
                </div>
            </div>
            <button
                type="button"
                onClick={() => navigate('/register')}
                className="mt-6 w-full flex justify-center py-2.5 px-4 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
                {t('login.createAccount')}
            </button>
        </AuthLayout>
    );
};

export default Login;
