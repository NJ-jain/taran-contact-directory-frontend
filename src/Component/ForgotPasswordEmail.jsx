import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, MailCheck, ArrowLeft, KeyRound, RotateCw } from 'lucide-react';
import { forgotPassword } from '../api/authApi';
import { checkEmail, serverFieldError } from '../utils/validators';
import AuthLayout, { AuthButton, FormAlert, authInputClass } from './AuthLayout';
import FieldError, { errorText } from './FieldError';
import { t } from '../i18n';

const RESEND_SECONDS = 60;
const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Step 1 of "forgot password": ask for the email, then show "check your email".
const ForgotPasswordEmail = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState(location.state?.email || '');
    const [touched, setTouched] = useState(false);
    const [sending, setSending] = useState(false);
    const [serverError, setServerError] = useState(null);
    const [sent, setSent] = useState(false);
    const [resent, setResent] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(id);
    }, [cooldown]);

    const emailError = touched ? checkEmail(email) : null;

    const send = async (isResend = false) => {
        setTouched(true);
        if (checkEmail(email)) return;
        setSending(true);
        setServerError(null);
        setResent(false);
        try {
            await forgotPassword(email.trim());
            setSent(true);
            setResent(isResend);
            setCooldown(RESEND_SECONDS);
        } catch (err) {
            const { error } = serverFieldError(err.response?.data);
            setServerError(err.response ? error : 'validation.generic');
        } finally {
            setSending(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        send(false);
    };

    const backToLogin = (
        <div className="text-center">
            <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900"
            >
                <ArrowLeft className="h-4 w-4 mr-1" />
                {t('forgotPassword.backToLogin')}
            </button>
        </div>
    );

    if (sent) {
        return (
            <AuthLayout
                icon={MailCheck}
                iconTone="success"
                title={t('forgotPassword.sentTitle')}
                subtitle={t('forgotPassword.sentBody', { email: email.trim() })}
                below={backToLogin}
            >
                <div className="space-y-4">
                    <FormAlert tone="info">{t('forgotPassword.spamHint')}</FormAlert>
                    {resent && <FormAlert tone="info">{t('forgotPassword.resent')}</FormAlert>}
                    <FormAlert>{serverError && errorText(serverError)}</FormAlert>

                    <button
                        type="button"
                        onClick={() => navigate('/forgot-password-otp', { state: { email: email.trim() } })}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl text-white bg-brand-700 hover:bg-brand-800 focus:outline-none focus:ring-4 focus:ring-brand-200"
                    >
                        <KeyRound className="h-4 w-4" />
                        {t('forgotPassword.enterCode')}
                    </button>

                    <button
                        type="button"
                        onClick={() => send(true)}
                        disabled={cooldown > 0 || sending}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <RotateCw className={`h-4 w-4 ${sending ? 'animate-spin' : ''}`} />
                        {cooldown > 0
                            ? t('forgotPassword.resendIn', { time: formatTime(cooldown) })
                            : t('forgotPassword.resend')}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setSent(false);
                            setServerError(null);
                            setTouched(false);
                        }}
                        className="w-full text-center text-sm font-medium text-brand-700 hover:text-brand-800"
                    >
                        {t('forgotPassword.differentEmail')}
                    </button>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title={t('forgotPassword.title')} subtitle={t('forgotPassword.subtitle')} below={backToLogin}>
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
                            autoFocus
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                setServerError(null);
                            }}
                            onBlur={() => email && setTouched(true)}
                            aria-invalid={!!emailError}
                            aria-describedby={emailError ? 'email-error' : undefined}
                            className={authInputClass(emailError, 'pl-10 pr-3')}
                            placeholder={t('common.enterEmail')}
                        />
                    </div>
                    <FieldError id="email-error" error={emailError} />
                </div>

                <FormAlert>{serverError && errorText(serverError)}</FormAlert>

                <AuthButton loading={sending} loadingText={t('forgotPassword.sending')}>
                    {t('forgotPassword.send')}
                </AuthButton>
            </form>
        </AuthLayout>
    );
};

export default ForgotPasswordEmail;
