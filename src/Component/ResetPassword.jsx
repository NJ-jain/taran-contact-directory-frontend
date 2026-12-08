import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, ArrowLeft, ArrowRight } from 'lucide-react';
import { checkResetToken, resetPasswordWithToken } from '../api/authApi';
import { checkPassword, checkConfirm, collectErrors, serverFieldError } from '../utils/validators';
import AuthLayout, { AuthButton, FormAlert, PasswordField } from './AuthLayout';
import { PasswordChecklist, errorText } from './FieldError';
import { t } from '../i18n';

// Opened from the link in the reset email: /reset-password?token=...
const ResetPassword = () => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const token = params.get('token') || '';

    const [status, setStatus] = useState('checking'); // checking | ready | invalid | done
    const [account, setAccount] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState(null);

    // Check the link before showing the form, so an expired link says so straight away.
    useEffect(() => {
        let cancelled = false;
        if (!/^[a-f0-9]{64}$/.test(token)) {
            setStatus('invalid');
            return undefined;
        }
        checkResetToken(token)
            .then((data) => {
                if (cancelled) return;
                setAccount(data.email || '');
                setStatus('ready');
            })
            .catch((err) => {
                if (cancelled) return;
                // A network error should not look like an expired link
                if (err.response?.data?.code === 'TOKEN_INVALID') setStatus('invalid');
                else {
                    setServerError(err.response ? serverFieldError(err.response.data).error : 'validation.generic');
                    setStatus('ready');
                }
            });
        return () => {
            cancelled = true;
        };
    }, [token]);

    const validate = (pw = password, c = confirm) =>
        collectErrors({ newPassword: checkPassword(pw), confirm: checkConfirm(pw, c) });

    const onPasswordChange = (e) => {
        setPassword(e.target.value);
        setServerError(null);
        if (submitted) setErrors(validate(e.target.value, confirm));
    };
    const onConfirmChange = (e) => {
        setConfirm(e.target.value);
        if (submitted) setErrors(validate(password, e.target.value));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) return;

        setSaving(true);
        setServerError(null);
        try {
            await resetPasswordWithToken(token, password);
            setStatus('done');
        } catch (err) {
            const data = err.response?.data;
            if (data?.code === 'TOKEN_INVALID') {
                setStatus('invalid');
            } else if (data?.field === 'newPassword') {
                setErrors({ newPassword: data.message });
            } else {
                setServerError(err.response ? serverFieldError(data).error : 'validation.generic');
            }
        } finally {
            setSaving(false);
        }
    };

    if (status === 'checking') {
        return (
            <AuthLayout title={t('resetPassword.title')}>
                <div className="flex flex-col items-center gap-3 py-6 text-sm text-gray-600">
                    <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
                    {t('resetPassword.checking')}
                </div>
            </AuthLayout>
        );
    }

    if (status === 'invalid') {
        return (
            <AuthLayout icon={ShieldAlert} iconTone="warning" title={t('resetPassword.invalidTitle')} subtitle={t('resetPassword.invalidBody')}>
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => navigate('/forgot-password')}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl text-white bg-brand-700 hover:bg-brand-800"
                    >
                        {t('resetPassword.requestNew')}
                        <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="w-full inline-flex items-center justify-center text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        {t('forgotPassword.backToLogin')}
                    </button>
                </div>
            </AuthLayout>
        );
    }

    if (status === 'done') {
        return (
            <AuthLayout icon={ShieldCheck} iconTone="success" title={t('resetPassword.successTitle')} subtitle={t('resetPassword.successBody')}>
                <button
                    type="button"
                    onClick={() => navigate('/login', { replace: true })}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl text-white bg-brand-700 hover:bg-brand-800"
                >
                    {t('resetPassword.goToLogin')}
                    <ArrowRight className="h-4 w-4" />
                </button>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title={t('resetPassword.title')}
            subtitle={account ? t('resetPassword.forAccount', { email: account }) : t('resetPassword.subtitle')}
        >
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <PasswordField
                    id="newPassword"
                    label={t('resetPassword.newPassword')}
                    value={password}
                    onChange={onPasswordChange}
                    error={errors.newPassword}
                    placeholder={t('resetPassword.newPasswordPlaceholder')}
                >
                    <PasswordChecklist value={password} />
                </PasswordField>

                <PasswordField
                    id="confirmPassword"
                    label={t('resetPassword.confirmPassword')}
                    value={confirm}
                    onChange={onConfirmChange}
                    error={errors.confirm}
                    placeholder={t('resetPassword.confirmPasswordPlaceholder')}
                />

                <FormAlert>{serverError && errorText(serverError)}</FormAlert>

                <AuthButton loading={saving} loadingText={t('resetPassword.submitting')}>
                    {t('resetPassword.submit')}
                </AuthButton>
            </form>
        </AuthLayout>
    );
};

export default ResetPassword;
