// Input rules shared by every form. They mirror the backend's utils/validators.js.
// Each check returns null when the value is fine, or an i18n key under "validation.*"
// (render it with <FieldError error={...} />, which translates keys and shows server text as is).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;

export const LIMITS = {
    nameMax: 50,
    emailMax: 254,
    addressMax: 200,
    aboutMax: 1000,
    passwordMin: 8,
    passwordMax: 128,
    adminPasswordMin: 10,
};

const str = (v) => (typeof v === 'string' ? v.trim() : '');

export const checkEmail = (v, { required = true } = {}) => {
    const s = str(v);
    if (!s) return required ? 'validation.emailRequired' : null;
    if (s.length > LIMITS.emailMax || !EMAIL_RE.test(s)) return 'validation.emailInvalid';
    return null;
};

export const checkName = (v, { required = true } = {}) => {
    const s = str(v);
    if (!s) return required ? 'validation.nameRequired' : null;
    if (s.length < 2) return 'validation.nameShort';
    if (s.length > LIMITS.nameMax) return 'validation.nameLong';
    if (!NAME_RE.test(s)) return 'validation.nameChars';
    return null;
};

// Indian mobile: 10 digits starting 6-9, optionally with +91, 91 or 0 in front.
export const checkPhone = (v, { required = false } = {}) => {
    const s = str(v);
    if (!s) return required ? 'validation.phoneRequired' : null;
    if (!/^[+\d\s()-]+$/.test(s)) return 'validation.phoneInvalid';
    const digits = s.replace(/\D/g, '');
    const local =
        digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
        : digits.length === 11 && digits.startsWith('0') ? digits.slice(1)
        : digits;
    return /^[6-9]\d{9}$/.test(local) ? null : 'validation.phoneInvalid';
};

export const checkPassword = (v, { min = LIMITS.passwordMin } = {}) => {
    if (!v) return 'validation.passwordRequired';
    if (v.length < min) return min === LIMITS.adminPasswordMin ? 'validation.adminPasswordShort' : 'validation.passwordShort';
    if (v.length > LIMITS.passwordMax) return 'validation.passwordLong';
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'validation.passwordWeak';
    return null;
};

export const checkConfirm = (password, confirm) => {
    if (!confirm) return 'validation.confirmRequired';
    return password === confirm ? null : 'validation.passwordMismatch';
};

export const checkOtp = (v) => (/^\d{6}$/.test(str(v)) ? null : 'validation.otpInvalid');

export const checkDob = (v) => {
    const s = str(v);
    if (!s) return null;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return 'validation.dobInvalid';
    if (d > new Date()) return 'validation.dobFuture';
    if (d.getFullYear() < 1900) return 'validation.dobTooOld';
    return null;
};

export const checkAddress = (v) => (str(v).length > LIMITS.addressMax ? 'validation.addressLong' : null);
export const checkAbout = (v) => (str(v).length > LIMITS.aboutMax ? 'validation.aboutLong' : null);
export const checkRequired = (v) => (str(v) ? null : 'validation.required');

/** Password strength hints for the live checklist under password fields. */
export const passwordRules = (v = '', min = LIMITS.passwordMin) => [
    { key: 'validation.ruleLength', params: { min }, ok: v.length >= min },
    { key: 'validation.ruleLetter', ok: /[A-Za-z]/.test(v) },
    { key: 'validation.ruleNumber', ok: /\d/.test(v) },
];

/** Runs { field: errorOrNull } and returns only the failing fields. */
export const collectErrors = (checks) =>
    Object.fromEntries(Object.entries(checks).filter(([, err]) => err));

/** Maps a backend error response to { field, error } so it can sit under the right input. */
export const serverFieldError = (data, fallbackField = null) => {
    const code = data?.code;
    const map = {
        EMAIL_EXISTS: 'validation.emailExists',
        EMAIL_FAILED: 'validation.emailSendFailed',
        TOKEN_INVALID: 'validation.linkInvalid',
        OTP_INVALID: 'validation.otpWrong',
        OTP_LOCKED: 'validation.otpLocked',
    };
    return {
        field: data?.field || fallbackField,
        error: map[code] || data?.message || 'validation.generic',
    };
};
