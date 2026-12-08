import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, ArrowRight } from 'lucide-react';
import { forgotPassword, resetPassword } from '../api/authApi';
import { checkOtp, checkPassword, checkConfirm, collectErrors, serverFieldError } from '../utils/validators';
import AuthLayout, { AuthButton, FormAlert, PasswordField, authInputClass } from './AuthLayout';
import FieldError, { PasswordChecklist, errorText } from './FieldError';
import { t } from '../i18n';

const RESEND_SECONDS = 60;
const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Alternative to the email link: type the 6-digit code from the same email.
const ForgotPasswordOTP = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const email = location.state?.email;

    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState(null);
    const [done, setDone] = useState(false);
    const [cooldown, setCooldown] = useState(RESEND_SECONDS);
    const [resending, setResending] = useState(false);

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(id);
    }, [cooldown]);

    if (!email) return <Navigate to="/forgot-password" replace />;

    const validate = (next = {}) => {
        const v = { otp, password, confirm, ...next };
        return collectErrors({
            otp: checkOtp(v.otp),
            newPassword: checkPassword(v.password),
            confirm: checkConfirm(v.password, v.confirm),
        });
    };
    const revalidate = (next) => submitted && setErrors(validate(next));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) return;

        setSaving(true);
        setServerError(null);
        try {
            await resetPassword({ email, otp: otp.trim(), newPassword: password });
            setDone(true);
        } catch (err) {
            const data = err.response?.data;
            if (!err.response) {
                setServerError('validation.generic');
            } else {
                const { field, error } = serverFieldError(data);
                if (field === 'otp' || field === 'newPassword') setErrors((prev) => ({ ...prev, [field]: error }));
                else setServerError(error);
            }
        } finally {
            setSaving(false);
        }
    };

    const resend = async () => {
        setResending(true);
        setServerError(null);
        try {
            await forgotPassword(email);
            setCooldown(RESEND_SECONDS);
            setOtp('');
            setErrors((prev) => ({ ...prev, otp: undefined }));
        } catch (err) {
            setServerError(err.response ? serverFieldError(err.response.data).error : 'validation.generic');
        } finally {
            setResending(false);
        }
    };

    if (done) {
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
            subtitle={t('resetPassword.codeSubtitle')}
            below={
                <div className="text-center">
                    <button
                        type="button"
                        onClick={() => navigate('/forgot-password', { state: { email } })}
                        className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        {t('resetPassword.backToEmail')}
                    </button>
                </div>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
                    {t('resetPassword.sentTo')} <span className="font-medium text-gray-900 break-all">{email}</span>
                </div>

                <div>
                    <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-2">
                        {t('resetPassword.otpLabel')}
                    </label>
                    <input
                        id="otp"
                        name="otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        maxLength={6}
                        value={otp}
                        onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                            setOtp(digits);
                            revalidate({ otp: digits });
                        }}
                        aria-invalid={!!errors.otp}
                        aria-describedby={errors.otp ? 'otp-error' : undefined}
                        className={authInputClass(errors.otp, 'px-3 text-center text-xl tracking-[0.5em] font-mono')}
                        placeholder="••••••"
                    />
                    <FieldError id="otp-error" error={errors.otp} />
                </div>

                <PasswordField
                    id="newPassword"
                    label={t('resetPassword.newPassword')}
                    value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        revalidate({ password: e.target.value });
                    }}
                    error={errors.newPassword}
                    placeholder={t('resetPassword.newPasswordPlaceholder')}
                >
                    <PasswordChecklist value={password} />
                </PasswordField>

                <PasswordField
                    id="confirmPassword"
                    label={t('resetPassword.confirmPassword')}
                    value={confirm}
                    onChange={(e) => {
                        setConfirm(e.target.value);
                        revalidate({ confirm: e.target.value });
                    }}
                    error={errors.confirm}
                    placeholder={t('resetPassword.confirmPasswordPlaceholder')}
                />

                <FormAlert>{serverError && errorText(serverError)}</FormAlert>

                <AuthButton loading={saving} loadingText={t('resetPassword.submitting')}>
                    {t('resetPassword.submit')}
                </AuthButton>

                <div className="text-center text-sm">
                    {cooldown > 0 ? (
                        <span className="text-gray-500">{t('resetPassword.resendIn', { time: formatTime(cooldown) })}</span>
                    ) : (
                        <button
                            type="button"
                            onClick={resend}
                            disabled={resending}
                            className="font-medium text-brand-700 hover:text-brand-800 disabled:opacity-60"
                        >
                            {t('resetPassword.resend')}
                        </button>
                    )}
                </div>
            </form>
        </AuthLayout>
    );
};

export default ForgotPasswordOTP;
