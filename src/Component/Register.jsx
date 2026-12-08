import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerUserThunk } from '../features/auth/authSlice';
import { Mail, MapPin, FileText } from 'lucide-react';
import { checkEmail, checkPassword, checkConfirm, checkAbout, collectErrors, serverFieldError, LIMITS } from '../utils/validators';
import AuthLayout, { AuthButton, FormAlert, PasswordField, authInputClass } from './AuthLayout';
import FieldError, { PasswordChecklist, errorText } from './FieldError';
import { t } from '../i18n';

const AREAS = [
    ['ashoka_garden', '🌳'],
    ['kolar', '🏞️'],
    ['mandideep', '🏭'],
    ['pansheel_nagar', '🏘️'],
    ['mangalvara', '🕌'],
];

const Register = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { loading } = useSelector((state) => state.auth);

    const [form, setForm] = useState({ email: '', password: '', confirm: '', category: '', aboutUs: '' });
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [serverError, setServerError] = useState(null);

    const validate = (f) =>
        collectErrors({
            email: checkEmail(f.email),
            password: checkPassword(f.password),
            confirm: checkConfirm(f.password, f.confirm),
            category: f.category ? null : 'validation.areaRequired',
            aboutUs: checkAbout(f.aboutUs),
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

        const { confirm, ...payload } = form;
        const result = await dispatch(registerUserThunk({ ...payload, email: payload.email.trim() }));
        if (registerUserThunk.fulfilled.match(result)) {
            navigate('/profile');
            return;
        }
        const { field, error } = serverFieldError(result.payload);
        if (field && field in form) setErrors((prev) => ({ ...prev, [field]: error }));
        else setServerError(error);
    };

    return (
        <AuthLayout
            title={t('register.title')}
            subtitle={t('register.subtitle')}
            below={
                <div className="text-center text-sm text-gray-600">
                    {t('register.haveAccount')}{' '}
                    <button type="button" onClick={() => navigate('/login')} className="font-semibold text-brand-700 hover:text-brand-800">
                        {t('register.signInExisting')}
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
                            maxLength={LIMITS.emailMax}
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
                    placeholder={t('register.passwordPlaceholder')}
                >
                    <PasswordChecklist value={form.password} />
                </PasswordField>

                <PasswordField
                    id="confirm"
                    label={t('resetPassword.confirmPassword')}
                    value={form.confirm}
                    onChange={handleChange}
                    error={errors.confirm}
                    placeholder={t('resetPassword.confirmPasswordPlaceholder')}
                />

                <div>
                    <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                        {t('register.locationCategory')}
                    </label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <MapPin className="h-5 w-5 text-gray-400" />
                        </div>
                        <select
                            id="category"
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                            aria-invalid={!!errors.category}
                            className={authInputClass(errors.category, 'pl-10 pr-3 appearance-none')}
                        >
                            <option value="">{t('register.selectCategory')}</option>
                            {AREAS.map(([value, icon]) => (
                                <option key={value} value={value}>{`${t(`areas.${value}`)} ${icon}`}</option>
                            ))}
                        </select>
                    </div>
                    <FieldError error={errors.category} />
                </div>

                <div>
                    <label htmlFor="aboutUs" className="block text-sm font-medium text-gray-700 mb-2">
                        {t('register.about')}
                    </label>
                    <div className="relative">
                        <div className="absolute top-3 left-3 flex items-center pointer-events-none">
                            <FileText className="h-5 w-5 text-gray-400" />
                        </div>
                        <textarea
                            id="aboutUs"
                            name="aboutUs"
                            value={form.aboutUs}
                            onChange={handleChange}
                            rows="4"
                            maxLength={LIMITS.aboutMax}
                            aria-invalid={!!errors.aboutUs}
                            className={authInputClass(errors.aboutUs, 'pl-10 pr-3 resize-none')}
                            placeholder={t('register.aboutPlaceholder')}
                        />
                    </div>
                    <div className="flex items-start justify-between gap-2">
                        <FieldError error={errors.aboutUs} />
                        <span className="ml-auto mt-1.5 text-xs text-gray-400">{form.aboutUs.length}/{LIMITS.aboutMax}</span>
                    </div>
                </div>

                {submitted && Object.keys(errors).length > 0 && <FormAlert>{t('validation.fixErrors')}</FormAlert>}
                <FormAlert>{serverError && errorText(serverError)}</FormAlert>

                <AuthButton loading={loading} loadingText={t('register.submitting')}>
                    {t('register.submit')}
                </AuthButton>
            </form>
        </AuthLayout>
    );
};

export default Register;
